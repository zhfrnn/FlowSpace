"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Pencil, Mail, CalendarDays, Flame, Timer, CheckCircle2, Sparkles, Clock, TrendingUp, AlertTriangle } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Heatmap } from "@/components/academic/heatmap"
import { AchievementIcon } from "@/features/gamification/components/achievement-icon"
import { ACHIEVEMENTS, getLevelInfo, getLevelLabel } from "@/features/gamification/constants"
import { computeRiskScore, riskLevel } from "@/lib/academic/risk"
import { cn, formatDateFull } from "@/lib/utils"
import { SettingsForm } from "./settings-form"
import type { AcademicSummary } from "@/lib/academic/types"
import type { GamificationData } from "@/features/gamification/queries"

export interface ProfileIdentityProps {
  profile: {
    id: string
    email: string | null
    display_name: string | null
    avatar_url: string | null
    created_at: string
  }
  gamification: GamificationData
  summary: AcademicSummary
  focusSessions: { duration_minutes: number; started_at: string; is_completed: boolean }[]
  tasksCompleted: number
  streak: number
  schedule: {
    id: string
    day_of_week: number
    start_time: string
    end_time: string
    room: string | null
    subject: { name: string; color: string } | null
  }[]
}

function formatHm(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function peakWindow(sessions: { started_at: string; is_completed: boolean }[]): string {
  const counts = new Map<number, number>()
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
  for (const s of sessions) {
    if (!s.is_completed) continue
    const t = new Date(s.started_at).getTime()
    if (t < cutoff) continue
    const hour = new Date(s.started_at).getHours()
    counts.set(hour, (counts.get(hour) || 0) + 1)
  }
  let best = -1
  let bestN = 0
  for (const [h, n] of counts) {
    if (n > bestN) { best = h; bestN = n }
  }
  if (best < 0) return "-"
  const end = (best + 2) % 24
  const pad = (n: number) => `${String(n).padStart(2, "0")}:00`
  return `${pad(best)} - ${pad(end)}`
}

export function ProfileIdentity({
  profile,
  gamification,
  summary,
  focusSessions,
  tasksCompleted,
  streak,
  schedule,
}: ProfileIdentityProps) {
  const [editing, setEditing] = useState(false)

  const unlocked = new Set(gamification.achievements)
  const levelInfo = getLevelInfo(gamification.totalXp)
  const levelLabel = getLevelLabel(gamification.currentLevel)
  const xpPct = Math.min(Math.round((levelInfo.current / Math.max(levelInfo.next, 1)) * 100), 100)
  const name = profile.display_name || "Student"
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()

  const totalFocusMin = focusSessions
    .filter((s) => s.is_completed)
    .reduce((sum, s) => sum + s.duration_minutes, 0)

  const minutesByDay = new Map<string, number>()
  for (const s of summary.sessions) {
    if (!s.is_completed) continue
    const d = new Date(s.started_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    minutesByDay.set(key, (minutesByDay.get(key) || 0) + s.duration_minutes)
  }
  for (const s of focusSessions) {
    if (!s.is_completed) continue
    const d = new Date(s.started_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    minutesByDay.set(key, (minutesByDay.get(key) || 0) + s.duration_minutes)
  }

  const sessionCount = [...minutesByDay.values()].filter((m) => m > 0).length

  const courseRows = summary.subjects.map((sub) => {
    const subs = summary.assignments.filter((a) => a.subject_id === sub.id)
    const done = subs.filter((a) => a.status === "done").length
    const pct = subs.length > 0 ? Math.round((done / subs.length) * 100) : 0
    const studyMin = summary.sessions
      .filter((s) => s.subject_id === sub.id && s.is_completed)
      .reduce((sum, s) => sum + s.duration_minutes, 0)
    return { ...sub, done, total: subs.length, pct, studyMin }
  })

  const todayDow = (() => {
    const d = new Date()
    return (d.getDay() + 6) % 7 // 0=Mon
  })()
  const todayClasses = schedule
    .filter((c) => c.day_of_week === todayDow)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))

  const subjectMinutes = new Map<string, number>()
  for (const s of summary.sessions) {
    if (!s.is_completed || !s.subject) continue
    subjectMinutes.set(s.subject.name, (subjectMinutes.get(s.subject.name) || 0) + s.duration_minutes)
  }
  let topSubject = "-"
  let topMin = 0
  for (const [n, m] of subjectMinutes) {
    if (m > topMin) { topSubject = n; topMin = m }
  }

  const avgDailyFocus = Math.round(totalFocusMin / 30)
  const risk = computeRiskScore(summary.assignments, summary.exams, summary.sessions, new Date())
  const rLevel = riskLevel(risk)

  const kpis = [
    { label: "Academic XP", value: gamification.totalXp.toLocaleString(), icon: Sparkles, sub: `Level ${gamification.currentLevel}` },
    { label: "Current Streak", value: `${streak}`, icon: Flame, sub: streak === 1 ? "day" : "days" },
    { label: "Total Focus", value: formatHm(totalFocusMin), icon: Timer, sub: "all time" },
    { label: "Tasks Completed", value: String(tasksCompleted), icon: CheckCircle2, sub: "all time" },
  ]

  return (
    <div className="flex flex-col gap-4">
      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card spacing="md" className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <Avatar
              src={profile.avatar_url || undefined}
              fallback={initials}
              className="w-16 h-16 text-xl rounded-2xl"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-text truncate">{name}</h2>
                    <span className="text-tiny font-semibold text-primary-light bg-primary-light/10 px-2 py-0.5 rounded-full">
                      Level {gamification.currentLevel} · {levelLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-text-tertiary">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" />
                      {profile.email || "No email"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      Since {formatDateFull(profile.created_at)}
                    </span>
                  </div>
                  {gamification.achievements.length > 0 && (
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {ACHIEVEMENTS.filter((a) => unlocked.has(a.id)).slice(0, 5).map((a) => (
                        <span
                          key={a.id}
                          title={a.desc}
                          className="inline-flex items-center gap-1 text-tiny text-text-secondary bg-border/30 px-2 py-0.5 rounded-full"
                        >
                          <AchievementIcon achievementId={a.id} iconId={a.icon} unlocked className="w-3.5 h-3.5" />
                          {a.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 shrink-0"
                  onClick={() => setEditing((e) => !e)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {editing ? "Close" : "Edit"}
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-border/50">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-text-tertiary">XP progress</span>
              <span className="text-text-secondary font-medium tabular-nums">
                {gamification.totalXp.toLocaleString()} / {(gamification.totalXp - levelInfo.current + levelInfo.next).toLocaleString()}
              </span>
            </div>
            <Progress value={xpPct} className="h-2.5" />
          </div>
        </Card>
      </motion.div>

      {editing && (
        <div className="max-w-lg">
          <SettingsForm profile={profile} />
        </div>
      )}

      {/* KPI x4 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <Card key={k.label} spacing="md" className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className="w-3.5 h-3.5 text-primary-light" />
                <span className="text-tiny text-text-tertiary">{k.label}</span>
              </div>
              <p className="text-xl font-bold text-text tabular-nums">{k.value}</p>
              <p className="text-tiny text-text-tertiary mt-0.5">{k.sub}</p>
            </Card>
          )
        })}
      </div>

      {/* Two column: standing + right rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Card spacing="md" className="p-5">
            <CardHeader className="px-0 pt-0 pb-3">
              <CardTitle>Academic Standing</CardTitle>
              <p className="text-xs text-text-tertiary">
                {courseRows.length} active course{courseRows.length === 1 ? "" : "s"}
              </p>
            </CardHeader>
            <CardContent className="px-0 pb-0 flex flex-col gap-2">
              {courseRows.length === 0 && (
                <p className="text-sm text-text-tertiary py-4">No courses yet. Add subjects in Academic.</p>
              )}
              {courseRows.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-lg bg-border/20 px-3 py-2.5"
                >
                  <span
                    aria-hidden
                    className="w-1 self-stretch rounded-full shrink-0"
                    style={{ backgroundColor: c.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-text truncate font-medium">{c.name}</p>
                      <span className="text-xs text-text-secondary tabular-nums shrink-0">{c.pct}%</span>
                    </div>
                    <p className="text-tiny text-text-tertiary mt-0.5">
                      {c.done}/{c.total} assignments · {formatHm(c.studyMin)} studied
                    </p>
                    <div className="h-1.5 rounded-full bg-border/50 mt-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${c.pct}%`, backgroundColor: c.color }}
                      />
                    </div>
                  </div>
                </div>
              ))}

              {todayClasses.length > 0 && (
                <div className="mt-3 pt-3 border-t border-border/50">
                  <p className="text-tiny text-text-tertiary font-medium uppercase tracking-wider mb-2">
                    Today&apos;s schedule
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {todayClasses.map((cls) => (
                      <div key={cls.id} className="flex items-center gap-2 text-xs">
                        <span className="text-text-tertiary tabular-nums w-16 shrink-0">
                          {cls.start_time.slice(0, 5)}
                        </span>
                        <span className="text-text truncate">
                          {cls.subject?.name || "Class"}
                        </span>
                        {cls.room && (
                          <span className="text-text-tertiary shrink-0">· {cls.room}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Heatmap */}
          <Card spacing="md" className="p-5">
            <CardHeader className="px-0 pt-0 pb-3">
              <CardTitle>Study Activity</CardTitle>
              <p className="text-xs text-text-tertiary">
                {sessionCount} active days · focus &amp; study sessions
              </p>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Heatmap minutesByDay={minutesByDay} />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Level & badges */}
          <Card spacing="md" className="p-5">
            <CardHeader className="px-0 pt-0 pb-3">
              <CardTitle>Level &amp; Badges</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-primary-light/10 flex items-center justify-center text-lg font-bold text-primary-light">
                  {gamification.currentLevel}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">Level {gamification.currentLevel} · {levelLabel}</p>
                  <p className="text-tiny text-text-tertiary">
                    {Math.max(levelInfo.next - levelInfo.current, 0).toLocaleString()} XP to next level
                  </p>
                </div>
              </div>
              <Progress value={xpPct} className="h-2" />

              <div>
                <p className="text-xs font-semibold text-text-secondary mb-2">
                  Achievements ({gamification.achievements.length}/{ACHIEVEMENTS.length})
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {ACHIEVEMENTS.map((a) => {
                    const on = unlocked.has(a.id)
                    return (
                      <div
                        key={a.id}
                        title={`${a.label} - ${a.desc}`}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-lg border px-1.5 py-2 transition-colors",
                          on
                            ? "border-primary-light/25 bg-primary-light/5"
                            : "border-border/50 bg-border/10 opacity-50"
                        )}
                      >
                        <AchievementIcon
                          achievementId={a.id}
                          iconId={a.icon}
                          unlocked={on}
                          className="w-4 h-4"
                        />
                        <span className="text-tiny text-text-secondary text-center leading-tight truncate w-full">
                          {a.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cognitive analytics */}
          <Card spacing="md" className="p-5">
            <CardHeader className="px-0 pt-0 pb-3">
              <CardTitle>Cognitive Analytics</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-text-tertiary mt-0.5" />
                  <div>
                    <p className="text-tiny text-text-tertiary">Peak window</p>
                    <p className="text-sm text-text font-medium tabular-nums">{peakWindow(focusSessions)}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Timer className="w-3.5 h-3.5 text-text-tertiary mt-0.5" />
                  <div>
                    <p className="text-tiny text-text-tertiary">Avg daily focus</p>
                    <p className="text-sm text-text font-medium tabular-nums">{avgDailyFocus}m</p>
                  </div>
                </div>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-text-tertiary mt-0.5" />
                  <div>
                    <p className="text-tiny text-text-tertiary">Top focus subject</p>
                    <p className="text-sm text-text font-medium truncate">{topSubject}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-start justify-between gap-3 pt-2 border-t border-border/50">
                <div className="flex items-center gap-2">
                  <AlertTriangle className={cn(
                    "w-3.5 h-3.5 mt-0.5",
                    rLevel === "high" ? "text-danger" : rLevel === "medium" ? "text-warning" : "text-success"
                  )} />
                  <div>
                    <p className="text-tiny text-text-tertiary">Study risk</p>
                    <p className={cn(
                      "text-sm font-semibold uppercase",
                      rLevel === "high" ? "text-danger" : rLevel === "medium" ? "text-warning" : "text-success"
                    )}>
                      {rLevel}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
