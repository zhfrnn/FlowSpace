"use server"

import { createActionClient, createClient } from "@/lib/supabase/server"
import { notifyFocusCompleted } from "@/lib/notifications/helpers"
import { awardXp } from "@/features/gamification/actions"
import { XP_REWARDS } from "@/features/gamification/constants"

/**
 * startFocusSession — Buat session baru ketika user mulai fokus.
 */
export async function startFocusSession(
  durationMinutes: number,
  mode: "classic" | "pomodoro" = "classic",
  projectId?: string | null
) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data, error } = await supabase
    .from("focus_sessions")
    .insert({
      user_id: user.id,
      started_at: new Date().toISOString(),
      duration_minutes: durationMinutes,
      mode,
      project_id: projectId || null,
    } as never)
    .select("id")
    .single()

  if (error) return { error: error.message }

  return { sessionId: (data as { id: string }).id }
}

/**
 * endFocusSession — Selesaikan session ketika timer habis atau di-stop.
 */
export async function endFocusSession(sessionId: string, actualMinutes: number) {
  const supabase = await createActionClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { error } = await supabase
    .from("focus_sessions")
    .update({
      completed_at: new Date().toISOString(),
      actual_minutes: actualMinutes,
      is_completed: true,
    } as never)
    .eq("id", sessionId)

  if (error) return { error: error.message }

  if (user) {
    await notifyFocusCompleted(user.id, actualMinutes)
    await awardXp(user.id, XP_REWARDS.FOCUS_SESSION)
  }

  return { success: true }
}

/**
 * getActiveSession — Cek apakah user punya session aktif (belum ended_at).
 */
export async function getActiveSession() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: sessions } = await supabase
    .from("focus_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_completed", false)
    .order("started_at", { ascending: false })
    .limit(1)

  const list = (sessions || []) as unknown as { id: string; started_at: string; duration_minutes: number; mode: "classic" | "pomodoro" }[]
  return list.length > 0 ? list[0] : null
}

/**
 * getFocusSummary — Agregat session 30 hari jadi ringkasan data (string).
 * Analisisnya dilakukan AI di popup chat (openAiChat) — 1 panggilan AI saja.
 */
export async function getFocusSummary(): Promise<{ summary?: string; error?: string }> {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const since = new Date()
  since.setDate(since.getDate() - 29)

  const res = await supabase
    .from("focus_sessions")
    .select("duration_minutes, actual_minutes, is_completed, mode, started_at")
    .eq("user_id", user.id)
    .gte("started_at", since.toISOString())
    .order("started_at", { ascending: true })
    .limit(200)
  const sessions = (res as unknown as {
    data: { duration_minutes: number; actual_minutes: number | null; is_completed: boolean; mode: string; started_at: string }[] | null
  }).data

  const list = sessions ?? []
  if (list.length === 0) return { error: "No focus sessions to analyze yet." }

  const completed = list.filter((s) => s.is_completed)
  const totalMin = completed.reduce((sum, s) => sum + s.duration_minutes, 0)
  const avgMin = completed.length > 0 ? Math.round(totalMin / completed.length) : 0
  const byMode = list.reduce<Record<string, number>>((acc, s) => {
    acc[s.mode] = (acc[s.mode] || 0) + 1
    return acc
  }, {})
  const byDay = list.reduce<Record<string, number>>((acc, s) => {
    const day = s.started_at.slice(0, 10)
    acc[day] = (acc[day] || 0) + s.duration_minutes
    return acc
  }, {})
  const dayTotals = Object.entries(byDay).sort((a, b) => b[1] - a[1])
  const bestDay = dayTotals[0]
  const quietDays = 30 - dayTotals.length
  const todayStr = new Date().toISOString().slice(0, 10)
  const todayCount = (byDay[todayStr] || 0) > 0 ? 1 : 0

  const summary = [
    `My focus data for the last 30 days:`,
    `- sessions: ${list.length} started, ${completed.length} completed (${list.length > 0 ? Math.round((completed.length / list.length) * 100) : 0}% completion)`,
    `- total focused: ${totalMin} min, average ${avgMin} min per completed session`,
    `- modes: ${Object.entries(byMode).map(([m, n]) => `${m} x${n}`).join(", ")}`,
    `- best day: ${bestDay ? `${bestDay[0]} (${bestDay[1]} min)` : "none"}, days with no session: ${quietDays}`,
    `- today: ${todayCount ? "has a session" : "no session yet"}`,
    `Analyze this: completion rate, session length fit, and timing patterns. Reply with 4-6 short markdown bullet points of concrete tweaks for my next focus blocks, one line each. No preamble.`,
  ].join("\n")

  return { summary }
}
