"use server"

import { createActionClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function uploadAvatar(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const file = formData.get("avatar") as File
  if (!file) return { error: "No file selected" }

  if (file.size > 2 * 1024 * 1024) return { error: "File too large (max 2MB)" }

  const ext = file.name.split(".").pop()?.toLowerCase()
  const allowed = ["png", "jpg", "jpeg", "webp", "gif"]
  if (!ext || !allowed.includes(ext)) return { error: "Invalid file type" }

  const path = `${user.id}/avatar.${ext}`

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true })

  if (uploadError) return { error: uploadError.message }

  const { data: { publicUrl } } = supabase.storage
    .from("avatars")
    .getPublicUrl(path)

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: publicUrl } as never)
    .eq("id", user.id)

  if (updateError) return { error: updateError.message }

  revalidatePath("/settings")
  revalidatePath("/dashboard")
  return { success: true, avatarUrl: publicUrl }
}
