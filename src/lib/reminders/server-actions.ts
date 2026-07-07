"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"

export async function updateNotificationPrefs(
  prefs: Record<string, boolean | string>
) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const updateData: Record<string, boolean | string> = {}
  const allowedKeys = [
    "deadline_today",
    "deadline_tomorrow",
    "deadline_overdue",
    "deadline_this_week",
    "habit_reminders",
    "habit_reminder_time",
    "desktop_notifications",
    "email_notifications",
  ]

  for (const key of allowedKeys) {
    if (key in prefs) {
      updateData[key] = prefs[key]
    }
  }

  if (Object.keys(updateData).length === 0) return null

  const { data } = await supabase
    .from("notification_preferences")
    .upsert({ user_id: user.id, ...updateData } as never)
    .select()
    .single()

  revalidatePath("/settings")
  return data as Record<string, unknown> | null
}
