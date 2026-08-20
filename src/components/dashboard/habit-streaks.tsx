"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Target, Flame, ArrowRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { DashboardData } from "@/lib/dashboard/queries"

interface HabitStreaksProps {
  habits: DashboardData["habits"]
  habitLogs: DashboardData["habitLogs"]
  habitStreak: number
}

function getLastNDays(n: number, from: Date) {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(from)
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().split("T")[0])
  }
  return days
}

export function HabitStreaks({ habits, habitLogs, habitStreak }: HabitStreaksProps) {
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => { setToday(new Date()) }, [])

  const last30Days = today ? getLastNDays(30, today) : []

  const completedDates = new Set(habitLogs.map((l) => l.completed_date))
  const completedCount = last30Days.filter((d) => completedDates.has(d)).length
  const completionRate = last30Days.length > 0 ? Math.round((completedCount / last30Days.length) * 100) : 0
  const hasData = habits.length > 0

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Habits</h2>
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
        <Card className="shadow-sm flex-1 flex flex-col">
          {/* Streak + Stats row */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <Flame className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-lg font-bold text-text tabular-nums">{habitStreak}</p>
                <p className="text-tiny text-text-tertiary">day streak</p>
              </div>
            </div>
            <div className="w-px h-8 bg-border/50" />
            <div>
              <p className="text-lg font-bold text-text tabular-nums">{completionRate}%</p>
              <p className="text-tiny text-text-tertiary">completion</p>
            </div>
            <div className="w-px h-8 bg-border/50" />
            <div>
              <p className="text-lg font-bold text-text tabular-nums">{completedCount}/30</p>
              <p className="text-tiny text-text-tertiary">last 30d</p>
            </div>
          </div>

          {/* Mini heatmap */}
          <div className="flex-1 mb-2">
            <p className="text-tiny text-text-tertiary font-medium mb-2">Last 30 days</p>
            <div className="flex flex-wrap gap-[3px]">
              {last30Days.map((date) => {
                const isCompleted = completedDates.has(date)
                const isToday = today !== null && date === today.toISOString().split("T")[0]
                return (
                  <div
                    key={date}
                    className={cn(
                      "w-[10px] h-[10px] rounded-sm transition-colors",
                      isCompleted
                        ? "bg-primary-light/60"
                        : isToday
                        ? "bg-border/60"
                        : "bg-border/25"
                    )}
                    title={date}
                  />
                )
              })}
            </div>
          </div>

          {/* Active habits */}
          {habits.length > 0 && (
            <div className="pt-1 mt-auto border-t border-border/50 flex flex-col gap-1">
              {habits.slice(0, 4).map((habit) => (
                <div key={habit.id} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: habit.color }} />
                  <p className="flex-1 text-xs text-text-secondary truncate">{habit.name}</p>
                  <span className="text-tiny text-text-tertiary">{habit.frequency || "daily"}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </section>
  )
}
