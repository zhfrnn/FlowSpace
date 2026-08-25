"use server"

import { createActionClient, createClient } from "@/lib/supabase/server"
import { notifyFocusCompleted } from "@/lib/notifications/helpers"
import { awardXp } from "@/features/gamification/actions"
import { XP_REWARDS } from "@/features/gamification/constants"

/**
 * startFocusSession — Buat session baru ketika user mulai fokus.
 */
export async function startFocusSession(durationMinutes: number) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data, error } = await supabase
    .from("focus_sessions")
    .insert({
      user_id: user.id,
      started_at: new Date().toISOString(),
      duration_minutes: durationMinutes,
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

  const list = (sessions || []) as unknown as { id: string; started_at: string; duration_minutes: number }[]
  return list.length > 0 ? list[0] : null
}
