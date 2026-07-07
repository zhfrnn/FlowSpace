import "server-only"

import { createClient } from "@/lib/supabase/server"
import { getLevelInfo } from "./constants"

export interface GamificationData {
  totalXp: number
  currentLevel: number
  levelInfo: { level: number; current: number; next: number }
  achievements: string[]
}

export async function getGamificationData(userId: string): Promise<GamificationData> {
  const supabase = await createClient()

  const [profileResult, achievementsResult] = await Promise.all([
    supabase.from("profiles").select("total_xp, current_level").eq("id", userId).single() as unknown as Promise<{ data: { total_xp: number; current_level: number } | null }>,
    supabase.from("user_achievements").select("achievement_id").eq("user_id", userId),
  ])

  const totalXp = profileResult.data?.total_xp ?? 0
  const currentLevel = profileResult.data?.current_level ?? 1
  const achievements = ((achievementsResult.data ?? []) as { achievement_id: string }[]).map(
    (a) => a.achievement_id
  )

  return {
    totalXp,
    currentLevel,
    levelInfo: getLevelInfo(totalXp),
    achievements,
  }
}
