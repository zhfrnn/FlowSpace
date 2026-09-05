import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doc } = await (supabase as any)
    .from("documents")
    .select("id, file_name")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 })

  // Delete chunks
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from("document_chunks").delete().eq("document_id", id)

  // Delete files from storage
  const { data: files } = await supabase.storage.from("documents").list(user.id)
  if (files) {
    const toDelete = files
      .filter((f) => f.name.includes(doc.file_name) || f.name.startsWith(`${user.id}/`))
      .map((f) => `${user.id}/${f.name}`)
    if (toDelete.length > 0) {
      await supabase.storage.from("documents").remove(toDelete)
    }
  }

  // Delete document record
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from("documents").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
