import "server-only"

import { createClient } from "@/lib/supabase/server"
import { formatDateKey } from "@/lib/utils"

export type FocusSession = {
  id: string
  user_id: string
  project_id: string | null
  started_at: string
  ended_at: string | null
  completed_at: string | null
  is_completed: boolean
  duration_minutes: number
  actual_minutes: number | null
  notes: string | null
  mode: "classic" | "pomodoro"
  created_at: string
}

/**
 * getTodayFocusMinutes — Total menit fokus hari ini.
 */
export async function getTodayFocusMinutes(userId: string): Promise<number> {
  const supabase = await createClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data: sessions } = await supabase
    .from("focus_sessions")
    .select("duration_minutes")
    .eq("user_id", userId)
    .eq("is_completed", true)
    .gte("started_at", formatDateKey(today))

  const list = (sessions || []) as { duration_minutes: number }[]

  return list.reduce((sum, s) => sum + s.duration_minutes, 0)
}

/**
 * getRecentFocusSessions — Ambil session terakhir (hari ini + 7 hari lalu).
 */
export async function getRecentFocusSessions(userId: string): Promise<FocusSession[]> {
  const supabase = await createClient()

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const { data: sessions } = await supabase
    .from("focus_sessions")
    .select("*")
    .eq("user_id", userId)
    .gte("started_at", sevenDaysAgo.toISOString())
    .order("started_at", { ascending: false })
    .limit(50)

  return (sessions || []) as unknown as FocusSession[]
}

/**
 * getFocusHistory — Ambil semua session (limit 50).
 */
export async function getFocusHistory(userId: string): Promise<FocusSession[]> {
  const supabase = await createClient()

  const { data: sessions } = await supabase
    .from("focus_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(50)

  return (sessions || []) as unknown as FocusSession[]
}
