import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getNotifications } from "@/lib/notifications/queries"
import { NotificationList } from "@/components/notifications/notification-list"

export default async function NotificationsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { notifications, unreadCount } = await getNotifications(user.id, 50, 0)

  return (
    <NotificationList
      userId={user.id}
      initialNotifications={notifications}
      initialUnreadCount={unreadCount}
    />
  )
}
