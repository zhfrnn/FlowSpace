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
  topK: number = 5
): Promise<SearchResult[]> {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const [embedding] = await geminiEmbed([query])
  if (!embedding) return []

  const embeddingStr = `[${embedding.join(",")}]`

  // pgvector cosine search via RPC
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc("search_document_chunks", {
    query_embedding: embeddingStr,
    match_subject_id: subjectId,
    match_user_id: user.id,
    match_count: topK,
  })

  if (error || !data) return []

  return data as SearchResult[]
}
