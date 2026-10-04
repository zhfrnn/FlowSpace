import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getNoteById } from "@/lib/notes/queries"
import { NoteEditor } from "@/components/notes/note-editor"

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const note = await getNoteById(id)
  if (!note) notFound()

  let project: { id: string; name: string; color: string } | null = null
  if (note.project_id) {
    const { data } = await supabase
      .from("projects")
      .select("id, name, color")
      .eq("id", note.project_id)
      .single()
    project = (data as { id: string; name: string; color: string } | null) ?? null
  }

  return (
    <NoteEditor note={note} project={project} />
  )
}
