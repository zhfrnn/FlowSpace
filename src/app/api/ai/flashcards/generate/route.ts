import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createFlashcards } from "@/lib/flashcards/actions"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { subject_id, count, difficulty, document_ids } = body

  if (!subject_id) {
    return NextResponse.json({ error: "subject_id is required" }, { status: 400 })
  }

  const result = await createFlashcards({
    subject_id,
    count: count ?? 10,
    difficulty: difficulty ?? "medium",
    document_ids: document_ids ?? undefined,
  })

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 })
  }

  return NextResponse.json({ count: result.count })
}
