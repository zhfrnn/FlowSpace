"use client"

import { useState, useEffect } from "react"
import { Timer, Clock, Calendar } from "lucide-react"
import { useFocusHistory } from "@/lib/query/hooks"
import type { FocusSession } from "@/lib/focus/queries"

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

export function FocusHistory({ sessions, todayMinutes }: FocusHistoryProps) {
  const { data: liveSessions } = useFocusHistory(sessions)
  const [today, setToday] = useState<Date | null>(null)
  useEffect(() => { setToday(new Date()) }, [])

  const allSessions = liveSessions || sessions

  // Recompute todayMinutes from live data
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const computedTodayMinutes = allSessions
    .filter((s) => s.is_completed && new Date(s.started_at) >= todayStart)
    .reduce((sum, s) => sum + s.duration_minutes, 0)
  const displayTodayMinutes = computedTodayMinutes || todayMinutes

  const completedSessions = allSessions.filter((s) => s.is_completed)
  const avgMinutes = completedSessions.length > 0
    ? Math.round(completedSessions.reduce((sum, s) => sum + s.duration_minutes, 0) / completedSessions.length)
    : 0

  return (
    <div className="page-section-compact">
      {/* Stats */}
      <div className="panel-grid grid-cols-3">
        <div className="rounded-lg bg-card border border-border px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Timer className="w-4 h-4 text-primary-light" />
            <span className="text-xs text-text-secondary">Today</span>
          </div>
          <p className="text-lg font-semibold text-text tabular-nums">{formatDuration(displayTodayMinutes)}</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-warning" />
            <span className="text-xs text-text-secondary">Avg</span>
          </div>
          <p className="text-lg font-semibold text-text tabular-nums">{formatDuration(avgMinutes)}</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-success" />
            <span className="text-xs text-text-secondary">Sessions</span>
          </div>
          <p className="text-lg font-semibold text-text tabular-nums">{completedSessions.length}</p>
        </div>
      </div>

      {/* History list */}
      <h3 className="text-section-title uppercase tracking-wider text-text-secondary font-semibold mb-3">
        Recent Sessions
      </h3>

      <div className="rounded-lg bg-card border border-border">
        {completedSessions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-text-secondary px-5">
            <Timer className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">No sessions yet</p>
            <p className="text-xs mt-1 text-text-secondary/60">Start a focus session.</p>
          </div>
        )}

        <div className="divide-y divide-border/50 overflow-hidden rounded-lg">
          {completedSessions.map((session) => (
          <div key={session.id} className="flex items-center gap-4 px-5 py-4">
            <div className="w-8 h-8 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
              <Timer className="w-4 h-4 text-primary-light" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm text-text">
                {formatDuration(session.duration_minutes)} focus session
              </p>
              <p className="text-xs text-text-secondary/60 mt-0.5">
                {today ? formatDate(session.started_at, today) : ""} at {formatTime(session.started_at)}
              </p>
            </div>

            <span className="text-xs text-text-secondary/40 bg-border/20 px-2 py-1 rounded-md">
              planned {session.duration_minutes}m
            </span>
          </div>
        ))}
        </div>
      </div>
    </div>
  )
}
