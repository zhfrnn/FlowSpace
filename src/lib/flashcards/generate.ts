import { groqChatJSON } from "@/lib/ai/client"
import { searchRelevantChunks, type SearchDeps } from "@/lib/ai/vector-search"
import type { GeneratedFlashcard, GenerateFlashcardInput } from "./types"

export async function generateFlashcards(
  input: GenerateFlashcardInput,
  deps: SearchDeps
): Promise<GeneratedFlashcard[]> {
  const chunks = await searchRelevantChunks(
    `Generate ${input.count} flashcards about this material`,
    input.subject_id,
    10,
    input.document_ids,
    deps
  )

  if (chunks.length === 0) {
    throw new Error("No study materials found. Upload documents or YouTube videos first.")
  }

  const context = chunks.map((c, i) => `[Source ${i + 1}]\n${c.content}`).join("\n\n")

  const result = await groqChatJSON<{ flashcards: GeneratedFlashcard[] }>(
    [
      {
        role: "system",
        content: `You are an expert flashcard generator. Generate exactly ${input.count} flashcards.

LANGUAGE: Respond in the SAME LANGUAGE as the source material. If Indonesian, use Indonesian. If English, use English. Never mix languages.

OUTPUT FORMAT (strict JSON):
Return { "flashcards": [...] } where each flashcard has EXACTLY these 4 fields:

{
  "front": "question or term (1-2 sentences max)",
  "back": "answer or definition (clear, complete, but concise)",
  "topic": "topic name",
  "difficulty": "${input.difficulty}"
}

CRITICAL RULES:
- Use EXACTLY these field names: "front", "back", "topic", "difficulty"
- Do NOT use "question", "answer", "term", "definition" or any other field names
- Both "front" and "back" MUST be non-empty strings with real content
- "back" must contain the actual answer, not an empty string
- "front" tests understanding, not just recall
- Return valid JSON only`,
      },
      {
        role: "user",
        content: `Generate ${input.count} flashcards from these study materials:\n\n${context}`,
      },
    ],
    { temperature: 0.7, maxTokens: 4096 }
  )

  if ("error" in result) {
    throw new Error(result.error)
  }

  const raw = result.flashcards ?? []
  console.log(`[flashcard] AI returned ${raw.length} cards`)
  if (raw.length > 0) {
    console.log(`[flashcard] Sample card:`, JSON.stringify(raw[0], null, 2))
  }

  // Sanitize: filter out cards with empty front or back
  const flashcards = raw.filter((c) => {
    if (!c.front || !c.back) {
      console.warn(`[flashcard] Dropping card with missing fields:`, { front: c.front, back: c.back })
      return false
    }
    if (c.front.trim().length === 0 || c.back.trim().length === 0) {
      console.warn(`[flashcard] Dropping card with empty content:`, { front: c.front, back: c.back })
      return false
    }
    return true
  })

  console.log(`[flashcard] After sanitize: ${flashcards.length} cards`)
  return flashcards
}
