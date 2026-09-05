import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getQuizzesBySubject } from "@/lib/quiz/actions"

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const subjectId = searchParams.get("subjectId")
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const quizzes = await getQuizzesBySubject(subjectId)
  return NextResponse.json({ quizzes })
}
