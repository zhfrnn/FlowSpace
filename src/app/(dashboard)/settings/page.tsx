import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SettingsForm } from "@/components/settings/settings-form"
import { PasswordChange } from "@/components/settings/password-change"
import { NotificationSettings } from "@/components/settings/notification-settings"
import { getNotificationPreferences } from "@/lib/reminders/queries"

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  const profileData = (profile as unknown as {
    id: string
    email: string | null
    display_name: string | null
    avatar_url: string | null
    created_at: string
  } | null) ?? {
    id: user.id,
    email: user.email ?? null,
    display_name: user.user_metadata?.full_name ?? null,
    avatar_url: user.user_metadata?.avatar_url ?? null,
    created_at: user.created_at,
  }

  // Pastikan email selalu ada (fallback ke auth user email)
  const finalProfile = {
    ...profileData,
    email: profileData.email || user.email || null,
  }

  const notifPrefs = await getNotificationPreferences(user.id)

  return (
    <div className="max-w-lg mx-auto page-section">
      <section className="page-section-compact">
        <SettingsForm profile={finalProfile} />
      </section>
      <section className="page-section-compact">
        <PasswordChange />
      </section>
      <section className="page-section-compact">
        <NotificationSettings initialPrefs={notifPrefs} />
      </section>
    </div>
  )
}
