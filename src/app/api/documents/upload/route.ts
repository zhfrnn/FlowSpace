import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { uploadDocuments } from "@/lib/documents/actions"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const formData = await request.formData()
  const subjectId = formData.get("subjectId") as string
  if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 })

  const files: File[] = []
  for (const [key, value] of formData.entries()) {
    if (key === "files" && value instanceof File) {
      files.push(value)
    }
  }

  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 })
  }

  const result = await uploadDocuments(subjectId, files, user.id)

  return NextResponse.json({
    documentIds: result.documentIds,
    errors: result.errors,
  })
}
