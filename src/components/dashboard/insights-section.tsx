"use client"

import { useMemo, useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Sparkles, TrendingUp, Clock, Target, BookOpen, GraduationCap } from "lucide-react"
import { cn } from "@/lib/utils"

interface InsightsSectionProps {
  completedTasks: Array<{ id: string; due_date: string | null; created_at?: string }>
  focusSessions: Array<{ id: string; duration_minutes: number; started_at: string }>
  upcomingDeadlines: number
  habitStreak: number
  activeAssignments: number
  upcomingExams: number
}

export function InsightsSection({
  completedTasks,
  focusSessions,
  upcomingDeadlines,
  habitStreak,
  activeAssignments,
  upcomingExams,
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

    if (activeAssignments > 0) {
      items.push({
        icon: BookOpen,
        label: "assignments due soon",
        value: String(activeAssignments),
        color: "var(--color-success)",
      })
    }

    if (upcomingExams > 0) {
      items.push({
        icon: GraduationCap,
        label: "exams ahead",
        value: String(upcomingExams),
        color: "var(--color-warning)",
      })
    }

    return items
  }, [completedTasks, focusSessions, upcomingDeadlines, habitStreak, activeAssignments, upcomingExams, today])

  const empty = insights.length === 0 || (!insights[0]?.value && insights.length === 1)

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Today&apos;s Insights</h2>
      </div>
      <Card className="shadow-sm flex-1">
        {empty ? (
          <div className="flex flex-col items-center justify-center py-2 text-center">
            <Sparkles className="w-8 h-8 text-text-tertiary/30 mb-1" />
            <p className="text-xs text-text-secondary font-medium">No activity today</p>
            <p className="text-tiny text-text-tertiary mt-0.5">Complete tasks or start a focus session to see insights.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1">
            {insights.map((insight, i) => (
              <div key={i} className={cn(
                "flex items-center gap-1 p-1 rounded-lg bg-white/[0.02]"
              )}>
                <span className="text-lg font-bold tabular-nums leading-none" style={{ color: insight.color }}>
                  {insight.value}
                </span>
                <span className="text-tiny text-text-tertiary">{insight.label}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  )
}
