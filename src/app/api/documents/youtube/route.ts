import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { processYouTubeUrl } from "@/lib/documents/actions"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { subjectId, url } = body

  if (!subjectId || !url) {
    return NextResponse.json({ error: "subjectId and url are required" }, { status: 400 })
  }

  // Basic YouTube URL validation
  const ytRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/
  if (!ytRegex.test(url)) {
    return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 })
  }

  const result = await processYouTubeUrl(subjectId, url)

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 })
  }

  return NextResponse.json({ documentId: result.documentId })
}
