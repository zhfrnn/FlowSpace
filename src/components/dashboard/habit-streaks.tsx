"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Target, Flame, ArrowRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn, formatDateKey } from "@/lib/utils"
import type { DashboardData } from "@/lib/dashboard/queries"

interface HabitStreaksProps {
  habits: DashboardData["habits"]
  habitLogs: DashboardData["habitLogs"]
  habitStreak: number
}

const dayLabels = ["M", "T", "W", "T", "F", "S", "S"]

function getWeekDates(from: Date): string[] {
  const dayOfWeek = from.getDay()
  const monday = new Date(from)
  monday.setDate(from.getDate() - ((dayOfWeek + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return formatDateKey(d)
  })
}

export function HabitStreaks({ habits, habitLogs, habitStreak }: HabitStreaksProps) {
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => { setToday(new Date()) }, [])

  const weekDates = today ? getWeekDates(today) : []
  const todayStr = today ? formatDateKey(today) : ""

  const logsByHabit = new Map<string, Set<string>>()
  habitLogs.forEach((l) => {
    if (!logsByHabit.has(l.habit_id)) logsByHabit.set(l.habit_id, new Set())
    logsByHabit.get(l.habit_id)!.add(l.completed_date)
  })

  const hasData = habits.length > 0

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <h2 className="text-section-title text-text">Daily Habits</h2>
          <span className="inline-flex items-center gap-1 text-tiny font-semibold text-warning bg-warning/10 px-1.5 py-0.5 rounded-full tabular-nums">
            <Flame className="w-3 h-3" />
            {habitStreak}
          </span>
        </div>
        <Link
          href="/habits"
          className="flex items-center gap-1.5 text-xs text-text-tertiary hover:text-text transition-colors font-medium"
        >
          View all
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {!hasData ? (
        <Link
          href="/habits"
          className="flex flex-col flex-1 items-center justify-center py-14 px-5 rounded-xl bg-card border border-border border-dashed hover:border-amber-500/20 hover:bg-amber-500/[0.02] transition-all duration-200 group"
        >
          <div className="w-12 h-12 rounded-xl bg-border/20 flex items-center justify-center mb-3 group-hover:bg-amber-500/10 group-hover:scale-105 transition-all duration-200">
            <Target className="w-6 h-6 text-text-tertiary/40 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-sm font-medium text-text-secondary group-hover:text-text transition-colors">
            Start tracking habits
          </p>
          <p className="text-xs text-text-tertiary mt-1 group-hover:text-text-secondary/70 transition-colors">
            Build streaks and stay consistent
          </p>
        </Link>
      ) : (
        <Card className="shadow-sm flex-1 flex flex-col divide-y divide-border/40">
          {habits.slice(0, 4).map((habit) => {
            const done = logsByHabit.get(habit.id) ?? new Set<string>()
            const count = weekDates.filter((d) => done.has(d)).length
            return (
              <div key={habit.id} className="flex items-center gap-2 px-4 py-2.5">
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: habit.color }}
                />
                <p className="flex-1 text-sm text-text truncate min-w-0">{habit.name}</p>
                <div className="flex items-center gap-1 shrink-0">
                  {weekDates.map((d, i) => (
                    <div
                      key={d}
                      title={`${dayLabels[i]}${d === todayStr ? " (today)" : ""}`}
                      className={cn(
                        "w-2 h-2 rounded-full",
                        !done.has(d) && "bg-border/40"
                      )}
                      style={done.has(d) ? { backgroundColor: habit.color } : undefined}
                    />
                  ))}
                </div>
                <span className="text-tiny text-text-tertiary tabular-nums w-7 text-right shrink-0">
                  {count}/7
                </span>
              </div>
            )
          })}
          {habits.length > 4 && (
            <div className="px-4 py-2">
              <Link href="/habits" className="text-tiny text-text-tertiary hover:text-text transition-colors">
                +{habits.length - 4} more
              </Link>
            </div>
          )}
        </Card>
      )}
    </section>
  )
}
