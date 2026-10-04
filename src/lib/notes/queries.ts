import "server-only"

import { createClient } from "@/lib/supabase/server"

export type NoteRow = {
  id: string
  user_id: string
  project_id: string | null
  title: string
  content: string
  tags: string[]
  is_pinned: boolean
  ai_summary: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export type NotesStats = {
  total: number
  linked: number
  summarized: number
  archived: number
}

/**
 * getNotes — Semua notes milik user (termasuk archived; filter archived di client).
 * Sinkron dengan useNotes supaya props RSC & cache client punya isi sama.
 * Pinned diurutkan ke atas, lalu terbaru.
 */
export async function getNotes(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", userId)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false })

  return (data || []) as unknown as NoteRow[]
}

/**
 * getNotesStats — 4 count untuk stat cards.
 */
export async function getNotesStats(userId: string): Promise<NotesStats> {
  const supabase = await createClient()

  const [total, linked, summarized, archived] = await Promise.all([
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_archived", false),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_archived", false).not("project_id", "is", null),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_archived", false).not("ai_summary", "is", null),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_archived", true),
  ])

  return {
    total: total.count ?? 0,
    linked: linked.count ?? 0,
    summarized: summarized.count ?? 0,
    archived: archived.count ?? 0,
  }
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
