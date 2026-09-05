import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { ragQuery } from "@/lib/ai/rag"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { question, subjectId } = body

  if (!question || !subjectId) {
    return NextResponse.json({ error: "question and subjectId are required" }, { status: 400 })
  }

  try {
    const result = await ragQuery(question, subjectId)
    return NextResponse.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : "RAG query failed"
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
