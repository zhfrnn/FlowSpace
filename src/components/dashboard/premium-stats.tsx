"use client"

import { useEffect, useState } from "react"
import { ListTodo, Timer, Target, TrendingUp } from "lucide-react"
import { useGamification } from "@/features/gamification/hooks"
import { FOCUS_DAILY_GOAL } from "@/lib/dashboard/constants"

interface PremiumStatsProps {
  activeTasks: number
  urgentTasks: number
  tasksCompletedToday: number
  focusMinutesToday: number
  focusMinutesWeek: number
  focusPrevWeekMinutes: number
  habitStreak: number
  personalBestStreak: number
  userId?: string
}

function formatHm(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  progress,
  accent,
  iconBg,
  iconColor,
}: {
  icon: React.ElementType
  label: string
  value: string
  sub?: React.ReactNode
  progress?: number
  accent: string
  iconBg: string
  iconColor: string
}) {
  return (
    <div className="rounded-xl bg-card border border-border p-4 flex flex-col gap-2 min-h-[104px] hover:border-border-light transition-colors duration-200">
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
          <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
        </div>
        <span className="text-tiny font-medium text-text-secondary truncate">{label}</span>
      </div>
      <p className="text-2xl font-bold text-text tabular-nums leading-none tracking-tight">{value}</p>
      {typeof progress === "number" && (
        <div className="h-1.5 rounded-full bg-border/40 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(progress, 100)}%`, backgroundColor: accent }}
          />
        </div>
      )}
      {sub && <p className="text-tiny text-text-tertiary tabular-nums leading-tight">{sub}</p>}
    </div>
  )
}

export function PremiumStats({
  activeTasks,
  urgentTasks,
  tasksCompletedToday,
  focusMinutesToday,
  focusMinutesWeek,
  focusPrevWeekMinutes,
  habitStreak,
  personalBestStreak,
  userId,
}: PremiumStatsProps) {
  const { data: gamification } = useGamification(userId ?? "")
  // ponytail: client cache may be warm on first render; gate async XP so SSR HTML matches
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const goalPct = Math.round((focusMinutesToday / FOCUS_DAILY_GOAL) * 100)
  const weekDelta =
    focusPrevWeekMinutes > 0
      ? Math.round(((focusMinutesWeek - focusPrevWeekMinutes) / focusPrevWeekMinutes) * 100)
      : null

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KpiCard
        icon={ListTodo}
        label="Pending Tasks"
        value={String(activeTasks)}
        sub={
          <>
            {urgentTasks > 0 && <span className="text-danger font-medium">{urgentTasks} urgent</span>}
            {urgentTasks > 0 && tasksCompletedToday > 0 && " · "}
            {tasksCompletedToday > 0 && <span>↑ {tasksCompletedToday} since morning</span>}
            {urgentTasks === 0 && tasksCompletedToday === 0 && "All clear"}
          </>
        }
        accent="#EF4444"
        iconBg="bg-danger/10"
        iconColor="text-danger"
      />
      <KpiCard
        icon={Timer}
        label="Focus Today"
        value={`${focusMinutesToday} min`}
        sub={`${goalPct}% of goal`}
        progress={goalPct}
        accent="#10B981"
        iconBg="bg-primary-light/10"
        iconColor="text-primary-light"
      />
      <KpiCard
        icon={Target}
        label="Habit Streak"
        value={`${habitStreak} days`}
        sub={
          <>
            {mounted && gamification && (
              <span className="text-primary-light font-medium">+{gamification.totalXp} XP</span>
            )}
            {mounted && gamification && " · "}
            Best: {personalBestStreak} days
          </>
        }
        accent="#F59E0B"
        iconBg="bg-warning/10"
        iconColor="text-warning"
      />
      <KpiCard
        icon={TrendingUp}
        label="Study This Week"
        value={formatHm(focusMinutesWeek)}
        sub={
          weekDelta === null ? (
            "No data last week"
          ) : weekDelta >= 0 ? (
            <span className="text-primary-light font-medium">↑ {weekDelta}% vs last week</span>
          ) : (
            <span className="text-danger font-medium">↓ {Math.abs(weekDelta)}% vs last week</span>
          )
        }
        accent="#3B82F6"
        iconBg="bg-info/10"
        iconColor="text-info"
      />
    </div>
  )
}
