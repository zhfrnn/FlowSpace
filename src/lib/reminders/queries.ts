import "server-only"

import { createClient } from "@/lib/supabase/server"
import type { NotificationPreference } from "@/types/database"

export async function getNotificationPreferences(userId: string): Promise<NotificationPreference | null> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .single()

  return (data as NotificationPreference | null)
}
