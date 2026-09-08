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

LANGUAGE RULE (strict): Detect the dominant language of the context below. ALL output fields — front, back, topic — must be in that single language only. ZERO mixing: no English words in Indonesian content, no Indonesian words in English content.

You MUST return valid JSON with this EXACT structure:
{
  "flashcards": [
    {
      "front": "Apa itu fotosintesis?",
      "back": "Fotosintesis adalah proses tanaman mengubah cahaya matahari menjadi energi.",
      "topic": "Biologi",
      "difficulty": "medium"
    }
  ]
}

FIELD RULES:
- "front": The question or term. Concise, 1-2 sentences.
- "back": The answer or definition. Must contain the actual answer with real content. NEVER empty.
- "topic": A relevant topic name.
- "difficulty": "${input.difficulty}"

DO NOT use any other field names. Every flashcard MUST have all 4 fields with non-empty string values.`,
      },
      {
        role: "user",
        content: `Generate ${input.count} flashcards from these study materials:\n\n${context}`,
      },
    ],
    { temperature: 0.7, maxTokens: 4096 }
  )

  if ("error" in result) {
    console.error(`[flashcard] Groq error:`, result.error)
    throw new Error(result.error)
  }

  const raw = result.flashcards ?? []
  console.log(`[flashcard] Groq returned, keys: ${Object.keys(result).join(", ")}`)
  console.log(`[flashcard] Raw flashcards count: ${raw.length}`)
  if (raw.length > 0) {
    console.log(`[flashcard] Sample card:`, JSON.stringify(raw[0], null, 2))
  } else {
    console.warn(`[flashcard] Groq returned no flashcards. Full response:`, JSON.stringify(result).slice(0, 500))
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
