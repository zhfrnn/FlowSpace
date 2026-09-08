import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { extractText } from "@/lib/documents/extract"
import { chunkText } from "@/lib/documents/chunk"
import { geminiEmbed } from "@/lib/ai/embedding"

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
]

const FILE_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint",
  "text/plain": "Text",
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const formData = await request.formData()
  const subjectId = formData.get("subjectId") as string
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const files: File[] = []
  for (const [key, value] of formData.entries()) {
    if (key === "files" && value instanceof File) {
      files.push(value)
    }
  }

  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 })
  }

  const documentIds: string[] = []
  const errors: Array<{ file: string; error: string }> = []

  for (const file of files) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      errors.push({ file: file.name, error: "File type not supported" })
      continue
    }
    if (file.size > MAX_FILE_SIZE) {
      errors.push({ file: file.name, error: "File size must be less than 10MB" })
      continue
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // Upload to storage
    const filePath = `${user.id}/${Date.now()}_${file.name}`
    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(filePath, buffer, { contentType: file.type })

    if (uploadError) {
      errors.push({ file: file.name, error: `Upload failed: ${uploadError.message}` })
      continue
    }

    // Insert record
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: doc, error: insertError } = await (supabase as any)
      .from("documents")
      .insert({
        user_id: user.id,
        subject_id: subjectId,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        status: "processing",
      })
      .select("id")
      .single()

    if (insertError || !doc) {
      await supabase.storage.from("documents").remove([filePath])
      errors.push({ file: file.name, error: `Failed to create record: ${insertError?.message}` })
      continue
    }

    // Process synchronously within request lifecycle
    try {
      const extraction = await extractText(buffer, file.type)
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
              document_id: doc.id,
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
        .eq("id", doc.id)

      documentIds.push(doc.id)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Processing failed"
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from("documents")
        .update({ status: "failed", error_message: msg })
        .eq("id", doc.id)
      errors.push({ file: file.name, error: msg })
    }
  }

  return NextResponse.json({ documentIds, errors })
}
