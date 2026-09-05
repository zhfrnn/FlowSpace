"use server"

import { createActionClient } from "@/lib/supabase/server"
import { extractTextFromPDF } from "./extract"
import { chunkText } from "./chunk"
import { geminiEmbed } from "@/lib/ai/embedding"

type SupabaseClient = ReturnType<typeof createActionClient> extends Promise<infer C> ? C : never

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = ["application/pdf"]

async function getSupabaseAndUser() {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, userId: user?.id ?? null }
}

export async function uploadDocuments(
  subjectId: string,
  files: File[],
  userId?: string
): Promise<{ documentIds: string[]; errors: Array<{ file: string; error: string }> }> {
  const { supabase, userId: sessionUserId } = await getSupabaseAndUser()
  const resolvedUserId = userId ?? sessionUserId
  if (!resolvedUserId) return { documentIds: [], errors: [{ file: "auth", error: "Not authenticated" }] }

  const documentIds: string[] = []
  const errors: Array<{ file: string; error: string }> = []

  for (const file of files) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      errors.push({ file: file.name, error: "Only PDF files are allowed" })
      continue
    }
    if (file.size > MAX_FILE_SIZE) {
      errors.push({ file: file.name, error: "File size must be less than 10MB" })
      continue
    }

    // Step 1: Upload file + create record (fast)
    const uploadResult = await uploadFile(supabase, resolvedUserId, subjectId, file)
    if (uploadResult.error) {
      errors.push({ file: file.name, error: uploadResult.error })
      continue
    }

    documentIds.push(uploadResult.documentId!)

    // Step 2: Process in background (fire and forget)
    processDocument(uploadResult.documentId!, file).catch((err) => {
      console.error(`Background processing failed for ${file.name}:`, err)
    })
  }

  return { documentIds, errors }
}

async function uploadFile(
  supabase: SupabaseClient,
  userId: string,
  subjectId: string,
  file: File
): Promise<{ documentId?: string; error?: string }> {
  const buffer = Buffer.from(await file.arrayBuffer())
  const filePath = `${userId}/${Date.now()}_${file.name}`

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(filePath, buffer, { contentType: file.type })

  if (uploadError) {
    return { error: `Upload failed: ${uploadError.message}` }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doc, error: insertError } = await (supabase as any)
    .from("documents")
    .insert({
      user_id: userId,
      subject_id: subjectId,
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      status: "uploaded",
    })
    .select("id")
    .single()

  if (insertError || !doc) {
    await supabase.storage.from("documents").remove([filePath])
    return { error: `Failed to create record: ${insertError?.message}` }
  }

  return { documentId: doc.id }
}

async function processDocument(documentId: string, file: File): Promise<void> {
  const { supabase } = await getSupabaseAndUser()

  // Update status to processing
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any)
    .from("documents")
    .update({ status: "processing" })
    .eq("id", documentId)

  try {
    const buffer = Buffer.from(await file.arrayBuffer())

    const extraction = await extractTextFromPDF(buffer)
    const chunks = chunkText(extraction.pages)

    if (chunks.length > 0) {
      let embeddings: number[][] = []
      try {
        embeddings = await geminiEmbed(chunks.map((c) => c.content))
      } catch {
        // Embedding failure is non-fatal
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: chunkError } = await (supabase as any)
        .from("document_chunks")
        .insert(
          chunks.map((chunk, i) => ({
            document_id: documentId,
            chunk_index: i,
            content: chunk.content,
            page_number: chunk.pageNumber ?? null,
            heading: chunk.heading ?? null,
            token_count: chunk.tokenCount,
            embedding: embeddings[i] ? `[${embeddings[i].join(",")}]` : null,
          }))
        )

      if (chunkError) {
        throw new Error(`Chunk insert failed: ${chunkError.message}`)
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from("documents")
      .update({ status: "ready", page_count: extraction.pageCount })
      .eq("id", documentId)
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown processing error"
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from("documents")
      .update({ status: "failed", error_message: msg })
      .eq("id", documentId)
  }
}

export async function processYouTubeUrl(
  subjectId: string,
  url: string
): Promise<{ documentId?: string; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { error: "Not authenticated" }

  let transcript
  try {
    const { fetchYouTubeTranscript } = await import("./youtube")
    transcript = await fetchYouTubeTranscript(url)
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch transcript"
    return { error: msg }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doc, error: insertError } = await (supabase as any)
    .from("documents")
    .insert({
      user_id: userId,
      subject_id: subjectId,
      file_name: transcript.title,
      file_type: "youtube",
      file_size: transcript.text.length,
      source_url: url,
      status: "processing",
    })
    .select("id")
    .single()

  if (insertError || !doc) {
    return { error: `Failed to create record: ${insertError?.message}` }
  }

  const chunks = chunkText([{ pageNumber: 1, text: transcript.text }])

  if (chunks.length > 0) {
    let embeddings: number[][] = []
    try {
      embeddings = await geminiEmbed(chunks.map((c) => c.content))
    } catch {
      // Non-fatal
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
      return { error: `Failed to save chunks: ${chunkError.message}` }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any)
    .from("documents")
    .update({ status: "ready", page_count: 1 })
    .eq("id", doc.id)

  return { documentId: doc.id }
}

export async function getDocumentStatus(
  documentId: string
): Promise<{ status: string; error_message?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { status: "failed" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase as any)
    .from("documents")
    .select("status, error_message")
    .eq("id", documentId)
    .single()

  return { status: data?.status ?? "unknown", error_message: data?.error_message }
}

export async function deleteDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { success: false, error: "Not authenticated" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doc } = await (supabase as any)
    .from("documents")
    .select("id, file_name")
    .eq("id", documentId)
    .eq("user_id", userId)
    .single()

  if (!doc) return { success: false, error: "Document not found" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from("document_chunks").delete().eq("document_id", documentId)

  const { data: files } = await supabase.storage.from("documents").list(userId)
  if (files) {
    const toDelete = files
      .filter((f) => f.name.includes(doc.file_name) || f.name.startsWith(`${userId}/`))
      .map((f) => `${userId}/${f.name}`)
    if (toDelete.length > 0) {
      await supabase.storage.from("documents").remove(toDelete)
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from("documents").delete().eq("id", documentId)
  if (error) return { success: false, error: error.message }

  return { success: true }
}
