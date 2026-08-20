"use client"

import { useMemo, useState, useEffect } from "react"
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { cn, parseDateOnly } from "@/lib/utils"
import { computeRiskScore, riskLevel } from "@/lib/academic/risk"
import { Heatmap } from "@/components/academic/heatmap"
import type { Subject, Assignment, Exam, StudyGoal, StudySession } from "@/types/database"

interface AnalyticsSectionProps {
  subjects: Subject[]
  assignments: Assignment[]
  exams: Exam[]
  goals: StudyGoal[]
  sessions: StudySession[]
  loading?: boolean
}

export function AnalyticsSection({ subjects, assignments, exams, goals, sessions, loading }: AnalyticsSectionProps) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => { setNow(new Date()) }, [])

  const totalAssignments = assignments.length
  const completedAssignments = assignments.filter((a) => a.status === "done").length
  const assignmentRate = totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0
  const avgProgress = goals.length > 0
    ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
    : 0

  const totalStudyMinutes = sessions
    .filter((s) => s.is_completed)
    .reduce((sum, s) => sum + s.duration_minutes, 0)

  const subjectBreakdown = useMemo(() => {
    return subjects
      .map((s) => {
        const subAssignments = assignments.filter((a) => a.subject_id === s.id)
        const subDone = subAssignments.filter((a) => a.status === "done").length
        const subExams = exams.filter((e) => e.subject_id === s.id)
        const subSessions = sessions.filter((ss) => ss.subject_id === s.id)
        const subMinutes = subSessions.reduce((sum, ss) => sum + (ss.is_completed ? ss.duration_minutes : 0), 0)
        return {
          id: s.id,
          name: s.name,
          color: s.color,
          totalAssignments: subAssignments.length,
          doneAssignments: subDone,
          exams: subExams.length,
          studyMinutes: subMinutes,
        }
      })
      .filter((s) => s.totalAssignments > 0 || s.exams > 0 || s.studyMinutes > 0)
  }, [subjects, assignments, exams, sessions])

  const minutesByDay = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of sessions) {
      if (!s.is_completed) continue
      const d = new Date(s.started_at)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      map.set(key, (map.get(key) || 0) + s.duration_minutes)
    }
    return map
  }, [sessions])

  if (loading || !now) return <LoadingState />

  const thisWeekStart = new Date(now)
  thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay())
  const thisWeekMinutes = sessions
    .filter((s) => s.is_completed && new Date(s.started_at) >= thisWeekStart)
    .reduce((sum, s) => sum + s.duration_minutes, 0)

  const overdueAssignments = assignments.filter((a) => a.status !== "done" && a.due_date && parseDateOnly(a.due_date) < now).length
  const upcomingExams = exams.filter((e) => parseDateOnly(e.exam_date) >= now).length

  const riskScore = computeRiskScore(assignments, exams, sessions, now)
  const riskTone = riskLevel(riskScore)
  const riskToneClass = riskTone === "high" ? "text-red-400" : riskTone === "medium" ? "text-amber-400" : "text-green-400"

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card spacing="sm">
          <CardBody>
            <p className="text-xs text-text-tertiary mb-1">Assignments Done</p>
            <p className="text-xl font-bold text-text">{completedAssignments}<span className="text-sm font-normal text-text-tertiary">/{totalAssignments}</span></p>
            <div className="mt-2">
              <Progress value={assignmentRate} />
            </div>
            <p className="text-xs text-text-tertiary mt-1">{overdueAssignments} overdue</p>
          </CardBody>
        </Card>
        <Card spacing="sm">
          <CardBody>
            <p className="text-xs text-text-tertiary mb-1">Upcoming Exams</p>
            <p className="text-xl font-bold text-text">{upcomingExams}</p>
            <p className="text-xs text-text-tertiary mt-2">{exams.length} total planned</p>
          </CardBody>
        </Card>
        <Card spacing="sm">
          <CardBody>
            <p className="text-xs text-text-tertiary mb-1">Goal Progress</p>
            <p className="text-xl font-bold text-text">{avgProgress}%</p>
            <p className="text-xs text-text-tertiary mt-2">{goals.length} active goal{goals.length !== 1 ? "s" : ""}</p>
          </CardBody>
        </Card>
        <Card spacing="sm">
          <CardBody>
            <p className="text-xs text-text-tertiary mb-1">Study Time</p>
            <p className="text-xl font-bold text-text">{Math.round(totalStudyMinutes / 60)}h <span className="text-sm font-normal text-text-tertiary">{totalStudyMinutes % 60}m</span></p>
            <p className="text-xs text-text-tertiary mt-2">{thisWeekMinutes}m this week</p>
          </CardBody>
        </Card>
      </div>

      {/* Risk Score */}
      <Card>
        <CardHeader>
          <CardTitle>Study Risk</CardTitle>
        </CardHeader>
        <CardBody className="flex items-center gap-4">
          <p className={cn("text-4xl font-bold tabular-nums", riskToneClass)}>{riskScore}</p>
          <div className="flex-1">
            <p className="text-sm font-medium text-text capitalize">{riskTone} risk</p>
            <Progress value={riskScore} className="mt-2" />
            <p className="text-xs text-text-tertiary mt-1">Pressure from assignments, exams &amp; study momentum</p>
          </div>
        </CardBody>
      </Card>

      {/* Study Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>Study Heatmap</CardTitle>
        </CardHeader>
        <CardBody>
          <Heatmap minutesByDay={minutesByDay} />
        </CardBody>
      </Card>

      {/* Subject Breakdown */}
      {subjectBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Subject Breakdown</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {subjectBreakdown.map((s) => {
              const doneRate = s.totalAssignments > 0 ? Math.round((s.doneAssignments / s.totalAssignments) * 100) : 0
              return (
                <div key={s.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="font-medium text-text">{s.name}</span>
                    </div>
                    <span className="text-xs text-text-tertiary">
                      {s.doneAssignments}/{s.totalAssignments} assignments · {s.exams} exams · {Math.round(s.studyMinutes / 60)}h study
                    </span>
                  </div>
                  {s.totalAssignments > 0 && <Progress value={doneRate} />}
                </div>
              )
            })}
          </CardBody>
        </Card>
      )}

      {/* Weekly Study Chart (Mini) */}
      {thisWeekMinutes > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>This Week</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-bold text-text">{thisWeekMinutes}</p>
              <p className="text-sm text-text-tertiary">minutes studied this week</p>
            </div>
            {totalStudyMinutes > 0 && (
              <div className="mt-2">
                <Progress value={Math.round((thisWeekMinutes / Math.max(totalStudyMinutes, 1)) * 100)} />
                <p className="text-xs text-text-tertiary mt-1">{Math.round((thisWeekMinutes / Math.max(totalStudyMinutes, 1)) * 100)}% of total study time</p>
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} spacing="sm">
          <CardBody className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-2 w-full" />
          </CardBody>
        </Card>
      ))}
    </div>
  )
}
