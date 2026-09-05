import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { reviewFlashcard } from "@/lib/flashcards/actions"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { quality } = body

  if (quality === undefined || quality < 1 || quality > 5) {
    return NextResponse.json({ error: "quality (1-5) is required" }, { status: 400 })
  }

  const result = await reviewFlashcard(id, quality)
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 })

  return NextResponse.json({ flashcard: result.flashcard })
}
