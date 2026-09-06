"use server"

import { createActionClient } from "@/lib/supabase/server"
import { generateQuizQuestions } from "./generate"
import type { Quiz, QuizQuestion, QuizAttempt, GenerateQuizInput } from "./types"

async function getSupabaseAndUser() {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, userId: user?.id ?? null }
}

// ponytail: stop words Indonesian + English, enough for quiz matching
const STOP_WORDS = new Set([
  "yang", "dan", "adalah", "ini", "itu", "dengan", "untuk", "pada", "dari",
  "dalam", "tidak", "akan", "juga", "telah", "atau", "ke", "di", "hal",
  "ia", "ya", "iya", "belum", "bisa", "harus", "karena", "sebagai", "antara",
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "shall", "can", "to", "of", "in", "for",
  "on", "with", "at", "by", "from", "as", "into", "about", "between",
])

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[°峣質,.!?;:()\-\/\\[\]{}"'`=+*~^|<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function extractKeywords(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
}

export function isShortAnswerCorrect(userAnswer: string, correctAnswer: string): boolean {
  const normalized = normalizeText(userAnswer)
  const correctNormalized = normalizeText(correctAnswer)

  // Exact match after normalization
  if (normalized === correctNormalized) return true

  // User answer is contained in correct answer (or vice versa)
  if (correctNormalized.includes(normalized) && normalized.length >= 3) return true

  // Keyword overlap: how many correct keywords appear in user answer
  const correctKeywords = extractKeywords(correctAnswer)
  const userKeywords = new Set(extractKeywords(userAnswer))

  if (correctKeywords.length === 0) return false

  const matched = correctKeywords.filter((kw) => userKeywords.has(kw)).length
  const ratio = matched / correctKeywords.length

  // ponytail: 50% keyword overlap threshold — lenient enough for partial answers
  return ratio >= 0.5
}

export async function getQuizzesBySubject(subjectId: string): Promise<Quiz[]> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return []

  const { data } = await (supabase as any)
    .from("quizzes")
    .select("*")
    .eq("user_id", userId)
    .eq("subject_id", subjectId)
    .order("created_at", { ascending: false })

  return (data as Quiz[]) ?? []
}

export async function getQuizWithQuestions(quizId: string): Promise<{ quiz: Quiz; questions: QuizQuestion[] } | null> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return null

  const { data: quiz } = await (supabase as any)
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .eq("user_id", userId)
    .single()

  if (!quiz) return null

  const { data: questions } = await (supabase as any)
    .from("quiz_questions")
    .select("*")
    .eq("quiz_id", quizId)
    .order("question_index", { ascending: true })

  return {
    quiz: quiz as Quiz,
    questions: (questions as QuizQuestion[]) ?? [],
  }
}

export async function createQuiz(input: GenerateQuizInput): Promise<{ quiz?: Quiz; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { error: "Not authenticated" }

  let generatedQuestions
  try {
    generatedQuestions = await generateQuizQuestions(input, { supabase, userId })
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to generate quiz" }
  }

  if (generatedQuestions.length === 0) {
    return { error: "No questions could be generated" }
  }

  const title = `${input.quiz_type.replace("_", " ")} Quiz (${input.difficulty})`

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: quiz, error: quizError } = await (supabase as any)
    .from("quizzes")
    .insert({
      user_id: userId,
      subject_id: input.subject_id,
      title,
      quiz_type: input.quiz_type,
      mode: input.mode,
      question_count: generatedQuestions.length,
      difficulty: input.difficulty,
    })
    .select("*")
    .single()

  if (quizError || !quiz) {
    return { error: `Failed to create quiz: ${quizError?.message}` }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: questionsError } = await (supabase as any)
    .from("quiz_questions")
    .insert(
      generatedQuestions.map((q, i) => ({
        quiz_id: quiz.id,
        question_index: i,
        question: q.question,
        options: q.options ? JSON.stringify(q.options) : null,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        topic: q.topic,
        difficulty: q.difficulty,
      }))
    )

  if (questionsError) {
    return { error: `Failed to save questions: ${questionsError.message}` }
  }

  return { quiz: quiz as Quiz }
}

export async function submitQuizAttempt(
  quizId: string,
  answers: Array<{ question_id: string; user_answer: string }>
): Promise<{ attempt?: QuizAttempt; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { error: "Not authenticated" }

  // Get correct answers + options for text comparison
  const { data: questions } = await (supabase as any)
    .from("quiz_questions")
    .select("id, correct_answer, options")
    .eq("quiz_id", quizId)

  if (!questions) return { error: "Failed to load questions" }

  // Build correct answer TEXT (not letter) for comparison with user_answer
  const correctAnswerMap = new Map<string, string>()
  const hasOptionsMap = new Map<string, boolean>()
  for (const q of questions as Array<{ id: string; correct_answer: string; options: unknown }>) {
    const opts: string[] = Array.isArray(q.options) ? q.options : typeof q.options === "string" ? JSON.parse(q.options) : []
    hasOptionsMap.set(q.id, opts.length > 0)
    // Resolve letter → option text
    if (opts.length > 0 && q.correct_answer.length === 1 && q.correct_answer >= "A" && q.correct_answer <= "D") {
      correctAnswerMap.set(q.id, opts[q.correct_answer.charCodeAt(0) - 65] ?? q.correct_answer)
    } else {
      correctAnswerMap.set(q.id, q.correct_answer)
    }
  }

  const scoredAnswers = answers.map((a) => {
    const correct = correctAnswerMap.get(a.question_id) ?? ""
    const isShort = !hasOptionsMap.get(a.question_id)
    // short_answer: fuzzy keyword match; others: exact match
    const isCorrect = isShort
      ? isShortAnswerCorrect(a.user_answer, correct)
      : a.user_answer.toLowerCase().trim() === correct.toLowerCase().trim()
    return { ...a, is_correct: isCorrect }
  })

  const score = scoredAnswers.filter((a) => a.is_correct).length

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: attempt, error } = await (supabase as any)
    .from("quiz_attempts")
    .insert({
      user_id: userId,
      quiz_id: quizId,
      score,
      total_questions: scoredAnswers.length,
      answers: JSON.stringify(scoredAnswers),
    })
    .select("*")
    .single()

  if (error) return { error: `Failed to save attempt: ${error.message}` }

  return { attempt: attempt as QuizAttempt }
}

export async function deleteQuiz(quizId: string): Promise<{ success: boolean; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { success: false, error: "Not authenticated" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("quizzes")
    .delete()
    .eq("id", quizId)
    .eq("user_id", userId)

  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function getQuizAttempts(quizId: string): Promise<QuizAttempt[]> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return []

  const { data } = await (supabase as any)
    .from("quiz_attempts")
    .select("*")
    .eq("quiz_id", quizId)
    .eq("user_id", userId)
    .order("completed_at", { ascending: false })

  return (data as QuizAttempt[]) ?? []
}
