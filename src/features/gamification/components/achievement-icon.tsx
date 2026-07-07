import { Star, Flame, Award, Trophy, Zap, Check, Sparkles, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const iconMap: Record<string, LucideIcon> = {
  star: Star,
  flame: Flame,
  award: Award,
  trophy: Trophy,
  zap: Zap,
  check: Check,
  sparkles: Sparkles,
}

const colorMap: Record<string, string> = {
  first: "text-yellow-400",
  "streak-3": "text-orange-400",
  week: "text-orange-500",
  "perfect-week": "text-purple-400",
  "streak-30": "text-yellow-500",
  "active-30": "text-blue-400",
  "all-today": "text-green-400",
  "level-5": "text-cyan-400",
}

interface AchievementIconProps {
  achievementId: string
  iconId: string
  unlocked?: boolean
  className?: string
}

export function AchievementIcon({ achievementId, iconId, unlocked = true, className }: AchievementIconProps) {
  const Icon = iconMap[iconId] || Star
  return (
    <Icon
      className={cn(
        "h-5 w-5",
        unlocked ? colorMap[achievementId] ?? "text-primary-light" : "text-text-tertiary",
        className
      )}
    />
  )
}
