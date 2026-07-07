"use client"

import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface LevelBadgeProps {
  level: number
  currentXp: number
  nextLevelXp: number
  size?: "sm" | "md" | "lg"
}

export function LevelBadge({ level, currentXp, nextLevelXp, size = "md" }: LevelBadgeProps) {
  const pct = nextLevelXp > 0 ? Math.min((currentXp / nextLevelXp) * 100, 100) : 100

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-lg bg-card border border-border",
        size === "sm" && "px-2 py-1",
        size === "md" && "px-3 py-1.5",
        size === "lg" && "px-4 py-2"
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full bg-primary-light/10 text-primary-light font-bold",
          size === "sm" && "h-5 w-5 text-xs",
          size === "md" && "h-7 w-7 text-sm",
          size === "lg" && "h-9 w-9 text-base"
        )}
      >
        {level}
      </span>
      <div className="flex flex-col">
        <span className={cn("font-medium text-text", size === "sm" && "text-xs", size === "md" && "text-sm", size === "lg" && "text-base")}>
          Level {level}
        </span>
        <Progress value={pct} className={cn(size === "sm" && "h-1", size === "md" && "h-1.5", size === "lg" && "h-2")} />
      </div>
    </div>
  )
}
