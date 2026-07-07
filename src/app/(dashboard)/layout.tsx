import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { MainLayout } from "@/components/layout/main-layout"
import { getNotifications } from "@/lib/notifications/queries"
import { getNotificationPreferences } from "@/lib/reminders/queries"
import { captureError } from "@/lib/logger"
import type { Profile } from "@/types/database"

/**
 * Dashboard Layout — Server Component.
 * 
 * KENAPA FETCH USER DI SINI?
 * Layout ini adalah Server Component. Kita bisa langsung
 * panggil Supabase tanpa khawatir API key bocor ke client.
 * 
 * Data user dikirim sebagai prop ke MainLayout (Client Component).
 * 
 * PROXY SUDAH PROTEKSI?
 * Ya, proxy di src/proxy.ts sudah memastikan hanya user
 * dengan session valid yang bisa mengakses route ini.
 * Tapi kita tetap perlu data user untuk ditampilkan di TopBar.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) {
    captureError(userError, { url: "/dashboard" })
  }

  // Fallback: jika proxy somehow tidak bekerja
  if (!user) {
    redirect("/login")
  }

  // Ambil profile dari tabel profiles
  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .single()

  if (profileError) {
    captureError(profileError, { userId: user.id, url: "/dashboard" })
  }

  const profile = profileData as Pick<Profile, "display_name" | "avatar_url"> | null

  let notificationData: Awaited<ReturnType<typeof getNotifications>> = { notifications: [], unreadCount: 0, totalCount: 0, hasMore: false }
  let notifPrefs: Awaited<ReturnType<typeof getNotificationPreferences>> | null = null

  try {
    const [notifications, prefs] = await Promise.all([
      getNotifications(user.id, 20, 0),
      getNotificationPreferences(user.id),
    ])
    notificationData = notifications
    notifPrefs = prefs
  } catch (err) {
    captureError(err, { userId: user.id, url: "/dashboard" })
  }

  return (
    <MainLayout
      user={{
        id: user.id,
        display_name: profile?.display_name || user.user_metadata?.full_name || null,
        avatar_url: profile?.avatar_url || user.user_metadata?.avatar_url || null,
        email: user.email ?? null,
      }}
      initialNotifications={notificationData.notifications}
      initialUnreadCount={notificationData.unreadCount}
      desktopNotificationsEnabled={notifPrefs?.desktop_notifications ?? false}
    >
      {children}
    </MainLayout>
  )
}
