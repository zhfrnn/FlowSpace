"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { Play, Square, Clock, Trash2, Target, Flame, Timer } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Select } from "@/components/ui/select"
import { queryKeys } from "@/lib/query/keys"
import { useActiveStudySession } from "@/lib/query/hooks"
import { cn, formatDateShort, formatTime } from "@/lib/utils"
import type { AcademicSummary } from "@/lib/academic/types"
import type { Subject } from "@/types/database"

interface SessionSectionProps {
  sessions: AcademicSummary["sessions"]
  subjects: { id: string; name: string; color: string }[]
  goals: { id: string; title: string; target_minutes: number | null }[]
  loading?: boolean
}

const STALE_MS = 24 * 60 * 60 * 1000
const PRESETS = [
  { label: "25m", minutes: 25 },
  { label: "50m", minutes: 50 },
  { label: "90m", minutes: 90 },
]

export function SessionSection({ sessions, subjects, goals, loading }: SessionSectionProps) {
  const qc = useQueryClient()
  const { data: activeRow } = useActiveStudySession()
  const [activeSession, setActiveSession] = useState<{ id: string; start: number } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [selectedSubject, setSelectedSubject] = useState("")
  const [selectedGoal, setSelectedGoal] = useState("")
  const [sessionNotes, setSessionNotes] = useState("")
  const [presetMinutes, setPresetMinutes] = useState(25)
  const bootstrapped = useRef(false)

  useEffect(() => {
    if (bootstrapped.current || !activeRow) return
    const start = new Date(activeRow.started_at).getTime()
    if (Date.now() - start > STALE_MS) return
    bootstrapped.current = true
    setActiveSession({ id: activeRow.id, start })
    if (activeRow.subject_id) setSelectedSubject(activeRow.subject_id)
    if (activeRow.goal_id && goals.some((g) => g.id === activeRow.goal_id)) setSelectedGoal(activeRow.goal_id)
    if (activeRow.notes) setSessionNotes(activeRow.notes)
  }, [activeRow, goals])

  useEffect(() => {
    let cancelled = false
    import("@/lib/academic/actions").then(async ({ cleanupStaleSessions }) => {
      const res = await cleanupStaleSessions()
      if (!cancelled && res.success) qc.invalidateQueries({ queryKey: queryKeys.academic })
    })
    return () => { cancelled = true }
  }, [qc])

  useEffect(() => {
    if (!activeSession) { setElapsed(0); return }
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - activeSession.start) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [activeSession])

  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.academic })

  const subjectMap = useMemo(() => {
    const m = new Map<string, { name: string; color: string }>()
    subjects.forEach((s) => m.set(s.id, s))
    return m
  }, [subjects])

  const timeGoalOptions = useMemo(() => {
    const list = goals.filter((g) => g.target_minutes)
    if (activeRow?.goal_id && !list.some((g) => g.id === activeRow.goal_id)) {
      const resumed = goals.find((g) => g.id === activeRow.goal_id)
      if (resumed) list.push(resumed)
    }
    return list
  }, [goals, activeRow?.goal_id])

  const formatElapsed = (secs: number) => {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    return `${h > 0 ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  }

  const handleStart = async () => {
    const fd = new FormData()
    fd.set("subject_id", selectedSubject || "")
    fd.set("goal_id", selectedGoal || "")
    fd.set("notes", sessionNotes || "")
    const { startStudySession } = await import("@/lib/academic/actions")
    const res = await startStudySession(fd) as { success?: boolean; error?: string; sessionId?: string }
    if (res.success && res.sessionId) {
      setActiveSession({ id: res.sessionId, start: Date.now() })
      invalidate()
    }
  }

  const handleStop = async () => {
    if (!activeSession) return
    const minutes = Math.max(1, Math.round(elapsed / 60))
    const fd = new FormData()
    fd.set("duration_minutes", String(minutes))
    fd.set("notes", sessionNotes || "")
    const { endStudySession } = await import("@/lib/academic/actions")
    const res = await endStudySession(activeSession.id, fd) as { success?: boolean; error?: string }
    if (res.success) {
      setActiveSession(null)
      setElapsed(0)
      setSessionNotes("")
      invalidate()
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return
    const { deleteStudySession } = await import("@/lib/academic/actions")
    const res = await deleteStudySession(id)
    if (res.success) invalidate()
  }

  const weekSessions = useMemo(() => {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return sessions.filter((s) => s.is_completed && new Date(s.started_at) >= weekAgo)
  }, [sessions])

  const weekMinutes = weekSessions.reduce((sum, s) => sum + s.duration_minutes, 0)
  const weekHours = Math.floor(weekMinutes / 60)
  const weekMins = weekMinutes % 60
  const avgMinutes = weekSessions.length > 0 ? Math.round(weekMinutes / weekSessions.length) : 0
  const totalSessions = weekSessions.length

  const circumference = 2 * Math.PI * 58
  const targetSeconds = presetMinutes * 60
  const progress = activeSession ? Math.min(elapsed / targetSeconds, 1) : 0
  const strokeDashoffset = circumference * (1 - progress)

  const timerState = activeSession ? "FOCUSING" : "READY"
  const activeSubject = activeSession?.id ? subjectMap.get(selectedSubject) : null

  if (loading) return <LoadingState />

  return (
    <div className="space-y-4">
      {/* Focus Card */}
      <Card spacing="md">
        <CardBody className="space-y-5">
          {/* Label */}
          <p className="text-[11px] font-semibold text-text-tertiary uppercase tracking-widest text-center">
            {timerState}
          </p>

          {/* Timer Ring */}
          <div className="flex justify-center">
            <div className="relative w-44 h-44 sm:w-48 sm:h-48">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="58" fill="none" stroke="currentColor" strokeWidth="3" className="text-border" />
                <circle
                  cx="60" cy="60" r="58"
                  fill="none" stroke="currentColor" strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={cn(
                    "transition-all duration-1000 ease-linear",
                    activeSession ? "text-primary-light" : "text-primary-light/30"
                  )}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={cn(
                  "text-4xl sm:text-5xl font-bold tracking-tight tabular-nums leading-none",
                  activeSession ? "text-text" : "text-text/70"
                )}>
                  {activeSession ? formatElapsed(elapsed) : formatElapsed(presetMinutes * 60)}
                </span>
                {activeSession && activeSubject && (
                  <span className="text-xs text-text-tertiary mt-2 max-w-[160px] truncate">
                    {activeSubject.name} {sessionNotes ? `· ${sessionNotes}` : ""}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Timer Presets (idle only) */}
          {!activeSession && (
            <div className="flex items-center justify-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.minutes}
                  onClick={() => setPresetMinutes(p.minutes)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
                    presetMinutes === p.minutes
                      ? "bg-primary-light text-background"
                      : "bg-border/30 text-text-tertiary hover:text-text-secondary hover:bg-border/50"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Subject Selector */}
          <div className="space-y-1.5">
            <Select
              value={selectedSubject}
              onChange={setSelectedSubject}
              disabled={!!activeSession}
              options={[{ value: "", label: "General study" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]}
              className="w-full h-10 text-sm rounded-xl bg-card border border-border px-3 text-text-secondary outline-none"
            />
          </div>

          {/* Study Topic Input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-text-tertiary">What are you studying?</label>
            <input
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="e.g. Mathematics - Chapter 4"
              disabled={!!activeSession}
              className="w-full h-10 text-sm rounded-xl bg-border/20 border border-border/50 px-3 text-text outline-none placeholder:text-text-tertiary focus:border-primary-light/40 transition-colors"
            />
          </div>

          {/* Goal Selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-text-tertiary">Goal</label>
            <Select
              value={selectedGoal}
              onChange={setSelectedGoal}
              disabled={!!activeSession}
              options={[{ value: "", label: "No goal selected" }, ...timeGoalOptions.map((g) => ({ value: g.id, label: g.title }))]}
              className="w-full h-10 text-sm rounded-xl bg-card border border-border px-3 text-text-secondary outline-none"
            />
            {timeGoalOptions.length === 0 && (
              <p className="text-[11px] text-text-tertiary">
                No study-time goals yet. Create a goal using &quot;Study time&quot; tracking to link your sessions.
              </p>
            )}
          </div>

          {/* Action Button */}
          {!activeSession ? (
            <Button
              variant="primary"
              onClick={handleStart}
              disabled={!selectedSubject && subjects.length > 0}
              className="w-full h-11 text-sm font-semibold rounded-xl"
            >
              <Play className="w-4 h-4 mr-2" /> Start Session
            </Button>
          ) : (
            <Button
              variant="danger"
              onClick={handleStop}
              className="w-full h-11 text-sm font-semibold rounded-xl"
            >
              <Square className="w-4 h-4 mr-2" /> Finish
            </Button>
          )}
        </CardBody>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card spacing="xl">
          <CardBody className="flex flex-col items-center py-3 sm:py-4 text-center">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-500/10 flex items-center justify-center mb-1.5 sm:mb-2">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />
            </div>
            <p className="text-lg sm:text-2xl font-bold text-text leading-none tabular-nums">
              {weekHours > 0 ? `${weekHours}h` : ""}{weekMins > 0 ? `${weekMins}m` : weekHours > 0 ? "" : "0m"}
            </p>
            <p className="text-[10px] sm:text-[11px] text-text-tertiary mt-1">This week</p>
          </CardBody>
        </Card>

        <Card spacing="xl">
          <CardBody className="flex flex-col items-center py-3 sm:py-4 text-center">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-green-500/10 flex items-center justify-center mb-1.5 sm:mb-2">
              <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-400" />
            </div>
            <p className="text-lg sm:text-2xl font-bold text-text leading-none tabular-nums">{avgMinutes}m</p>
            <p className="text-[10px] sm:text-[11px] text-text-tertiary mt-1">Daily avg</p>
          </CardBody>
        </Card>

        <Card spacing="xl">
          <CardBody className="flex flex-col items-center py-3 sm:py-4 text-center">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-orange-500/10 flex items-center justify-center mb-1.5 sm:mb-2">
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-400" />
            </div>
            <p className="text-lg sm:text-2xl font-bold text-text leading-none tabular-nums">{totalSessions}</p>
            <p className="text-[10px] sm:text-[11px] text-text-tertiary mt-1">Sessions</p>
          </CardBody>
        </Card>
      </div>

      {/* History */}
      {sessions.length === 0 ? <EmptySessions /> : (
        <div className="space-y-1">
          {sessions.slice(0, 20).map((session) => {
            const subject = session.subject_id ? subjectMap.get(session.subject_id) : null
            const date = new Date(session.started_at)
            return (
              <div key={session.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-border/10 transition-colors group">
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                  session.is_completed ? "bg-green-500/10 text-green-400" : "bg-amber-500/10 text-amber-400")}>
                  <Clock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text">
                    {session.is_completed ? `${session.duration_minutes}m study session` : "Incomplete session"}
                    {subject && <span className="text-text-tertiary"> · {subject.name}</span>}
                  </p>
                  {session.notes && <p className="text-xs text-text-tertiary truncate">{session.notes}</p>}
                </div>
                <span className="text-xs text-text-tertiary hidden sm:block">{formatDateShort(date.toISOString())} {formatTime(date.toISOString())}</span>
                <span className="text-xs text-text-tertiary sm:hidden">{formatTime(date.toISOString())}</span>
                <button onClick={() => handleDelete(session.id)}
                  className="p-1 rounded-sm opacity-0 group-hover:opacity-100 max-md:opacity-100 hover:bg-danger/10 text-text-tertiary hover:text-danger transition-all cursor-pointer"><Trash2 className="w-3 h-3" /></button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function EmptySessions() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
        <Timer className="w-7 h-7 text-primary-light" />
      </div>
      <h3 className="text-base font-semibold text-text mb-1">Start your first study session</h3>
      <p className="text-sm text-text-tertiary max-w-[280px]">Your study activity will appear here as you build your learning history.</p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-4">
      <Card spacing="md">
        <CardBody className="space-y-4 text-center">
          <Skeleton className="h-3 w-24 mx-auto" />
          <Skeleton className="h-44 w-44 rounded-full mx-auto" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </CardBody>
      </Card>
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((i) => (
          <Card key={i} spacing="xl">
            <CardBody className="space-y-2 py-4">
              <Skeleton className="h-9 w-9 rounded-xl mx-auto" />
              <Skeleton className="h-6 w-12 mx-auto" />
              <Skeleton className="h-3 w-16 mx-auto" />
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  )
}
