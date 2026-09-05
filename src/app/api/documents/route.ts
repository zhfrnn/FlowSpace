import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const subjectId = searchParams.get("subjectId")
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const { data } = await (supabase as any)
    .from("documents")
    .select("*")
    .eq("user_id", user.id)
    .eq("subject_id", subjectId)
    .order("created_at", { ascending: false })

  return NextResponse.json({ documents: data ?? [] })
}
