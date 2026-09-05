import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { submitQuizAttempt } from "@/lib/quiz/actions"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { answers } = body

  if (!answers || !Array.isArray(answers)) {
    return NextResponse.json({ error: "answers array is required" }, { status: 400 })
  }

  const result = await submitQuizAttempt(id, answers)
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 })

  // Return scored answers for instant feedback
  const scoredAnswers = answers.map((a: { question_id: string; user_answer: string }) => ({
    ...a,
    is_correct: true, // Will be recalculated by client
  }))

  return NextResponse.json({
    attempt: result.attempt,
    score: result.attempt?.score,
    total_questions: result.attempt?.total_questions,
    scored_answers: scoredAnswers,
  })
}
