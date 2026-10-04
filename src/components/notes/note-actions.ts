"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { groqChat } from "@/lib/ai/client"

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
  const tags = parseTags(formData.get("tags") as string | null)

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title,
      content,
      project_id: projectId,
      tags,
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

/**
 * parseTags — "tag-a, tag b" → ["tag-a", "tag b"], buang kosong, cap 10.
 */
function parseTags(raw: string | null): string[] {
  if (!raw) return []
  return raw
    .split(",")
    .map((t) => t.trim().replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 10)
}

/**
 * updateNoteTags — Persist tags dari editor (comma separated).
 */
export async function updateNoteTags(noteId: string, raw: string) {
  const supabase = await createActionClient()

  const { error } = await supabase
    .from("notes")
    .update({ tags: parseTags(raw) } as never)
    .eq("id", noteId)

  if (!error) revalidatePath("/notes")
  return { error: error?.message || null }
}

/**
 * toggleNotePin — Pin/unpin note (Knowledge Asset).
 */
export async function toggleNotePin(noteId: string, pinned: boolean) {
  const supabase = await createActionClient()

  const { error } = await supabase
    .from("notes")
    .update({ is_pinned: pinned } as never)
    .eq("id", noteId)

  if (error) return { error: error.message }

  revalidatePath("/notes")
  return { success: true }
}

/**
 * summarizeNote — Generate AI Key Synthesis dari isi note → simpan ai_summary.
 */
export async function summarizeNote(noteId: string) {
  const supabase = await createActionClient()

  const { data: note, error: fetchError } = await supabase
    .from("notes")
    .select("title, content")
    .eq("id", noteId)
    .single()

  if (fetchError || !note) return { error: "Note not found." }

  const title = (note as { title: string }).title
  const content = (note as { content: string }).content
  if (!content.trim()) return { error: "Note is empty." }

  const result = await groqChat(
    [
      {
        role: "system",
        content:
          "You are a research assistant. Summarize the note in 2-3 concise sentences of markdown. Output ONLY the summary, no preamble.",
      },
      { role: "user", content: `Title: ${title}\n\nContent:\n${content.slice(0, 6000)}` },
    ],
    { temperature: 0.3, maxTokens: 200 }
  )

  if ("error" in result) return { error: result.error }

  const { error } = await supabase
    .from("notes")
    .update({ ai_summary: result.content } as never)
    .eq("id", noteId)

  if (error) return { error: error.message }

  revalidatePath("/notes")
  return { success: true, summary: result.content }
}

/**
 * generateStudyGuide — Gabungkan semua note → AI → note "Study Guide" baru.
 */
export async function generateStudyGuide() {
  const supabase = await createActionClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: "Not authenticated" }

  const { data: notes, error: fetchError } = await supabase
    .from("notes")
    .select("title, content")
    .eq("user_id", user.id)
    .eq("is_archived", false)
    .order("updated_at", { ascending: false })
    .limit(50)

  if (fetchError) return { error: fetchError.message }

  const corpus = (notes as { title: string; content: string }[] | null)
    ?.filter((n) => n.content.trim())
    .map((n) => `## ${n.title}\n${n.content.slice(0, 2000)}`)
    .join("\n\n")
    .slice(0, 12000)

  if (!corpus) return { error: "No note content to work with." }

  const result = await groqChat(
    [
      {
        role: "system",
        content:
          "You are a study guide generator. Produce a well-structured markdown study guide with sections: Overview, Key Concepts, Detailed Summary, and Action Items. Use headings, bullet points, and bold terms. Output ONLY the study guide markdown, no preamble.",
      },
      { role: "user", content: corpus },
    ],
    { temperature: 0.4, maxTokens: 2000, timeout: 60_000 }
  )

  if ("error" in result) return { error: result.error }

  const title = `Study Guide — ${new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title,
      content: result.content,
      tags: ["study-guide"],
      is_archived: false,
    } as never)
    .select("id")
    .single()

  if (error) return { error: error.message }

  revalidatePath("/notes")
  return { success: true, id: (data as unknown as { id: string })?.id }
}
