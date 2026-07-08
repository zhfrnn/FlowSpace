"use client"

import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { getLevelInfo } from "./constants"

export const gamificationKeys = {
  all: ["gamification"] as const,
}

export function useGamification(userId: string) {
  return useQuery({
    queryKey: gamificationKeys.all,
    initialData: null,
    queryFn: async () => {
      const supabase = createClient()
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
    },
    staleTime: 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })
}
