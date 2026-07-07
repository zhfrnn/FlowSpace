"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { notifyHabitStreak } from "@/lib/notifications/helpers"
import { awardXp } from "@/features/gamification/actions"
import { XP_REWARDS } from "@/features/gamification/constants"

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
