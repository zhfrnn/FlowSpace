"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { Play, Square, Clock, Trash2, BookOpen } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Select } from "@/components/ui/select"
import { queryKeys } from "@/lib/query/keys"
import { useActiveStudySession } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"
import type { AcademicSummary } from "@/lib/academic/types"
import type { Subject } from "@/types/database"

interface SessionSectionProps {
  sessions: AcademicSummary["sessions"]
  subjects: { id: string; name: string; color: string }[]
  goals: { id: string; title: string; target_minutes: number | null }[]
  loading?: boolean
}

const STALE_MS = 24 * 60 * 60 * 1000

export function SessionSection({ sessions, subjects, goals, loading }: SessionSectionProps) {
  const qc = useQueryClient()
  const { data: activeRow } = useActiveStudySession()
  const [activeSession, setActiveSession] = useState<{ id: string; start: number } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [selectedSubject, setSelectedSubject] = useState("")
  const [selectedGoal, setSelectedGoal] = useState("")
  const [sessionNotes, setSessionNotes] = useState("")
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

  // ponytail: only time-based goals accept session minutes; keep the resumed goal visible even if its mode changed
  const timeGoalOptions = useMemo(() => {
    const list = goals.filter((g) => g.target_minutes)
    if (activeRow?.goal_id && !list.some((g) => g.id === activeRow.goal_id)) {
      const resumed = goals.find((g) => g.id === activeRow.goal_id)
      if (resumed) list.push(resumed)
    }
    return list
  }, [goals, activeRow?.goal_id])

  const formatTime = (secs: number) => {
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

  const [todayStart, setTodayStart] = useState<Date | null>(null)
  useEffect(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    setTodayStart(d)
  }, [])

  const todaySessions = useMemo(() => {
    if (!todayStart) return []
    return sessions.filter((s) => new Date(s.started_at) >= todayStart)
  }, [sessions, todayStart])

  const totalToday = todaySessions.reduce((sum, s) => sum + (s.is_completed ? s.duration_minutes : 0), 0)

  if (loading) return <LoadingState />

  return (
    <div className="space-y-4">
      {/* Timer Widget */}
      <Card spacing="md">
        <CardBody className="space-y-4">
          <div className="text-center space-y-2">
            <p className="text-5xl font-bold text-text tabular-nums tracking-tight font-mono">
              {activeSession ? formatTime(elapsed) : "00:00"}
            </p>
            <p className="text-xs text-text-tertiary">{activeSession ? "Session in progress" : "Ready to focus"}</p>
          </div>

          <p className="text-[11px] font-medium text-text-tertiary text-center">Subject</p>
          <div className="flex items-center justify-center gap-3">
            <Select value={selectedSubject} onChange={setSelectedSubject} disabled={!!activeSession}
              options={[{ value: "", label: "General study" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]}
              className="h-9 text-xs rounded-lg bg-card border border-border px-3 text-text-secondary outline-none" />
            {!activeSession ? (
              <Button variant="primary" onClick={handleStart} disabled={!selectedSubject && subjects.length > 0}>
                <Play className="w-4 h-4 mr-1" /> Start
              </Button>
            ) : (
              <Button variant="danger" onClick={handleStop}>
                <Square className="w-4 h-4 mr-1" /> Stop
              </Button>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-text-tertiary">Goal (optional), untuk study-time goals</p>
            <Select value={selectedGoal} onChange={setSelectedGoal} disabled={!!activeSession}
              options={[{ value: "", label: "No goal (counts toward unlinked goals)" }, ...timeGoalOptions.map((g) => ({ value: g.id, label: g.title }))]}
              className="w-full h-9 text-xs rounded-lg bg-card border border-border px-3 text-text-secondary outline-none" />
            {timeGoalOptions.length === 0 && (
              <p className="text-[11px] text-text-tertiary">Belum ada study-time goals. Buat satu dengan tracking "Study time" untuk mengaitkan sesi.</p>
            )}
          </div>

          <input value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)}
            placeholder="What are you studying?" disabled={!!activeSession}
            className="w-full h-9 text-xs rounded-lg bg-border/20 border border-border/50 px-3 text-text-secondary outline-none placeholder:text-text-tertiary" />
        </CardBody>
      </Card>

      {/* Today's Summary */}
      <div className="flex items-center justify-between text-sm">
        <p className="text-text-secondary">Today's sessions</p>
        <p className="font-semibold text-text">{totalToday}m total</p>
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
                    {session.goal && <span className="text-text-tertiary"> · {session.goal.title}</span>}
                  </p>
                  {session.notes && <p className="text-xs text-text-tertiary truncate">{session.notes}</p>}
                </div>
                <span className="text-xs text-text-tertiary">{date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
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
        <BookOpen className="w-7 h-7 text-primary-light" />
      </div>
      <h3 className="text-base font-semibold text-text mb-1">No study sessions yet</h3>
      <p className="text-sm text-text-tertiary max-w-[280px]">Start a focused study session to track your learning time.</p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-4">
      <Card spacing="md">
        <CardBody className="space-y-4 text-center">
          <Skeleton className="h-12 w-32 mx-auto" />
          <Skeleton className="h-9 w-48 mx-auto" />
        </CardBody>
      </Card>
      {[1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <Skeleton className="h-4 flex-1" />
        </div>
      ))}
    </div>
  )
}
