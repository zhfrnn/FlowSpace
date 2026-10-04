"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { notifyHabitStreak } from "@/lib/notifications/helpers"
import { awardXp } from "@/features/gamification/actions"
import { XP_REWARDS } from "@/features/gamification/constants"
import { HABIT_CATEGORIES, categoryLabel } from "@/lib/habits/categories"
import { groqChat } from "@/lib/ai/client"

const VALID_CATEGORIES = HABIT_CATEGORIES.map((c) => c.value) as string[]

function readCategory(formData: FormData): string {
  const c = (formData.get("category") as string) || "routine"
  return VALID_CATEGORIES.includes(c) ? c : "routine"
}

/**
 * createHabit — Buat habit baru.
 */
export async function createHabit(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const name = (formData.get("name") as string)?.trim()
  if (!name) return { error: "Name is required" }

  const { error } = await supabase.from("habits").insert({
    user_id: user.id,
    name,
    description: (formData.get("description") as string) || null,
    color: (formData.get("color") as string) || "#22C55E",
    frequency: "daily",
    category: readCategory(formData),
  } as never)

  if (error) return { error: error.message }

  revalidatePath("/habits")
  return { success: true }
}

/**
 * updateHabit — Update habit.
 */
export async function updateHabit(habitId: string, formData: FormData) {
  const supabase = await createActionClient()

  const name = (formData.get("name") as string)?.trim()
  if (!name) return { error: "Name is required" }

  const { error } = await supabase
    .from("habits")
    .update({
      name,
      description: (formData.get("description") as string) || null,
      color: (formData.get("color") as string) || "#22C55E",
      category: readCategory(formData),
    } as never)
    .eq("id", habitId)

  if (error) return { error: error.message }

  revalidatePath("/habits")
  return { success: true }
}

/**
 * deleteHabit — Hapus habit + semua log-nya (CASCADE).
 */
export async function deleteHabit(habitId: string) {
  const supabase = await createActionClient()

  const { error } = await (supabase
    .from("habits")
    .delete()
    .eq("id", habitId) as unknown as Promise<{ error: { message: string } | null }>)

  if (error) return { error: error.message }

  revalidatePath("/habits")
  return { success: true }
}

/**
 * analyzeHabitPatterns — Agregat habit 30 hari → AI → rekomendasi optimasi (on-demand, tanpa Apply).
 */
export async function analyzeHabitPatterns(): Promise<{ analysis?: string; error?: string }> {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const since = new Date()
  since.setDate(since.getDate() - 29)
  const sinceStr = since.toISOString().slice(0, 10)

  const [habitsRes, logsRes] = await Promise.all([
    supabase.from("habits").select("id, name, category, color") as unknown as Promise<{ data: { id: string; name: string; category: string; color: string }[] | null; error: unknown }>,
    supabase.from("habit_logs").select("habit_id, completed_date").eq("user_id", user.id).gte("completed_date", sinceStr) as unknown as Promise<{ data: { habit_id: string; completed_date: string }[] | null; error: unknown }>,
  ])

  const habits = habitsRes.data ?? []
  const logs = logsRes.data ?? []
  if (habits.length === 0) return { error: "No habits to analyze yet." }

  const lines = habits.map((h) => {
    const mine = logs.filter((l) => l.habit_id === h.id)
    const days = mine.map((l) => l.completed_date).sort()
    const weekdays = mine.filter((l) => {
      const d = new Date(l.completed_date + "T00:00:00").getDay()
      return d === 0 || d === 6
    }).length
    return `- ${h.name} [${categoryLabel(h.category || "routine")}]: ${days.length}/30 days logged, ${weekdays} on weekends, latest: ${days[days.length - 1] ?? "none"}`
  })

  const result = await groqChat(
    [
      {
        role: "system",
        content:
          "You are a habit optimization coach for a university student. Given 30-day habit logs, reply with 4-6 short markdown bullet points: concrete tweaks (timing, stacking, environment, week gaps), one line each. No preamble, no closing.",
      },
      { role: "user", content: lines.join("\n") },
    ],
    { temperature: 0.4, maxTokens: 350 }
  )

  if ("error" in result) return { error: result.error }
  return { analysis: result.content }
}

/**
 * toggleHabitLog — Toggle log untuk habit tertentu pada tanggal tertentu.
 * - Jika sudah ada log untuk habit + tanggal tersebut → hapus (uncheck)
 * - Jika belum ada → buat (check)
 */
export async function toggleHabitLog(habitId: string, date: string, currentlyLogged: boolean) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  if (currentlyLogged) {
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", habitId)
      .eq("completed_date", date)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase
      .from("habit_logs")
      .insert({ habit_id: habitId, user_id: user.id, completed_date: date } as never)
    if (error) return { error: error.message }

    const { data: habit } = await (supabase
      .from("habits")
      .select("name")
      .eq("id", habitId)
      .single() as unknown as Promise<{ data: { name: string } | null }>)

    if (habit) {
      const { count } = await supabase
        .from("habit_logs")
        .select("*", { count: "exact", head: true })
        .eq("habit_id", habitId)

      if (count && count >= 3) {
        await notifyHabitStreak(user.id, count, habit.name)
      }
    }

    await awardXp(user.id, XP_REWARDS.HABIT_COMPLETION)
  }

  return { success: true }
}
