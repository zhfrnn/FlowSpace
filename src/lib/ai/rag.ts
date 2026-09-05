import { searchRelevantChunks } from "./vector-search"
import { groqChat } from "./client"

export interface RAGResult {
  answer: string
  sources: Array<{
    content: string
    heading: string | null
    file_name: string
    page_number: number | null
  }>
}

export async function ragQuery(
  question: string,
  subjectId: string
): Promise<RAGResult> {
  const chunks = await searchRelevantChunks(question, subjectId, 5)

  if (chunks.length === 0) {
    const result = await groqChat(
      [
        {
          role: "system",
          content: "You are a helpful study assistant. Answer the question based on your general knowledge. If you don't know, say so.",
        },
        { role: "user", content: question },
      ],
      { temperature: 0.3, maxTokens: 1024 }
    )

    return {
      answer: "error" in result ? result.error : result.content,
      sources: [],
    }
  }

  const context = chunks
    .map(
      (c, i) =>
        `[Source ${i + 1}: ${c.file_name}${c.heading ? ` - ${c.heading}` : ""}${c.page_number ? ` (page ${c.page_number})` : ""}]\n${c.content}`
    )
    .join("\n\n")

  const systemPrompt = `You are a helpful study assistant. Answer the user's question using ONLY the provided context from their study materials. 

Rules:
- Answer in the same language as the question
- Be concise and direct
- If the context doesn't contain enough information, say so
- Cite sources when relevant (e.g., "Based on [Source 1]...")
- If multiple sources agree, mention that

Context from study materials:
${context}`

  const result = await groqChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: question },
    ],
    { temperature: 0.3, maxTokens: 1024 }
  )

  return {
    answer: "error" in result ? result.error : result.content,
    sources: chunks.map((c) => ({
      content: c.content,
      heading: c.heading,
      file_name: c.file_name,
      page_number: c.page_number,
    })),
  }
}
