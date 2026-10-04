"use client"

import { useState, useEffect } from "react"
import { Timer, CheckCircle2, Gauge, Flame } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AskAiButton } from "@/components/ai/ask-ai-button"
import { StatsCard } from "@/components/ui/stats-card"
import { FocusTimer } from "@/components/focus/focus-timer"
import { FocusPanel } from "@/components/focus/focus-panel"
import { FocusHistory } from "@/components/focus/focus-history"
import { FocusInsights } from "@/components/focus/focus-insights"
import { XP_REWARDS } from "@/features/gamification/constants"
import type { FocusSession } from "@/lib/focus/queries"
import type { TaskRow } from "@/lib/tasks/queries"
import { cn } from "@/lib/utils"

const TARGET_MINUTES = 150

interface FocusWorkspaceProps {
  todayMinutes: number
  sessions: FocusSession[]
  tasks: TaskRow[]
  projects: { id: string; name: string }[]
  activeSession: {
    id: string
    started_at: string
    duration_minutes: number
    mode?: "classic" | "pomodoro"
  } | null
}

export function FocusWorkspace({ todayMinutes, sessions, tasks, projects, activeSession }: FocusWorkspaceProps) {
  const [zen, setZen] = useState(false)
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null)
  const [dnd, setDnd] = useState(false)

  useEffect(() => {
    setLinkedTaskId(localStorage.getItem("fs_linked_task"))
    setDnd(localStorage.getItem("fs_focus_dnd") === "1")
  }, [])

  const handleLink = (id: string | null) => {
    setLinkedTaskId(id)
    if (id) localStorage.setItem("fs_linked_task", id)
    else localStorage.removeItem("fs_linked_task")
  }

  const handleToggleDnd = () => {
    const next = !dnd
    setDnd(next)
    localStorage.setItem("fs_focus_dnd", next ? "1" : "0")
  }

  const linkedTask = tasks.find((t) => t.id === linkedTaskId) ?? null
  const linkedProject = linkedTask?.project_id
    ? projects.find((p) => p.id === linkedTask.project_id)
    : null
  const linkedLabel = linkedTask
    ? linkedProject
      ? `${linkedTask.title} · ${linkedProject.name}`
      : linkedTask.title
    : null

  // ── Derived stats (7 hari data, tanpa query baru) ──
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const yesterdayStart = new Date(todayStart)
  yesterdayStart.setDate(yesterdayStart.getDate() - 1)

  const completed = sessions.filter((s) => s.is_completed)
  const inRange = (s: FocusSession, from: Date, to: Date) => {
    const t = new Date(s.started_at)
    return t >= from && t < to
  }

  const todayStarted = sessions.filter((s) => inRange(s, todayStart, new Date()))
  const todayDone = todayStarted.filter((s) => s.is_completed)
  const displayTodayMinutes = todayDone.reduce((sum, s) => sum + s.duration_minutes, 0) || todayMinutes

  const velocity = todayStarted.length > 0 ? Math.round((todayDone.length / todayStarted.length) * 100) : 0
  const yStarted = sessions.filter((s) => inRange(s, yesterdayStart, todayStart))
  const yDone = yStarted.filter((s) => s.is_completed)
  const yVelocity = yStarted.length > 0 ? Math.round((yDone.length / yStarted.length) * 100) : null
  const velocityDelta = yVelocity !== null ? velocity - yVelocity : null

  // Streak: hari beruntun berturut-turut dengan minimal 1 session completed
  const dayKeys = new Set(completed.map((s) => new Date(s.started_at).toDateString()))
  const cursor = new Date(todayStart)
  if (!dayKeys.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  const streakDays: string[] = []
  while (dayKeys.has(cursor.toDateString())) {
    streakDays.push(cursor.toDateString())
    cursor.setDate(cursor.getDate() - 1)
  }
  const streakSessions = completed.filter((s) => streakDays.includes(new Date(s.started_at).toDateString())).length

  return (
    <section className="page-section">
      <PageHeader
        title="Deep Work Engine & Pomodoro Focus"
        subtitle={
          displayTodayMinutes > 0
            ? `${displayTodayMinutes} minutes focused today · Target ${TARGET_MINUTES} min`
            : "Deep work sessions, pomodoro cycles, and break rhythm in one place"
        }
        action={
          <AskAiButton prompt="Plan my focus sessions for today. How should I structure deep work and breaks?" />
        }
      />

      {/* Timer + Focusing On panel */}
      <div className={cn("grid gap-4 sm:gap-5", !zen && "lg:grid-cols-[1.3fr_1fr] items-start")}>
        <FocusTimer
          activeSession={activeSession}
          zen={zen}
          onToggleZen={() => setZen((z) => !z)}
          linkedLabel={linkedLabel}
        />
        {!zen && (
          <FocusPanel
            tasks={tasks}
            projects={projects}
            linkedTaskId={linkedTask?.id ?? null}
            onLink={handleLink}
            dnd={dnd}
            onToggleDnd={handleToggleDnd}
          />
        )}
      </div>

      {!zen && (
        <>
          {/* ── KPI Cards ── */}
          <section>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatsCard
                icon={Timer}
                title="Today's Focus"
                value={`${displayTodayMinutes} min`}
                meta={`${Math.min(100, Math.round((displayTodayMinutes / TARGET_MINUTES) * 100))}% of target`}
                accentColor="var(--color-primary-light)"
                iconBg="bg-primary-light/10"
                gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
              />
              <StatsCard
                icon={CheckCircle2}
                title="Completed Sessions"
                value={todayDone.length}
                meta={`+${todayDone.length * XP_REWARDS.FOCUS_SESSION} XP today`}
                accentColor="var(--color-success)"
                iconBg="bg-success/10"
                iconColor="text-success"
                gradient="linear-gradient(135deg, var(--color-success) 0%, #15803D 50%, transparent 100%)"
              />
              <StatsCard
                icon={Gauge}
                title="Flow Velocity"
                value={`${velocity}%`}
                meta={
                  velocityDelta !== null
                    ? `${velocityDelta >= 0 ? "+" : ""}${velocityDelta}% vs yesterday`
                    : "No baseline yet"
                }
                accentColor="var(--color-info)"
                iconBg="bg-info/10"
                iconColor="text-info"
                gradient="linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)"
              />
              <StatsCard
                icon={Flame}
                title="Focus Streak"
                value={`${streakDays.length} days`}
                meta={`${streakSessions} sessions`}
                accentColor="var(--color-warning)"
                iconBg="bg-warning/10"
                iconColor="text-warning"
                gradient="linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)"
              />
            </div>
          </section>

          {/* History + AI insights */}
          <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1.3fr_1fr] items-start">
            <FocusHistory sessions={sessions} todayMinutes={todayMinutes} />
            <FocusInsights />
          </div>
        </>
      )}
    </section>
  )
}
