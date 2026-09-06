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

  // Try vector search first (requires embeddings)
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
        // Filter by document IDs if specified
        if (documentIds && documentIds.length > 0) {
          results = results.filter((r) => documentIds.includes(r.document_id))
        }
        return results.slice(0, topK)
      }
    }
  } catch {
    // Embedding failed, fall through to text search
  }

  // Fallback: simple text search (works even without embeddings)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let queryBuilder = (supabase as any)
    .from("document_chunks")
    .select("id as chunk_id, content, heading, page_number, document_id, documents!inner(file_name)")
    .eq("documents.subject_id", subjectId)
    .eq("documents.user_id", user.id)
    .eq("documents.status", "ready")

  if (documentIds && documentIds.length > 0) {
    queryBuilder = queryBuilder.in("document_id", documentIds)
  }

  // Use first 100 chars of query for ILIKE search
  const searchTerm = query.slice(0, 100).replace(/[%_]/g, "\\$&")
  const { data: fallbackData } = await queryBuilder
    .ilike("content", `%${searchTerm}%`)
    .limit(topK)

  if (!fallbackData || fallbackData.length === 0) {
    // Last resort: just get any chunks from the subject
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let lastResort = (supabase as any)
      .from("document_chunks")
      .select("id as chunk_id, content, heading, page_number, document_id, documents!inner(file_name)")
      .eq("documents.subject_id", subjectId)
      .eq("documents.user_id", user.id)
      .eq("documents.status", "ready")

    if (documentIds && documentIds.length > 0) {
      lastResort = lastResort.in("document_id", documentIds)
    }

    const { data } = await lastResort.limit(topK)
    return (data ?? []).map((r: any) => ({ ...r, similarity: 0 }))
  }

  return fallbackData.map((r: any) => ({ ...r, similarity: 0 }))
}
