"use server"

import { createActionClient } from "@/lib/supabase/server"
import { generateQuizQuestions } from "./generate"
import type { Quiz, QuizQuestion, QuizAttempt, GenerateQuizInput } from "./types"

async function getSupabaseAndUser() {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, userId: user?.id ?? null }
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

  // Get correct answers
  const { data: questions } = await (supabase as any)
    .from("quiz_questions")
    .select("id, correct_answer")
    .eq("quiz_id", quizId)

  if (!questions) return { error: "Failed to load questions" }

  const questionMap = new Map<string, string>(
    (questions as Array<{ id: string; correct_answer: string }>).map((q) => [q.id, q.correct_answer])
  )

  const scoredAnswers = answers.map((a) => ({
    ...a,
    is_correct: a.user_answer.toLowerCase().trim() === (questionMap.get(a.question_id) ?? "").toLowerCase().trim(),
  }))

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
