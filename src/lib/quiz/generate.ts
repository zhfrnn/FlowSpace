import { groqChatJSON } from "@/lib/ai/client"
import { searchRelevantChunks, type SearchDeps } from "@/lib/ai/vector-search"
import type { GeneratedQuestion, GenerateQuizInput } from "./types"

const QUESTION_COUNT_MAP: Record<number, number> = {
  5: 5,
  10: 10,
  15: 15,
  20: 20,
}

export async function generateQuizQuestions(
  input: GenerateQuizInput,
  deps: SearchDeps
): Promise<GeneratedQuestion[]> {
  const chunks = await searchRelevantChunks(
    `Generate ${input.question_count} ${input.quiz_type} questions about this material`,
    input.subject_id,
    10,
    input.document_ids,
    deps
  )

  if (chunks.length === 0) {
    throw new Error("No study materials found. Upload documents or YouTube videos first.")
  }

  const context = chunks.map((c, i) => `[Source ${i + 1}]\n${c.content}`).join("\n\n")

  const count = QUESTION_COUNT_MAP[input.question_count] ?? 10

  const result = await groqChatJSON<{ questions: GeneratedQuestion[] }>(
    [
      {
        role: "system",
        content: `You are an expert quiz generator. Generate exactly ${count} questions.

Question type: ${input.quiz_type}
Difficulty: ${input.difficulty}

LANGUAGE RULE (strict): Detect the dominant language of the context below. ALL output fields — question, options, correct_answer, explanation, topic — must be in that single language only. ZERO mixing: no English words in Indonesian content, no Indonesian words in English content.

OUTPUT FORMAT (strict JSON):
Return { "questions": [...] } where each question has EXACTLY these fields:

For multiple_choice:
{
  "question": "question text",
  "options": ["Option A full text", "Option B full text", "Option C full text", "Option D full text"],
  "correct_answer": "A",
  "explanation": "why this is correct",
  "topic": "topic name",
  "difficulty": "${input.difficulty}"
}
- "options" MUST be an array of exactly 4 strings with FULL answer text (not just letters)
- "correct_answer" is the LETTER of the correct option: "A", "B", "C", or "D"
- NEVER set options to null for multiple_choice

For true_false:
{
  "question": "statement",
  "options": ["True", "False"],
  "correct_answer": "True",
  "explanation": "...",
  "topic": "...",
  "difficulty": "..."
}

For short_answer:
{
  "question": "question text",
  "options": null,
  "correct_answer": "short answer text",
  "explanation": "...",
  "topic": "...",
  "difficulty": "..."
}

RULES:
- Every field must use the EXACT field names shown above
- "correct_answer" is NEVER null or empty
- Questions test understanding, not just memorization
- Base questions ONLY on the provided context`,
      },
      {
        role: "user",
        content: `Generate ${count} ${input.quiz_type} questions from these study materials:\n\n${context}`,
      },
    ],
    { temperature: 0.7, maxTokens: 4096 }
  )

  if ("error" in result) {
    throw new Error(result.error)
  }

  const raw = result.questions ?? []
  console.log(`[quiz] AI returned ${raw.length} questions`)
  if (raw.length > 0) {
    console.log(`[quiz] Sample question:`, JSON.stringify(raw[0], null, 2))
  }

  // Sanitize: filter out questions with missing required fields
  const questions = raw.filter((q) => {
    if (!q.question || !q.correct_answer || String(q.correct_answer).trim().length === 0) return false
    // For multiple_choice, ensure options exist and have 4 items
    if (input.quiz_type === "multiple_choice") {
      if (!Array.isArray(q.options) || q.options.length < 2) {
        console.warn(`[quiz] Dropping MC question with bad options:`, q.options)
        return false
      }
    }
    return true
  })

  console.log(`[quiz] After sanitize: ${questions.length} questions`)
  return questions
}
