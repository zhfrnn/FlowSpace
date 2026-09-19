import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { fetchYouTubeTranscript } from "@/lib/documents/youtube"
import { chunkText } from "@/lib/documents/chunk"
import { geminiEmbed } from "@/lib/ai/embedding"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { subjectId, url } = body

  if (!subjectId || !url) {
    return NextResponse.json({ error: "subjectId and url are required" }, { status: 400 })
  }

  // ponytail: accept bare video IDs + common YouTube URL patterns
  const videoId = /^[a-zA-Z0-9_-]{11}$/.test(url)
  const ytRegex = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]+/
  if (!videoId && !ytRegex.test(url)) {
    return NextResponse.json({ error: "Invalid YouTube URL or video ID" }, { status: 400 })
  }

  // Step 1: Fetch transcript + metadata
  let transcript
  try {
    transcript = await fetchYouTubeTranscript(url)
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch transcript"
    const isMissing = msg.includes("No transcripts") || msg.includes("not available") || msg.includes("not have captions")
    return NextResponse.json(
      { error: isMissing ? "This video doesn't have captions enabled. Try a different video." : msg },
      { status: isMissing ? 400 : 500 }
    )
  }

  // Step 2: Insert document record
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doc, error: insertError } = await (supabase as any)
    .from("documents")
    .insert({
      user_id: user.id,
      subject_id: subjectId,
      file_name: transcript.title,
      file_type: "youtube",
      file_size: transcript.text.length,
      source_url: url,
      thumbnail_url: transcript.thumbnail,
      channel_name: transcript.channel,
      status: "processing",
    })
    .select("id")
    .single()

  if (insertError || !doc) {
    return NextResponse.json(
      { error: `Failed to create record: ${insertError?.message}` },
      { status: 500 }
    )
  }

  // Step 3: Chunk + embed
  const chunks = chunkText([{ pageNumber: 1, text: transcript.text }])
  console.log(`[youtube] ${chunks.length} chunks from ${transcript.text.length} chars`)

  if (chunks.length > 0) {
    let embeddings: number[][] = []
    try {
      embeddings = await geminiEmbed(chunks.map((c) => c.content))
    } catch (err) {
      console.warn("[youtube] Embedding failed, chunks saved without vectors:", err instanceof Error ? err.message : err)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: chunkError } = await (supabase as any)
      .from("document_chunks")
      .insert(
        chunks.map((chunk, i) => ({
          document_id: doc.id,
          chunk_index: i,
          content: chunk.content,
          page_number: null,
          heading: chunk.heading ?? null,
          token_count: chunk.tokenCount,
          embedding: embeddings[i] ? `[${embeddings[i].join(",")}]` : null,
        }))
      )

    if (chunkError) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from("documents")
        .update({ status: "failed", error_message: `Chunk insert failed: ${chunkError.message}` })
        .eq("id", doc.id)
      return NextResponse.json(
        { error: `Failed to save chunks: ${chunkError.message}` },
        { status: 500 }
      )
    }
  }

  // Step 4: Mark as ready
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any)
    .from("documents")
    .update({ status: "ready", page_count: 1 })
    .eq("id", doc.id)

  return NextResponse.json({ documentId: doc.id })
}
