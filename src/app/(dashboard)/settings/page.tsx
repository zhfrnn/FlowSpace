import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getNotificationPreferences } from "@/lib/reminders/queries"
import { getGamificationData } from "@/features/gamification/queries"
import { getAcademicSummary } from "@/lib/academic/queries"
import { PageHeader } from "@/components/ui/page-header"
import { SettingsTabs } from "@/components/settings/settings-tabs"
import type { ClassScheduleData } from "@/lib/dashboard/queries"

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

  const finalProfile = {
    ...profileData,
    email: profileData.email || user.email || null,
  }

  const [
    notifPrefs,
    gamification,
    summary,
    focusRes,
    tasksCountRes,
    scheduleRes,
    habitLogsRes,
  ] = await Promise.all([
    getNotificationPreferences(user.id),
    getGamificationData(user.id),
    getAcademicSummary(user.id),
    supabase
      .from("focus_sessions")
      .select("duration_minutes, started_at, is_completed")
      .eq("user_id", user.id)
      .eq("is_completed", true)
      .order("started_at", { ascending: false })
      .limit(500),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "done"),
    supabase
      .from("class_schedule")
      .select("id, day_of_week, start_time, end_time, room, subject:subject_id(name, color)")
      .eq("user_id", user.id),
    supabase
      .from("habit_logs")
      .select("completed_date")
      .eq("user_id", user.id)
      .order("completed_date", { ascending: false })
      .limit(365),
  ])

  const focusSessions = (focusRes.data ?? []) as unknown as {
    duration_minutes: number
    started_at: string
    is_completed: boolean
  }[]

  const schedule = (scheduleRes.data ?? []) as unknown as ClassScheduleData[]

  // personal best streak from habit log dates
  const dateSet = new Set(
    ((habitLogsRes.data ?? []) as unknown as { completed_date: string }[]).map((l) => l.completed_date)
  )
  const dates = [...dateSet].sort()
  let best = 0
  let run = 0
  let prev = ""
  for (const d of dates) {
    if (prev) {
      const p = new Date(prev + "T00:00:00")
      p.setDate(p.getDate() + 1)
      const pad = (n: number) => String(n).padStart(2, "0")
      const key = `${p.getFullYear()}-${pad(p.getMonth() + 1)}-${pad(p.getDate())}`
      run = key === d ? run + 1 : 1
    } else {
      run = 1
    }
    if (run > best) best = run
    prev = d
  }

  return (
    <div className="page-section max-w-5xl mx-auto">
      <PageHeader
        title="Settings"
        subtitle="Account → Profile & Academic Identity"
      />
      <SettingsTabs
        identity={{
          profile: finalProfile,
          gamification,
          summary,
          focusSessions,
          tasksCompleted: tasksCountRes.count ?? 0,
          streak: best,
          schedule,
        }}
        notifPrefs={notifPrefs}
      />
    </div>
  )
}
