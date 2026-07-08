"use client"

import { ACHIEVEMENTS } from "../constants"
import { getLevelInfo } from "../constants"
import { AchievementCard } from "./achievement-card"
import { Card, CardHeader, CardContent } from "@/components/ui/card"

interface GamificationPanelProps {
  totalXp: number
  currentLevel: number
  achievements: string[]
}

const LEVEL_LABELS = ["", "Novice", "Apprentice", "Scholar", "Expert", "Master", "Sage", "Legend", "Mythic", "Transcendent"]

export function GamificationPanel({ totalXp, currentLevel, achievements }: GamificationPanelProps) {
  const info = getLevelInfo(totalXp)
  const unlocked = new Set(achievements)
  const levelLabel = LEVEL_LABELS[Math.min(currentLevel, LEVEL_LABELS.length - 1)] || "Champion"

  return (
    <Card spacing="md" className="flex-1">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-light/10 flex items-center justify-center text-lg font-bold text-primary-light">
            {currentLevel}
          </div>
          <div>
            <p className="text-[11px] text-text-tertiary font-medium">Level {currentLevel} — {levelLabel}</p>
            <p className="text-xs text-text-secondary mt-0.5">{totalXp.toLocaleString()} total XP</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-text-tertiary">Level progress</span>
            <span className="text-text-secondary font-medium tabular-nums">{info.current.toLocaleString()} / {info.next.toLocaleString()} XP</span>
          </div>
          <div className="h-3 rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary-light transition-all duration-500"
              style={{ width: `${Math.min((info.current / info.next) * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-xs font-semibold text-text-secondary">Achievements</h4>
          {ACHIEVEMENTS.slice(0, 4).map((a) => (
            <AchievementCard key={a.id} achievement={a} unlocked={unlocked.has(a.id)} />
          ))}
          {ACHIEVEMENTS.length > 4 && (
            <span className="inline-flex items-center gap-1 text-tiny text-text-tertiary bg-border/30 px-2 py-0.5 rounded-full">
              +{ACHIEVEMENTS.length - 4} more
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
