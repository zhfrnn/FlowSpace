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
        content: `You are an expert flashcard generator for study materials. Generate exactly ${input.count} flashcards.

CRITICAL RULES:
- You MUST respond in the SAME LANGUAGE as the source material. If the material is in Indonesian, generate ALL content in Indonesian. If in English, use English. Never mix languages.
- Each flashcard MUST have both "front" and "back" fields
- Both "front" and "back" MUST be non-empty strings. They can NEVER be null, empty, or undefined.
- "front" is the question or term (concise, 1-2 sentences max)
- "back" is the answer or definition (clear and complete but not too long)
- Questions should test understanding, not just recall
- Include a relevant topic for each card
- Assign difficulty: ${input.difficulty}
- Return valid JSON with a "flashcards" array`,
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

  // Sanitize: filter out cards with empty front or back
  const flashcards = (result.flashcards ?? []).filter(
    (c) => c.front && c.back && c.front.trim().length > 0 && c.back.trim().length > 0
  )

  return flashcards
}
