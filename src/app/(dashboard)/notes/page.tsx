import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getNotes, getNotesStats, getProjectsForNotes } from "@/lib/notes/queries"
import { NoteList } from "@/components/notes/note-list"

export default async function NotesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const [notes, projects, stats] = await Promise.all([
    getNotes(user.id),
    getProjectsForNotes(user.id),
    getNotesStats(user.id),
  ])

  return (
    <NoteList notes={notes} projects={projects} stats={stats} />
  )
}
