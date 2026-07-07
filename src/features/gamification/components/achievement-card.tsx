"use client"

import { cn } from "@/lib/utils"
import { AchievementIcon } from "./achievement-icon"
import type { Achievement } from "../constants"

interface AchievementCardProps {
  achievement: Achievement
  unlocked: boolean
}

export function AchievementCard({ achievement, unlocked }: AchievementCardProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors",
        unlocked
          ? "border-primary-light/20 bg-primary-light/5"
          : "border-border bg-card opacity-50"
      )}
    >
      <AchievementIcon achievementId={achievement.id} iconId={achievement.icon} unlocked={unlocked} />
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-medium", unlocked ? "text-text" : "text-text-secondary")}>
          {achievement.label}
        </p>
        <p className="text-xs text-text-tertiary truncate">{achievement.desc}</p>
      </div>
      {unlocked && <span className="text-xs text-primary-light shrink-0">✓</span>}
    </div>
  )
}
