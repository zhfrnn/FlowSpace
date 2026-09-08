import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getFlashcardsBySubject, deleteAllFlashcardsBySubject, resetFlashcardsBySubject } from "@/lib/flashcards/actions"

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const subjectId = searchParams.get("subjectId")
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const flashcards = await getFlashcardsBySubject(subjectId)
  return NextResponse.json({ flashcards })
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const subjectId = searchParams.get("subjectId")
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const result = await resetFlashcardsBySubject(subjectId)
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const subjectId = searchParams.get("subjectId")
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const result = await deleteAllFlashcardsBySubject(subjectId)
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 })
  return NextResponse.json({ success: true })
}
