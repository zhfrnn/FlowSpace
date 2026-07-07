"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"

/**
 * updateProfile — Update display_name dan avatar_url user.
 */
export async function updateProfile(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const displayName = (formData.get("display_name") as string) || null
  const avatarUrl = (formData.get("avatar_url") as string) || null

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      avatar_url: avatarUrl,
    } as never)
    .eq("id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/settings")
  revalidatePath("/dashboard")
  return { success: true }
}
