import "server-only"

import { createClient } from "@/lib/supabase/server"

export type NoteRow = {
  id: string
  user_id: string
  project_id: string | null
  title: string
  content: string
  is_archived: boolean
  created_at: string
  updated_at: string
}

/**
 * getNotes — Ambil semua notes milik user (tidak termasuk archived).
 */
export async function getNotes(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", userId)
    .eq("is_archived", false)
    .order("updated_at", { ascending: false })
    .limit(50)

  return (data || []) as unknown as NoteRow[]
}

/**
 * getNoteById — Ambil satu note.
 */
export async function getNoteById(noteId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("notes")
    .select("*")
    .eq("id", noteId)
    .single()

  return data as unknown as NoteRow | null
}

/**
 * getProjectsForNotes — Ambil daftar project untuk dropdown.
 */
export async function getProjectsForNotes(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("projects")
    .select("id, name, color")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("name", { ascending: true })

  return (data || []) as { id: string; name: string; color: string }[]
}
