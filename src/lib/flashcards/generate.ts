import { groqChatJSON } from "@/lib/ai/client"
import { searchRelevantChunks } from "@/lib/ai/vector-search"
import type { GeneratedFlashcard, GenerateFlashcardInput } from "./types"

export async function generateFlashcards(
  input: GenerateFlashcardInput
): Promise<GeneratedFlashcard[]> {
  const chunks = await searchRelevantChunks(
    `Generate ${input.count} flashcards about this material`,
    input.subject_id,
    10,
    input.document_ids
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

Rules:
- Each flashcard has a clear "front" (question/term) and "back" (answer/definition)
- Front should be concise (1-2 sentences max)
- Back should be clear and complete but not too long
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

  return result.flashcards ?? []
}
