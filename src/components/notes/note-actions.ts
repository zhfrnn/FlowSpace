"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"

/**
 * createNote — Buat note baru.
 */
export async function createNote(formData: FormData) {
  const supabase = await createActionClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: "Not authenticated" }

  const title = (formData.get("title") as string)?.trim() || "Untitled"
  const content = (formData.get("content") as string) || ""
  const projectId = (formData.get("project_id") as string) || null

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title,
      content,
      project_id: projectId,
      is_archived: false,
    } as never)
    .select("id")
    .single()

  if (error) return { error: error.message }

  revalidatePath("/notes")
  revalidatePath("/dashboard")

  return { success: true, id: (data as unknown as { id: string })?.id }
}

/**
 * updateNote — Update title, content, project_id.
 */
export async function updateNote(noteId: string, formData: FormData) {
  const supabase = await createActionClient()

  const title = (formData.get("title") as string)?.trim() || "Untitled"
  const content = (formData.get("content") as string) || ""

  const { error } = await supabase
    .from("notes")
    .update({ title, content } as never)
    .eq("id", noteId)

  if (error) return { error: error.message }

  revalidatePath("/notes")
  revalidatePath(`/notes/${noteId}`)
  return { success: true }
}

/**
 * updateNoteContent — Auto-save: hanya update content.
 * Dipanggil oleh debounce di NoteEditor.
 */
export async function updateNoteContent(noteId: string, content: string) {
  const supabase = await createActionClient()

  const { error } = await supabase
    .from("notes")
    .update({ content } as never)
    .eq("id", noteId)

  return { error: error?.message || null }
}

/**
 * updateNoteTitle — Update title saja.
 */
export async function updateNoteTitle(noteId: string, title: string) {
  const supabase = await createActionClient()

  const { error } = await supabase
    .from("notes")
    .update({ title: title.trim() || "Untitled" } as never)
    .eq("id", noteId)

  if (!error) revalidatePath("/notes")
  return { error: error?.message || null }
}

/**
 * deleteNote — Hapus note.
 */
export async function deleteNote(noteId: string) {
  const supabase = await createActionClient()

  const { error } = await (supabase
    .from("notes")
    .delete()
    .eq("id", noteId) as unknown as Promise<{ error: { message: string } | null }>)

  if (error) return { error: error.message }

  revalidatePath("/notes")
  revalidatePath("/dashboard")
  return { success: true }
}
