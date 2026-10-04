"use client"

import { useState, useEffect } from "react"
import { Timer } from "lucide-react"
import { useFocusHistory } from "@/lib/query/hooks"
import { XP_REWARDS } from "@/features/gamification/constants"
import type { FocusSession } from "@/lib/focus/queries"
import { cn } from "@/lib/utils"

function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }
  return `${minutes}m`
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

function formatDate(dateStr: string, today: Date): string {
  const date = new Date(dateStr)
  if (date.toDateString() === today.toDateString()) return "Today"
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday"
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
}

interface FocusHistoryProps {
  sessions: FocusSession[]
  todayMinutes: number
}

export function FocusHistory({ sessions }: FocusHistoryProps) {
  const { data: liveSessions } = useFocusHistory(sessions)
  const [today, setToday] = useState<Date | null>(null)
  const [tab, setTab] = useState<"today" | "week">("today")
  useEffect(() => { setToday(new Date()) }, [])

  const allSessions = liveSessions || sessions
  const completedSessions = allSessions.filter((s) => s.is_completed)

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todaySessions = completedSessions.filter((s) => new Date(s.started_at) >= todayStart)

  const visible = tab === "today" ? todaySessions : completedSessions

  return (
    <div className="page-section-compact">
      {/* Header + tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h3 className="hidden sm:block text-section-title uppercase tracking-wider text-text-secondary font-semibold">
          Session History &amp; Productivity Log
        </h3>
        <div className="flex items-center rounded-lg border border-border bg-card/60 p-0.5">
          <button
            onClick={() => setTab("today")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
              tab === "today"
                ? "bg-primary-light/15 text-primary-light"
                : "text-text-secondary hover:text-text"
            )}
          >
            Today&apos;s Logs ({todaySessions.length})
          </button>
          <button
            onClick={() => setTab("week")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
              tab === "week"
                ? "bg-primary-light/15 text-primary-light"
                : "text-text-secondary hover:text-text"
            )}
          >
            Weekly History ({completedSessions.length})
          </button>
        </div>
      </div>

      {/* History list */}
      <div className="rounded-lg bg-card border border-border">
        {visible.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-text-secondary px-5">
            <Timer className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">{tab === "today" ? "No sessions today yet" : "No sessions this week yet"}</p>
            <p className="text-xs mt-1 text-text-secondary/60">Start a focus session.</p>
          </div>
        )}

        <div className="divide-y divide-border/50 overflow-hidden rounded-lg">
          {visible.map((session) => (
            <div key={session.id} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5">
              <div className="w-8 h-8 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-primary-light" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm text-text truncate">
                  {formatDuration(session.duration_minutes)} focus session
                </p>
                <p className="text-xs text-text-secondary/60 mt-0.5 tabular-nums">
                  {formatTime(session.started_at)}
                  {tab === "week" && today && <> · {formatDate(session.started_at, today)}</>}
                </p>
              </div>

              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-md bg-border/30 text-text-secondary">
                {session.mode === "pomodoro" ? "Pomodoro" : "Classic"}
              </span>
              <span className="shrink-0 text-xs font-semibold text-success tabular-nums hidden sm:block">
                +{XP_REWARDS.FOCUS_SESSION} XP
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
