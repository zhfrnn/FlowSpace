"use client"

import { useMemo, useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Sparkles, TrendingUp, Clock, Target } from "lucide-react"
import { cn } from "@/lib/utils"

interface InsightsSectionProps {
  completedTasks: Array<{ id: string; due_date: string | null; created_at?: string }>
  focusSessions: Array<{ id: string; duration_minutes: number; started_at: string }>
  upcomingDeadlines: number
  habitStreak: number
}

export function InsightsSection({
  completedTasks,
  focusSessions,
  upcomingDeadlines,
  habitStreak,
}: InsightsSectionProps) {
  const [today, setToday] = useState("")

  useEffect(() => { setToday(new Date().toISOString().split("T")[0]) }, [])

  const insights = useMemo(() => {
    if (!today) return []
    const items: Array<{ icon: React.ElementType; label: string; value: string; color: string }> = []
    const completedToday = completedTasks.filter(
      (t) => t.created_at && t.created_at.split("T")[0] === today
    ).length
    if (completedToday > 0) {
      items.push({
        icon: Sparkles,
        label: "tasks completed today",
        value: String(completedToday),
        color: "var(--color-primary-light)",
      })
    }

    const focusToday = focusSessions.filter(
      (s) => s.started_at.split("T")[0] === today
    )
    const focusMin = focusToday.reduce((s, f) => s + f.duration_minutes, 0)
    if (focusMin > 0) {
      items.push({
        icon: Clock,
        label: "focus time today",
        value: `${focusMin}m`,
        color: "var(--color-info)",
      })
    }

    if (upcomingDeadlines > 0) {
      items.push({
        icon: TrendingUp,
        label: "upcoming deadlines this week",
        value: String(upcomingDeadlines),
        color: "var(--color-danger)",
      })
    }

    if (habitStreak > 0) {
      items.push({
        icon: Target,
        label: "day habit streak",
        value: `${habitStreak}d`,
        color: "var(--color-warning)",
      })
    }

    return items.length > 0
      ? items
      : [{ icon: Sparkles, label: "start your day — add a task or focus session", value: "", color: "var(--color-text-tertiary)" }]
  }, [completedTasks, focusSessions, upcomingDeadlines, habitStreak, today])

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-text">Today&apos;s Insights</h2>
      </div>
      <Card className="shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {insights.map((insight, i) => (
            <div key={i} className={cn(
              "flex items-center gap-2 p-2 rounded-lg",
              insight.value ? "bg-white/[0.02]" : "bg-white/[0.01]"
            )}>
              {insight.value ? (
                <>
                  <span className="text-lg font-bold tabular-nums leading-none" style={{ color: insight.color }}>
                    {insight.value}
                  </span>
                  <span className="text-[10px] text-text-tertiary">{insight.label}</span>
                </>
              ) : (
                <span className="text-[10px] text-text-tertiary">{insight.label}</span>
              )}
            </div>
          ))}
        </div>
      </Card>
    </section>
  )
}
