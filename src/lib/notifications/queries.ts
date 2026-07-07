import { createClient } from "@/lib/supabase/server"
import type { Notification } from "@/types/database"

export type NotificationRow = Notification

export interface NotificationsResult {
  notifications: NotificationRow[]
  unreadCount: number
  totalCount: number
  hasMore: boolean
}

export async function getNotifications(
  userId: string,
  limit = 20,
  offset = 0
): Promise<NotificationsResult> {
  const supabase = await createClient()

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    return { notifications: [], unreadCount: 0, totalCount: 0, hasMore: false }
  }

  const { count: totalCount } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)

  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false)

  return {
    notifications: (notifications || []) as NotificationRow[],
    unreadCount: unreadCount || 0,
    totalCount: totalCount || 0,
    hasMore: (offset + limit) < (totalCount || 0),
  }
}
