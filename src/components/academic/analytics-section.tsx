"use client"

import { useMemo, useState, useEffect } from "react"
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { cn, parseDateOnly, formatDateWeekday, formatDateShort } from "@/lib/utils"
import { computeRiskScore, riskLevel, assignmentPressure, examPressure, momentumGap } from "@/lib/academic/risk"
import { Heatmap } from "@/components/academic/heatmap"
import { AskAiButton } from "@/components/ai/ask-ai-button"
import { Target, BookOpen, BarChart3, Clock, AlertCircle, CalendarClock } from "lucide-react"
import type { Subject, Assignment, Exam, StudyGoal, StudySession, DailyReview } from "@/types/database"

interface AnalyticsSectionProps {
  subjects: Subject[]
  assignments: Assignment[]
  exams: Exam[]
  goals: StudyGoal[]
  sessions: StudySession[]
  reviews: DailyReview[]
  loading?: boolean
}

const DAY_NAMES = ["M", "T", "W", "T", "F", "S", "S"]

export function AnalyticsSection({ subjects, assignments, exams, goals, sessions, reviews, loading }: AnalyticsSectionProps) {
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

  // Study Activity: last 7 days
  const weekActivity = useMemo(() => {
    if (!now) return []
    const result: { day: string; minutes: number; label: string }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      result.push({
        day: DAY_NAMES[d.getDay() === 0 ? 6 : d.getDay() - 1],
        minutes: minutesByDay.get(key) || 0,
        label: formatDateWeekday(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`),
      })
    }
    return result
  }, [minutesByDay, now])

  const urgentDeadlines = useMemo(() => {
    if (!now) return []
    const DAY = 86_400_000
    const items: { key: string; type: "assignment" | "exam"; title: string; date: string; days: number }[] = []
    for (const a of assignments) {
      if (a.status === "done" || !a.due_date) continue
      const days = Math.ceil((parseDateOnly(a.due_date).getTime() - now.getTime()) / DAY)
      if (days <= 7) items.push({ key: a.id, type: "assignment", title: a.title, date: a.due_date, days })
    }
    for (const e of exams) {
      const days = Math.ceil((parseDateOnly(e.exam_date).getTime() - now.getTime()) / DAY)
      if (days >= 0 && days <= 14) items.push({ key: e.id, type: "exam", title: e.title, date: e.exam_date, days })
    }
    return items.sort((a, b) => a.days - b.days).slice(0, 6)
  }, [now, assignments, exams])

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
  const riskToneBg = riskTone === "high" ? "bg-red-400/10" : riskTone === "medium" ? "bg-amber-400/10" : "bg-green-400/10"
  const riskLabel = riskTone === "high" ? "HIGH RISK" : riskTone === "medium" ? "MEDIUM RISK" : "LOW RISK"

  const nowMs = now.getTime()
  const ap = Math.round(assignmentPressure(assignments, nowMs) * 100)
  const ep = Math.round(examPressure(exams, nowMs) * 100)
  const mg = Math.round(momentumGap(sessions, nowMs) * 100)

  const factorLevel = (v: number) => v > 60 ? "high" : v > 30 ? "medium" : "low"

  const aiPrompt = [
    `My study risk score is ${riskScore}/100 (${riskLabel.toLowerCase()}).`,
    `Assignment pressure ${ap}%, exam pressure ${ep}%, study consistency gap ${mg}%.`,
    urgentDeadlines.length > 0
      ? `Urgent deadlines: ${urgentDeadlines.map((d) => `${d.type} "${d.title}" in ${d.days} day${d.days === 1 ? "" : "s"}`).join("; ")}.`
      : "",
    "Give me a prioritized study plan for this week.",
  ].filter(Boolean).join(" ")

  const maxWeekMinutes = Math.max(...weekActivity.map((d) => d.minutes), 1)

  const hasData = subjects.length > 0 || totalAssignments > 0 || exams.length > 0 || sessions.length > 0 || goals.length > 0

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
          <BarChart3 className="w-7 h-7 text-primary-light" />
        </div>
        <h3 className="text-base font-semibold text-text mb-1">Your analytics will appear here</h3>
        <p className="text-sm text-text-tertiary max-w-[280px]">Complete your first study session to start tracking your progress.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <Card spacing="xl">
          <CardBody className="py-3 sm:py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Target className="w-3.5 h-3.5 text-green-400" />
              </div>
              <p className="text-[11px] sm:text-xs text-text-tertiary">Assignments Done</p>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-text leading-none tabular-nums">
              {completedAssignments}<span className="text-sm font-normal text-text-tertiary">/{totalAssignments}</span>
            </p>
            <div className="mt-2">
              <Progress value={assignmentRate} />
            </div>
            {overdueAssignments > 0 && (
              <p className="text-[11px] text-danger mt-1">{overdueAssignments} overdue</p>
            )}
          </CardBody>
        </Card>

        <Card spacing="xl">
          <CardBody className="py-3 sm:py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <BookOpen className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <p className="text-[11px] sm:text-xs text-text-tertiary">Upcoming Exams</p>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-text leading-none tabular-nums">{upcomingExams}</p>
            <p className="text-[11px] text-text-tertiary mt-2">{exams.length} total planned</p>
          </CardBody>
        </Card>

        <Card spacing="xl">
          <CardBody className="py-3 sm:py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-[11px] sm:text-xs text-text-tertiary">Goal Progress</p>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-text leading-none tabular-nums">{avgProgress}%</p>
            <p className="text-[11px] text-text-tertiary mt-2">{goals.length} active goal{goals.length !== 1 ? "s" : ""}</p>
          </CardBody>
        </Card>

        <Card spacing="xl">
          <CardBody className="py-3 sm:py-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <p className="text-[11px] sm:text-xs text-text-tertiary">Study Time</p>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-text leading-none tabular-nums">
              {Math.round(totalStudyMinutes / 60)}h <span className="text-sm font-normal text-text-tertiary">{totalStudyMinutes % 60}m</span>
            </p>
            {thisWeekMinutes > 0 && (
              <p className="text-[11px] text-text-tertiary mt-2">{thisWeekMinutes}m this week</p>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Study Activity Chart */}
      {weekActivity.some((d) => d.minutes > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Study Activity</CardTitle>
          </CardHeader>
          <CardBody>
            <p className="text-xs text-text-tertiary mb-4">Last 7 days</p>
            <div className="flex items-end gap-2 h-28 sm:h-36">
              {weekActivity.map((d, i) => {
                const height = maxWeekMinutes > 0 ? (d.minutes / maxWeekMinutes) * 100 : 0
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                    {d.minutes > 0 && (
                      <span className="text-[10px] text-text-tertiary tabular-nums">
                        {d.minutes >= 60 ? `${Math.round(d.minutes / 60)}h` : `${d.minutes}m`}
                      </span>
                    )}
                    <div className="w-full relative" style={{ height: "100%" }}>
                      <div
                        className={cn(
                          "absolute bottom-0 w-full rounded-t-md transition-all duration-500",
                          d.minutes > 0 ? "bg-primary-light" : "bg-border/30"
                        )}
                        style={{ height: d.minutes > 0 ? `${Math.max(height, 4)}%` : "4%" }}
                      />
                    </div>
                    <span className="text-[10px] text-text-tertiary font-medium">{d.day}</span>
                  </div>
                )
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Risk + Heatmap side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {/* Study Risk */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Study Risk</CardTitle>
            <AskAiButton prompt={aiPrompt} className="h-7 px-2.5 text-xs shrink-0" />
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3">
              <div className={cn("px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide", riskToneBg, riskToneClass)}>
                {riskLabel}
              </div>
              <span className={cn("text-3xl sm:text-4xl font-bold tabular-nums", riskToneClass)}>{riskScore}</span>
            </div>

            {/* Risk Factors */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-medium text-text-tertiary uppercase tracking-wide">Risk factors</p>
              {[
                { label: "Assignments", value: ap },
                { label: "Upcoming exams", value: ep },
                { label: "Study consistency", value: mg },
              ].map((f) => (
                <div key={f.label} className="flex items-center justify-between">
                  <span className="text-sm text-text-secondary">{f.label}</span>
                  <span className={cn(
                    "text-xs font-medium capitalize",
                    factorLevel(f.value) === "high" ? "text-red-400" :
                    factorLevel(f.value) === "medium" ? "text-amber-400" : "text-green-400"
                  )}>
                    {factorLevel(f.value)}
                  </span>
                </div>
              ))}
            </div>

            {/* Risk Slider */}
            <div className="space-y-1">
              <div className="relative h-2 bg-border/30 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "absolute left-0 top-0 h-full rounded-full transition-all duration-500",
                    riskTone === "high" ? "bg-red-400" : riskTone === "medium" ? "bg-amber-400" : "bg-green-400"
                  )}
                  style={{ width: `${riskScore}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-text-tertiary">
                <span>LOW</span>
                <span>HIGH</span>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Study Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle>Study Heatmap</CardTitle>
          </CardHeader>
          <CardBody className="overflow-x-auto">
            <Heatmap minutesByDay={minutesByDay} />
          </CardBody>
        </Card>
      </div>

      {/* Urgent Deadlines */}
      {urgentDeadlines.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Urgent Deadlines</CardTitle>
          </CardHeader>
          <CardBody className="space-y-1">
            {urgentDeadlines.map((d) => (
              <div key={d.key} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-border/10 transition-colors">
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                  d.days < 0 ? "bg-danger/10 text-danger" : d.days <= 3 ? "bg-warning/10 text-warning" : "bg-border/30 text-text-tertiary"
                )}>
                  {d.type === "exam" ? <CalendarClock className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text truncate">{d.title}</p>
                  <p className="text-xs text-text-tertiary">{formatDateShort(d.date)}</p>
                </div>
                <span className={cn(
                  "text-xs font-medium shrink-0",
                  d.days < 0 ? "text-danger" : d.days <= 3 ? "text-warning" : "text-text-tertiary"
                )}>
                  {d.days < 0 ? `${Math.abs(d.days)}d overdue` : d.days === 0 ? "Today" : `${d.days}d left`}
                </span>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      {/* Exam Performance */}
      {exams.some((e) => e.score !== null && e.score !== undefined) && (
        <Card>
          <CardHeader>
            <CardTitle>Exam Performance</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            {exams
              .filter((e) => e.score !== null && e.score !== undefined)
              .sort((a, b) => new Date(b.exam_date).getTime() - new Date(a.exam_date).getTime())
              .slice(0, 5)
              .map((exam) => {
                const score = exam.score || 0
                const target = exam.target_score || 100
                const pct = Math.min(Math.round((score / target) * 100), 100)
                const hitTarget = score >= target
                return (
                  <div key={exam.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm gap-2">
                      <span className="font-medium text-text truncate mr-2">{exam.title}</span>
                      <span className={cn("font-semibold shrink-0", hitTarget ? "text-green-400" : "text-amber-400")}>
                        {score}/{target}
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                )
              })}
          </CardBody>
        </Card>
      )}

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
                  <div className="flex items-center justify-between text-sm gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="font-medium text-text truncate">{s.name}</span>
                    </div>
                    <span className="text-[11px] sm:text-xs text-text-tertiary shrink-0">
                      {s.doneAssignments}/{s.totalAssignments} · {s.exams} exams · {Math.round(s.studyMinutes / 60)}h
                    </span>
                  </div>
                  {s.totalAssignments > 0 && <Progress value={doneRate} />}
                </div>
              )
            })}
          </CardBody>
        </Card>
      )}

      {/* Mood Trend */}
      {reviews.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mood Trend</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-text-tertiary mb-1">Average mood (last {reviews.length} days)</p>
                <p className="text-xl sm:text-2xl font-bold text-text">
                  {(reviews.reduce((sum, r) => sum + (r.mood_score || 0), 0) / reviews.length).toFixed(1)}/5
                </p>
              </div>
              <div className="flex gap-1 items-end h-10 sm:h-12 shrink-0">
                {reviews.slice(0, 14).reverse().map((r, i) => {
                  const score = r.mood_score || 0
                  const height = (score / 5) * 100
                  const color = score >= 4 ? "bg-green-400" : score >= 3 ? "bg-amber-400" : "bg-red-400"
                  return (
                    <div
                      key={r.review_date + i}
                      className={cn("w-2.5 sm:w-3 rounded-t-sm", color)}
                      style={{ height: `${height}%`, opacity: 0.5 + (i / 14) * 0.5 }}
                      title={`${r.review_date}: ${score}/5`}
                    />
                  )
                })}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-border/20 p-2">
                <p className="text-base sm:text-lg font-bold text-text">{reviews.filter((r) => (r.mood_score || 0) >= 4).length}</p>
                <p className="text-[11px] sm:text-xs text-text-tertiary">Good days</p>
              </div>
              <div className="rounded-lg bg-border/20 p-2">
                <p className="text-base sm:text-lg font-bold text-text">{reviews.filter((r) => r.mood_score === 3).length}</p>
                <p className="text-[11px] sm:text-xs text-text-tertiary">Okay days</p>
              </div>
              <div className="rounded-lg bg-border/20 p-2">
                <p className="text-base sm:text-lg font-bold text-text">{reviews.filter((r) => (r.mood_score || 0) <= 2).length}</p>
                <p className="text-[11px] sm:text-xs text-text-tertiary">Tough days</p>
              </div>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} spacing="xl">
            <CardBody className="space-y-2 py-3 sm:py-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 sm:h-6 w-16" />
              <Skeleton className="h-2 w-full" />
            </CardBody>
          </Card>
        ))}
      </div>
      <Card>
        <CardBody>
          <Skeleton className="h-3 w-20 mb-4" />
          <Skeleton className="h-32 w-full" />
        </CardBody>
      </Card>
    </div>
  )
}
