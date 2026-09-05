import { createActionClient } from "@/lib/supabase/server"

async function getSupabaseAndUser() {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, userId: user?.id ?? null }
}

export async function deleteDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { success: false, error: "Not authenticated" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: doc } = await (supabase as any)
    .from("documents")
    .select("id, file_name")
    .eq("id", documentId)
    .eq("user_id", userId)
    .single()

  if (!doc) return { success: false, error: "Document not found" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from("document_chunks").delete().eq("document_id", documentId)

  const { data: files } = await supabase.storage.from("documents").list(userId)
  if (files) {
    const toDelete = files
      .filter((f) => f.name.includes(doc.file_name) || f.name.startsWith(`${userId}/`))
      .map((f) => `${userId}/${f.name}`)
    if (toDelete.length > 0) {
      await supabase.storage.from("documents").remove(toDelete)
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from("documents").delete().eq("id", documentId)
  if (error) return { success: false, error: error.message }

  return { success: true }
}
