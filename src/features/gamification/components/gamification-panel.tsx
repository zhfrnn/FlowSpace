"use client"

import { ACHIEVEMENTS } from "../constants"
import { getLevelInfo } from "../constants"
import { AchievementCard } from "./achievement-card"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

interface GamificationPanelProps {
  totalXp: number
  currentLevel: number
  achievements: string[]
}

export function GamificationPanel({ totalXp, currentLevel, achievements }: GamificationPanelProps) {
  const info = getLevelInfo(totalXp)
  const unlocked = new Set(achievements)

  return (
    <Card spacing="md" className="flex-1">
      <CardHeader>
        <CardTitle>Level {currentLevel}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-text-secondary">XP</span>
            <span className="text-text font-medium">{totalXp.toLocaleString()}</span>
          </div>
          <div className="h-2 rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full bg-primary-light transition-all duration-500"
              style={{ width: `${Math.min((info.current / info.next) * 100, 100)}%` }}
            />
          </div>
          {info.next > 0 && (
            <p className="text-xs text-text-tertiary mt-1">
              {info.current.toLocaleString()} / {info.next.toLocaleString()} XP to Level {currentLevel + 1}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <h4 className="text-xs font-medium text-text-secondary">Achievements</h4>
          {ACHIEVEMENTS.slice(0, 4).map((a) => (
            <AchievementCard key={a.id} achievement={a} unlocked={unlocked.has(a.id)} />
          ))}
          {ACHIEVEMENTS.length > 4 && (
            <p className="text-tiny text-text-tertiary pt-0.5">
              +{ACHIEVEMENTS.length - 4} more achievements
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
