import { createActionClient } from "@/lib/supabase/server"
import { geminiEmbed } from "./embedding"

export interface SearchResult {
  chunk_id: string
  content: string
  heading: string | null
  page_number: number | null
  document_id: string
  file_name: string
  similarity: number
}

export async function searchRelevantChunks(
  query: string,
  subjectId: string,
  topK: number = 5,
  documentIds?: string[]
): Promise<SearchResult[]> {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  // Step 1: Get document IDs for this subject
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: docs } = await (supabase as any)
    .from("documents")
    .select("id, file_name")
    .eq("subject_id", subjectId)
    .eq("user_id", user.id)
    .eq("status", "ready")

  if (!docs || docs.length === 0) return []

  // Build the list of document IDs to search
  let docIds = docs.map((d: { id: string }) => d.id)
  if (documentIds && documentIds.length > 0) {
    docIds = docIds.filter((id: string) => documentIds.includes(id))
  }
  if (docIds.length === 0) return []

  // Step 2: Try vector search first (requires embeddings)
  try {
    const [embedding] = await geminiEmbed([query])
    if (embedding) {
      const embeddingStr = `[${embedding.join(",")}]`

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc("search_document_chunks", {
        query_embedding: embeddingStr,
        match_subject_id: subjectId,
        match_user_id: user.id,
        match_count: topK,
      })

      if (!error && data && data.length > 0) {
        let results = data as SearchResult[]
        if (documentIds && documentIds.length > 0) {
          results = results.filter((r) => documentIds.includes(r.document_id))
        }
        return results.slice(0, topK)
      }
    }
  } catch {
    // Embedding failed, fall through to plain chunk retrieval
  }

  // Step 3: Fallback — get chunks directly without embeddings
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: chunks } = await (supabase as any)
      .from("document_chunks")
      .select("id as chunk_id, content, heading, page_number, document_id")
      .in("document_id", docIds)
      .order("chunk_index", { ascending: true })
      .limit(topK)

    if (!chunks || chunks.length === 0) return []

    // Attach file_name from the documents we already fetched
    const docIdToName = new Map<string, string>(
      docs.map((d: any) => [d.id, d.file_name ?? "unknown"])
    )

    return chunks.map((c: any) => ({
      ...c,
      file_name: docIdToName.get(c.document_id) ?? "unknown",
      similarity: 0,
    }))
  } catch {
    return []
  }
}
