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

export interface SearchDeps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any
  userId: string
}

export async function searchRelevantChunks(
  query: string,
  subjectId: string,
  topK: number = 5,
  documentIds?: string[],
  deps?: SearchDeps
): Promise<SearchResult[]> {
  // If no deps provided, cannot search
  if (!deps?.supabase || !deps?.userId) {
    console.error("[search] Missing supabase client or userId")
    return []
  }

  const { supabase, userId } = deps

  // Step 1: Get document IDs for this subject
  console.log(`[search] Querying docs for subject=${subjectId} user=${userId}`)
  const { data: docs, error: docsError } = await supabase
    .from("documents")
    .select("id, file_name")
    .eq("subject_id", subjectId)
    .eq("user_id", userId)
    .eq("status", "ready")

  if (docsError) {
    console.error("[search] Docs query error:", docsError.message)
    return []
  }

  console.log(`[search] Found ${docs?.length ?? 0} ready documents`)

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

      const { data, error } = await supabase.rpc("search_document_chunks", {
        query_embedding: embeddingStr,
        match_subject_id: subjectId,
        match_user_id: userId,
        match_count: topK,
      })

      if (!error && data && data.length > 0) {
        console.log(`[search] Vector search returned ${data.length} results`)
        let results = data as SearchResult[]
        if (documentIds && documentIds.length > 0) {
          results = results.filter((r) => documentIds.includes(r.document_id))
        }
        if (results.length > 0) return results.slice(0, topK)
        console.log(`[search] Vector results filtered out by documentIds, falling through to fallback`)
      }
      console.log(`[search] Vector search returned 0 results (error: ${error?.message ?? "none"})`)
    }
  } catch (e) {
    console.log("[search] Embedding failed:", e instanceof Error ? e.message : e)
  }

  // Step 3: Fallback — get chunks directly without embeddings
  console.log(`[search] Fallback: querying chunks for docIds=${docIds.join(",")}`)
  try {
    const { data: chunks, error: chunksError } = await supabase
      .from("document_chunks")
      .select("id, content, heading, page_number, document_id")
      .in("document_id", docIds)
      .order("chunk_index", { ascending: true })
      .limit(topK)

    if (chunksError) {
      console.error("[search] Chunks query error:", chunksError.message)
      return []
    }

    console.log(`[search] Fallback returned ${chunks?.length ?? 0} chunks`)

    if (!chunks || chunks.length === 0) return []

    // Attach file_name from the documents we already fetched
    const docIdToName = new Map<string, string>(
      docs.map((d: any) => [d.id, d.file_name ?? "unknown"])
    )

    return chunks.map((c: any) => ({
      chunk_id: c.id,
      content: c.content,
      heading: c.heading,
      page_number: c.page_number,
      document_id: c.document_id,
      file_name: docIdToName.get(c.document_id) ?? "unknown",
      similarity: 0,
    }))
  } catch (e) {
    console.error("[search] Fallback error:", e instanceof Error ? e.message : e)
    return []
  }
}
