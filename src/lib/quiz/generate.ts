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

  const typeInstructions: Record<string, string> = {
    multiple_choice: "Each question has 4 options (A, B, C, D). Only one is correct.",
    true_false: "Each question is true or false. Options should be ['True', 'False'].",
    short_answer: "Each question requires a short text answer (1-3 words). Options should be null.",
    fill_blank: "Each question has a blank to fill. Options should be null.",
    matching: "Each question has 4 items to match. Options should be the matching pairs.",
  }

  const count = QUESTION_COUNT_MAP[input.question_count] ?? 10

  const result = await groqChatJSON<{ questions: GeneratedQuestion[] }>(
    [
      {
        role: "system",
        content: `You are an expert quiz generator for study materials. Generate exactly ${count} quiz questions.

Question type: ${input.quiz_type}
${typeInstructions[input.quiz_type]}
Difficulty: ${input.difficulty}

CRITICAL RULES:
- Questions must be based ONLY on the provided context
- You MUST respond in the SAME LANGUAGE as the source material. If the material is in Indonesian, generate ALL content in Indonesian. If in English, use English. Never mix languages.
- Each question MUST have a clear, unambiguous correct answer
- The "correct_answer" field MUST ALWAYS be a non-empty string. It can NEVER be null, empty, or undefined.
- For multiple_choice: correct_answer must be exactly one of the options (e.g., "A", "B", "C", or "D")
- For true_false: correct_answer must be exactly "True" or "False"
- For short_answer: correct_answer must be a 1-3 word answer extracted from the material
- For fill_blank: correct_answer must be the word(s) that fill the blank
- Include an explanation for each correct answer
- Assign a relevant topic to each question
- Questions should test understanding, not just memorization
- Return valid JSON with a "questions" array`,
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

  // Sanitize: filter out questions with missing correct_answer
  const questions = (result.questions ?? []).filter(
    (q) => q.question && q.correct_answer && String(q.correct_answer).trim().length > 0
  )

  return questions
}
