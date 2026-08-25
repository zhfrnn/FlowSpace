import { ListTodo, Timer, Target, AlertCircle } from "lucide-react"
import { StatsCard } from "@/components/ui/stats-card"

interface PremiumStatsProps {
  activeTasks: number
  focusMinutesToday: number
  focusMinutesWeek: number
  habitStreak: number
  upcomingDeadlines: number
}

const cardConfig = {
  tasks: { icon: ListTodo, label: "Active Tasks", accentColor: "var(--color-primary-light)", gradient: "linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)", iconBg: "bg-primary-light/10", iconColor: "text-primary-light" },
  focusWeek: { icon: Timer, label: "Focus This Week", accentColor: "var(--color-info)", gradient: "linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)", iconBg: "bg-info/10", iconColor: "text-info" },
  habits: { icon: Target, label: "Habit Streak", accentColor: "var(--color-warning)", gradient: "linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)", iconBg: "bg-warning/10", iconColor: "text-warning" },
  upcoming: { icon: AlertCircle, label: "Upcoming", accentColor: "var(--color-danger)", gradient: "linear-gradient(135deg, var(--color-danger) 0%, #B91C1C 50%, transparent 100%)", iconBg: "bg-danger/10", iconColor: "text-danger" },
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function PremiumStats({ activeTasks, focusMinutesToday, focusMinutesWeek, habitStreak, upcomingDeadlines }: PremiumStatsProps) {
  const values = [activeTasks, focusMinutesWeek, habitStreak, upcomingDeadlines]
  const keys = ["tasks", "focusWeek", "habits", "upcoming"] as const

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
      {keys.map((key, i) => {
        const cfg = cardConfig[key]
        return (
          <StatsCard
            key={key}
            icon={cfg.icon}
            title={cfg.label}
            value={key === "focusWeek" ? formatMinutes(values[i]) : String(values[i])}
            accentColor={cfg.accentColor}
            iconBg={cfg.iconBg}
            iconColor={cfg.iconColor}
            gradient={cfg.gradient}
          />
        )
      })}
    </div>
  )
}
