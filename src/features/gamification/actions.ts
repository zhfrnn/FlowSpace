"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { XP_REWARDS, ACHIEVEMENTS, getLevelInfo } from "./constants"

type XpResult = {
  totalXp: number
  currentLevel: number
  leveledUp: boolean
  newAchievements: string[]
}

export async function awardXp(userId: string, amount: number): Promise<XpResult> {
  const supabase = await createActionClient()

  const { data: profile } = await (supabase
    .from("profiles")
    .select("total_xp, current_level")
    .eq("id", userId)
    .single() as unknown as Promise<{ data: { total_xp: number; current_level: number } | null }>)

  const oldLevel = profile?.current_level ?? 1
  const oldXp = profile?.total_xp ?? 0
  const newXp = oldXp + amount
  const newLevel = getLevelInfo(newXp).level

  await supabase
    .from("profiles")
    .update({ total_xp: newXp } as never)
    .eq("id", userId)

  return {
    totalXp: newXp,
    currentLevel: newLevel,
    leveledUp: newLevel > oldLevel,
    newAchievements: [],
  }
}

export async function awardXpAndCheckAchievements(
  userId: string,
  amount: number,
  context: {
    totalCompletions30: number
    totalStreak: number
    totalHabits: number
    dailyCounts: number[]
    completedToday: number
    activeDays: number
    level: number
  }
): Promise<XpResult> {
  const supabase = await createActionClient()
  const svc = createServiceClient()

  const { data: profile } = await (supabase
    .from("profiles")
    .select("total_xp, current_level")
    .eq("id", userId)
    .single() as unknown as Promise<{ data: { total_xp: number; current_level: number } | null }>)

  const oldLevel = profile?.current_level ?? 1
  const oldXp = profile?.total_xp ?? 0
  const newXp = oldXp + amount
  const levelInfo = getLevelInfo(newXp)

  await (supabase.from("profiles").update({ total_xp: newXp } as never).eq("id", userId) as unknown as Promise<{ error: { message: string } | null }>)

  const { data: existing } = await (svc
    .from("user_achievements")
    .select("achievement_id")
    .eq("user_id", userId) as unknown as Promise<{ data: { achievement_id: string }[] | null }>)

  const unlocked = new Set((existing ?? []).map((a) => a.achievement_id))
  const newlyUnlocked: string[] = []

  for (const a of ACHIEVEMENTS) {
    if (unlocked.has(a.id)) continue

    let earned = false

    switch (a.id) {
      case "first":
        earned = context.totalCompletions30 > 0
        break
      case "streak-3":
        earned = context.totalStreak >= 3
        break
      case "week":
        earned = context.totalStreak >= 7
        break
      case "perfect-week":
        earned = context.totalHabits > 0 && context.dailyCounts.slice(-7).every((c) => c === context.totalHabits)
        break
      case "streak-30":
        earned = context.totalStreak >= 30
        break
      case "active-30":
        earned = context.activeDays >= 30 && context.totalHabits > 0
        break
      case "all-today":
        earned = context.completedToday === context.totalHabits && context.totalHabits > 0
        break
      case "level-5":
        earned = levelInfo.level >= 5
        break
    }

    if (earned) {
      await (svc.from("user_achievements").insert({
        user_id: userId,
        achievement_id: a.id,
      } as never) as unknown as Promise<{ error: { message: string } | null }>)
      newlyUnlocked.push(a.id)
    }
  }

  revalidatePath("/habits")
  revalidatePath("/dashboard")

  return {
    totalXp: newXp,
    currentLevel: levelInfo.level,
    leveledUp: levelInfo.level > oldLevel,
    newAchievements: newlyUnlocked,
  }
}

export async function awardXpForHabit(
  userId: string,
  streak: number,
  context: {
    totalCompletions30: number
    totalStreak: number
    totalHabits: number
    dailyCounts: number[]
    completedToday: number
    activeDays: number
    level: number
  }
): Promise<XpResult> {
  const amount = XP_REWARDS.HABIT_COMPLETION + streak * XP_REWARDS.STREAK_BONUS_PER_DAY
  return awardXpAndCheckAchievements(userId, amount, context)
}
