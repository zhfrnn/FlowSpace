"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import {
  Plus,
  Flame,
  Target,
  Trash2,
  Edit3,
  CheckCircle2,
  Trophy,
  TrendingUp,
  Zap,
  Award,
  Star,
  Gift,
  Sparkles,
  BarChart3,
  Activity,
  Medal,
  Calendar,
} from "lucide-react"
import { motion } from "framer-motion"
import * as Tooltip from "@radix-ui/react-tooltip"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { StatsCard } from "@/components/ui/stats-card"
import { HabitDialog } from "@/components/habits/habit-dialog"
import { useHabits, useToggleHabit, useDeleteHabit } from "@/lib/query/hooks"
import { cn, formatDateKey } from "@/lib/utils"
import { ProgressRing } from "@/components/habits/progress-ring"
import type { HabitWithStreak } from "@/lib/habits/queries"
import { getLevelInfo, LEVEL_THRESHOLDS, ACHIEVEMENTS } from "@/features/gamification/constants"

// ─── Constants ────────────────────────────────────────────────────────

const dayLabels = ["M", "T", "W", "T", "F", "S", "S"]

function getWeekDates(from: Date): { date: Date; str: string }[] {
  const dayOfWeek = from.getDay()
  const monday = new Date(from)
  monday.setDate(from.getDate() - ((dayOfWeek + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return { date: d, str: formatDateKey(d) }
  })
}

function getLastNDays(n: number, from: Date): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(from)
    d.setDate(d.getDate() - i)
    days.push(formatDateKey(d))
  }
  return days
}

// ─── HabitList Component ─────────────────────────────────────────────

export function HabitList({ habits }: { habits: HabitWithStreak[] }) {
  const { data } = useHabits(habits)
  const localHabits = data ?? habits
  const toggleMutation = useToggleHabit()
  const deleteMutation = useDeleteHabit()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<HabitWithStreak | null>(null)
  const [animatingId, setAnimatingId] = useState<string | null>(null)
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => { setToday(new Date()) }, [])

  const weekDates = today ? getWeekDates(today) : []
  const todayStr = today ? formatDateKey(today) : ""
  const last30Days = useMemo(() => today ? getLastNDays(30, today) : [], [today])

  // ── Computed Data ───────────────────────────────────────────────────

  const totalHabits = localHabits.length
  const completedToday = localHabits.filter((h) => h.completedToday).length
  const completionRate = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0
  const totalStreak = localHabits.reduce((max, h) => Math.max(max, h.streak), 0)

  const dailyCounts = useMemo(() =>
    last30Days.map((_, i) => localHabits.filter((h) => h.last30Days[i]).length),
    [localHabits, last30Days]
  )
  const maxDaily = Math.max(...dailyCounts, 1)

  const activeDays = dailyCounts.filter((c) => c > 0).length

  const totalCompletions30 = dailyCounts.reduce((a, b) => a + b, 0)
  const totalXp = totalCompletions30 * 10 + totalStreak * 5
  const levelInfo = getLevelInfo(totalXp)

  const habitPerformance = useMemo(() =>
    localHabits.map((h) => {
      const comp30 = h.last30Days.filter(Boolean).length
      const compPct = Math.round((comp30 / 30) * 100)
      const sevenDayDone = h.weeklyLogs.filter(Boolean).length
      let status: "on-track" | "at-risk" | "off-track" | "new" = "on-track"
      if (h.completedToday) status = "on-track"
      else if (compPct >= 80) status = "on-track"
      else if (compPct >= 50) status = "at-risk"
      else if (comp30 > 0) status = "off-track"
      else status = "new"
      return { habit: h, comp30, compPct, sevenDayDone, status, xp: comp30 * 10 + h.streak * 5 }
    }),
    [localHabits]
  )

  const aggCompRate = totalHabits > 0 ? Math.round((totalCompletions30 / (totalHabits * 30)) * 100) : 0

  const weeklyTrend = useMemo(() => {
    if (totalHabits === 0) return { value: 0, change: 0, isUp: true }
    const thisSlice = dailyCounts.slice(-7)
    const lastSlice = dailyCounts.slice(-14, -7)
    const thisSum = thisSlice.reduce((a, b) => a + b, 0)
    const lastSum = lastSlice.reduce((a, b) => a + b, 0)
    const thisRate = lastSum > 0 ? Math.round(((thisSum - lastSum) / lastSum) * 100) : 0
    return { value: thisSum, change: thisRate, isUp: thisRate >= 0 }
  }, [dailyCounts, totalHabits])

  const bestHabitData = localHabits.reduce<{ habit: HabitWithStreak; count: number } | null>((best, h) => {
    const count = h.weeklyLogs.filter(Boolean).length
    return !best || count > best.count ? { habit: h, count } : best
  }, null)
  const bestHabit = bestHabitData?.habit ?? null
  const bestHabitCount = bestHabitData?.count ?? 0

  const longestStreakHabit = localHabits.reduce<(HabitWithStreak | null)>((best, h) => h.streak > (best?.streak ?? 0) ? h : best, null)
  const longestStreakValue = longestStreakHabit?.streak ?? 0

  const weeklyCompletion = useMemo(() =>
    weekDates.map((wd, i) => {
      const done = localHabits.filter((h) => h.weeklyLogs[i]).length
      return { day: dayLabels[i], done, total: totalHabits, date: wd.str }
    }),
    [localHabits, weekDates, totalHabits]
  )

  const achievements = useMemo(() => {
    return ACHIEVEMENTS.map((a) => {
      let earned = false
      switch (a.id) {
        case "first": earned = totalCompletions30 > 0; break
        case "streak-3": earned = localHabits.some((h) => h.streak >= 3); break
        case "week": earned = localHabits.some((h) => h.streak >= 7); break
        case "perfect-week": earned = totalHabits > 0 && dailyCounts.slice(-7).every((c) => c === totalHabits); break
        case "streak-30": earned = localHabits.some((h) => h.streak >= 30); break
        case "active-30": earned = activeDays === 30 && totalHabits > 0; break
        case "all-today": earned = completedToday === totalHabits && totalHabits > 0; break
        case "level-5": earned = levelInfo.level >= 5; break
      }
      return { ...a, earned }
    })
  }, [totalCompletions30, localHabits, dailyCounts, totalHabits, activeDays, completedToday, levelInfo.level])

  const earnedCount = achievements.filter((a) => a.earned).length

  const chartData = useMemo(() => {
    const weeks: { label: string; value: number }[] = []
    for (let w = 0; w < 4; w++) {
      const start = w * 7
      const sum = dailyCounts.slice(start, start + 7).reduce((a, b) => a + b, 0)
      const avg = totalHabits > 0 ? Math.round((sum / (totalHabits * 7)) * 100) : 0
      weeks.push({ label: `W${w + 1}`, value: avg })
    }
    const remaining = dailyCounts.slice(28).reduce((a, b) => a + b, 0)
    const remAvg = totalHabits > 0 ? Math.round((remaining / (totalHabits * Math.max(1, dailyCounts.length - 28))) * 100) : 0
    if (dailyCounts.length > 28) weeks.push({ label: "W5", value: remAvg })
    return weeks
  }, [dailyCounts, totalHabits])

  // ── Handlers ────────────────────────────────────────────────────────

  const handleToggle = useCallback((habitId: string, date: string, currentlyLogged: boolean) => {
    toggleMutation.mutate({ habitId, date, currentlyLogged })
  }, [toggleMutation])

  const handleMarkToday = useCallback((habit: HabitWithStreak) => {
    handleToggle(habit.id, todayStr, habit.completedToday)
    setAnimatingId(habit.id)
    setTimeout(() => setAnimatingId(null), 500)
  }, [handleToggle, todayStr])

  const handleDelete = useCallback((id: string) => {
    if (!window.confirm("Are you sure you want to delete this habit?")) return
    deleteMutation.mutate(id)
  }, [deleteMutation])

  // ── SVG Chart ───────────────────────────────────────────────────────

  function CompletionChart() {
    if (chartData.length < 2) return null
    const values = chartData.map((d) => d.value)
    const maxVal = Math.max(...values, 10)

    const container = { w: 400, h: 80 }
    const pad = { x: 28, y: 8 }
    const chartW = container.w - pad.x * 2
    const chartH = container.h - pad.y * 2
    const stepX = chartW / (values.length - 1)

    const point = (v: number, i: number) =>
      `${pad.x + i * stepX},${pad.y + chartH * (1 - v / maxVal)}`
    const poly = values.map((v, i) => point(v, i)).join(" ")
    const area = `${poly} ${pad.x + (values.length - 1) * stepX},${pad.y + chartH} ${pad.x},${pad.y + chartH}`

    return (
      <svg viewBox={`0 0 ${container.w} ${container.h}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary-light)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--color-primary-light)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#chartFill)" />
        <polyline points={poly} fill="none" stroke="var(--color-primary-light)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {values.map((v, i) => (
          <circle key={i} cx={pad.x + i * stepX} cy={pad.y + chartH * (1 - v / maxVal)} r="3" fill="var(--color-primary-light)" stroke="var(--color-background)" strokeWidth="2" />
        ))}
        {chartData.map((d, i) => (
          <text key={i} x={pad.x + i * stepX} y={container.h - 3} textAnchor="middle" fill="var(--color-text-tertiary)" fontSize="9" fontFamily="Inter, ui-sans-serif, sans-serif">{d.label}</text>
        ))}
      </svg>
    )
  }

  // ── Heatmap ─────────────────────────────────────────────────────────

  function HeatmapGrid() {
    if (!today) return null
    const dayOfWeek = today.getDay()
    const monday = new Date(today)
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7))

    const grid: { date: string; count: number; dayIdx: number }[][] = []
    let row: typeof grid[0] = []
    for (let i = 0; i < 30; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - (29 - i))
      const dayIdx = d.getDay()
      const adjIdx = dayIdx === 0 ? 6 : dayIdx - 1
      const dateStr = formatDateKey(d)
      const count = dailyCounts[i]
      if (i === 0 && adjIdx !== 0) {
        for (let j = 0; j < adjIdx; j++) {
          row.push({ date: "", count: -1, dayIdx: j })
        }
      }
      row.push({ date: dateStr, count, dayIdx: adjIdx })
      if (adjIdx === 6 || i === 29) {
        for (let j = row.length; j < 7; j++) {
          row.push({ date: "", count: -1, dayIdx: j })
        }
        grid.push(row)
        row = []
      }
    }

    const getColor = (count: number) => {
      if (count < 0) return "transparent"
      if (count === 0) return "rgba(255,255,255,0.05)"
      const intensity = Math.min(count / maxDaily, 1)
      if (intensity <= 0.25) return "rgba(99,102,241,0.25)"
      if (intensity <= 0.5) return "rgba(99,102,241,0.45)"
      if (intensity <= 0.75) return "rgba(99,102,241,0.65)"
      return "rgba(99,102,241,0.85)"
    }

    return (
      <div className="flex gap-[3px]">
        <div className="flex flex-col gap-[3px] justify-end">
          {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
            <span key={i} className="text-[8px] text-text-tertiary leading-none h-[12px] flex items-center">{l}</span>
          ))}
        </div>
        <Tooltip.Provider delayDuration={200}>
          {grid.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[3px]">
              {col.map((cell, ri) => (
                <Tooltip.Root key={`${ci}-${ri}`}>
                  <Tooltip.Trigger asChild>
                    <div
                      className="w-[12px] h-[12px] rounded-sm cursor-pointer transition-transform hover:scale-110"
                      style={{ backgroundColor: getColor(cell.count) }}
                    />
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      side="top"
                      sideOffset={4}
                      className="z-[100] px-2 py-1 rounded-lg bg-tooltip border border-border text-tiny text-text shadow-elevated select-none animate-fade-in origin-bottom"
                    >
                      {cell.date
                        ? `${cell.date}: ${cell.count} completion${cell.count !== 1 ? "s" : ""}`
                        : "No data"}
                      <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              ))}
            </div>
          ))}
        </Tooltip.Provider>
      </div>
    )
  }

  // ── Icon helpers ────────────────────────────────────────────────────

  function AchievementIcon({ id }: { id: string }) {
    const cls = "w-4 h-4"
    switch (id) {
      case "star": return <Star className={cls} />
      case "flame": return <Flame className={cls} />
      case "award": return <Award className={cls} />
      case "trophy": return <Trophy className={cls} />
      case "zap": return <Zap className={cls} />
      case "check": return <CheckCircle2 className={cls} />
      case "sparkles": return <Sparkles className={cls} />
      default: return <Gift className={cls} />
    }
  }

  // ── Today Habit Card ────────────────────────────────────────────────

  function TodayHabitCard({ p }: { p: typeof habitPerformance[number] }) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "relative flex items-center gap-4 rounded-xl p-4 transition-all duration-200 group cursor-default",
          p.habit.completedToday
            ? "glass border border-primary-light/15"
            : "glass border border-border/20 hover:border-border/40 hover:shadow-sm"
        )}
      >
        <div
          className={cn(
            "w-1 h-10 rounded-full shrink-0 transition-all duration-300",
            p.habit.completedToday ? "opacity-100" : "opacity-30 group-hover:opacity-60"
          )}
          style={{ backgroundColor: p.habit.color }}
        />
        <div className="min-w-0 flex-1">
          <p className={cn(
            "text-sm font-semibold transition-all duration-300 truncate",
            p.habit.completedToday ? "text-text line-through opacity-60" : "text-text"
          )}>
            {p.habit.name}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1 text-tiny font-medium text-text-secondary tabular-nums">
              <Flame className="w-3 h-3 text-warning" />
              {p.habit.streak}d
            </span>
            <span className="text-text-tertiary">&middot;</span>
            <span className={cn(
              "text-tiny font-medium px-1.5 py-0.5 rounded-sm",
              p.status === "on-track" ? "bg-success/10 text-success" :
              p.status === "at-risk" ? "bg-warning/10 text-warning" :
              p.status === "off-track" ? "bg-danger/10 text-danger" :
              "bg-border/20 text-text-tertiary"
            )}>
              {p.status === "on-track" ? "On Track" :
               p.status === "at-risk" ? "At Risk" :
               p.status === "off-track" ? "Off Track" :
               "New"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  onClick={(e) => { e.stopPropagation(); setEditingHabit(p.habit); setDialogOpen(true) }}
                  className="p-1.5 rounded-lg hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content side="top" sideOffset={4} className="z-[100] px-2 py-1 rounded-lg bg-tooltip border border-border text-tiny text-text shadow-elevated select-none">
                  Edit
                  <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(p.habit.id) }}
                  className="p-1.5 rounded-lg hover:bg-danger/10 text-text-secondary hover:text-danger transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content side="top" sideOffset={4} className="z-[100] px-2 py-1 rounded-lg bg-tooltip border border-border text-tiny text-text shadow-elevated select-none">
                  Delete
                  <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </div>
          <button
            onClick={() => handleMarkToday(p.habit)}
            disabled={toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id}
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 shrink-0",
              toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id
                ? "opacity-40 cursor-not-allowed"
                : "cursor-pointer",
              animatingId === p.habit.id
                ? "bg-success text-white scale-110 animate-pop shadow-lg shadow-success/30"
                : p.habit.completedToday
                  ? "bg-success text-white shadow-sm shadow-success/20"
                  : "bg-border/20 text-text-tertiary hover:bg-success/20 hover:text-success hover:shadow-sm"
            )}
          >
            <CheckCircle2 className={cn("w-5 h-5", animatingId === p.habit.id && "animate-pop")} />
          </button>
        </div>
      </motion.div>
    )
  }

  // ── Render ──────────────────────────────────────────────────────────

  return (
    <Tooltip.Provider delayDuration={200}>
      <div className="page-section">
        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="relative">
              <div className="absolute -inset-10 bg-primary-light/5 blur-3xl rounded-full pointer-events-none" />
              <h1 className="text-3xl font-bold text-text tracking-tight relative">Habits</h1>
              <p className="text-sm text-text-secondary mt-1.5 relative flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {totalHabits} active habit{totalHabits !== 1 ? "s" : ""}
                {totalHabits > 0 && (
                  <><span className="text-border/40 mx-1">|</span>
                  <span className={cn("tabular-nums font-medium", completedToday === totalHabits ? "text-success" : "text-text-secondary")}>
                    {completedToday}/{totalHabits}
                  </span> today</>
                )}
              </p>
            </div>
          </div>
          <Button onClick={() => { setEditingHabit(null); setDialogOpen(true) }} variant="primary" className="gap-2 shrink-0 shadow-lg shadow-primary-light/20">
            <Plus className="w-4 h-4" />
            New Habit
          </Button>
        </div>

        {/* ── KPI Cards ── */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatsCard
              icon={Target}
              title="Completion Rate"
              value={`${aggCompRate}%`}
              accentColor="var(--color-primary-light)"
              iconBg="bg-primary-light/10"
              gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
            />
            <StatsCard
              icon={Activity}
              title="Active Days"
              value={<>{activeDays}<span className="text-sm text-text-secondary font-medium">/30</span></>}
              accentColor="var(--color-primary-light)"
              iconBg="bg-success/10"
              iconColor="text-success"
              gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
            />
            <StatsCard
              icon={Flame}
              title="Current Streak"
              value={`${totalStreak}d`}
              accentColor="var(--color-warning)"
              iconBg="bg-warning/10"
              iconColor="text-warning"
              gradient="linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)"
            />
            <StatsCard
              icon={BarChart3}
              title="Total Habits"
              value={totalHabits}
              accentColor="var(--color-info)"
              iconBg="bg-info/10"
              iconColor="text-info"
              gradient="linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)"
            />
          </div>
        </section>

        {/* ── Today&apos;s Habits ── */}
        {totalHabits > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-text">Today&apos;s Habits</h2>
                <p className="text-sm text-text-secondary mt-0.5">
                  {completedToday === totalHabits
                    ? "All done for today, great work!"
                    : `${totalHabits - completedToday} remaining, keep going`
                  }
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-light/10">
                  <Star className="w-3.5 h-3.5 text-primary-light" />
                  <span className="text-xs font-bold text-primary-light">Lv.{levelInfo.level}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-warning" />
                  <span className="text-xs font-bold text-text tabular-nums">{totalXp} XP</span>
                </div>
              </div>
            </div>
            <div className="space-y-2.5">
              {habitPerformance.map((p) => (
                <TodayHabitCard key={p.habit.id} p={p} />
              ))}
            </div>
          </section>
        )}

        {/* ── Two-column layout (only when habits exist) ── */}
        {totalHabits > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ══ MAIN COLUMN ══ */}
          <div className="lg:col-span-2 min-w-0 page-section-compact">
            {/* ══ Habit Performance ══ */}
            <section>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-semibold text-text">Habit Performance</h2>
                  <p className="text-sm text-text-secondary mt-0.5">30-day overview of all habits</p>
                </div>
                <span className="text-xs text-text-tertiary tabular-nums bg-border/10 px-3 py-1 rounded-lg">{habitPerformance.length} habit{habitPerformance.length !== 1 ? "s" : ""}</span>
              </div>

              {habitPerformance.length === 0 ? (
                <div className="rounded-xl glass border border-border/20 p-12 text-center text-sm text-text-tertiary">No habits tracked yet.</div>
              ) : (
                <div className="rounded-xl glass border border-border/20 overflow-hidden shadow-sm">
                  {/* ── Desktop Table ── */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border/10">
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-5 py-3.5">Habit</th>
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-4 py-3.5">Streak</th>
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-4 py-3.5">Completion</th>
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-4 py-3.5">Last 7 Days</th>
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-4 py-3.5">Status</th>
                          <th className="w-24 px-4 py-3.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {habitPerformance.map((p) => (
                          <tr key={p.habit.id} className="group border-b border-border/5 last:border-0 hover:bg-white/[0.01] transition-colors">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0" style={{ backgroundColor: `${p.habit.color}18`, color: p.habit.color }}>
                                  {p.habit.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="text-sm font-medium text-text truncate">{p.habit.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-warning/5">
                                <Flame className="w-3 h-3 text-warning" />
                                <span className="text-sm font-semibold text-text tabular-nums">{p.habit.streak}d</span>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <ProgressRing progress={p.compPct} size={36} strokeWidth={3}>
                                  <span className="text-tiny font-bold text-text tabular-nums">{p.compPct}%</span>
                                </ProgressRing>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-[3px]">
                                {p.habit.weeklyLogs.map((done, i) => (
                                  <span
                                    key={i}
                                    className={cn(
                                      "w-[18px] h-[18px] rounded-[4px] text-[8px] flex items-center justify-center font-bold transition-transform hover:scale-110",
                                      done ? "text-white/80" : "text-text-tertiary/30 bg-border/20"
                                    )}
                                    style={{ backgroundColor: done ? p.habit.color : undefined }}
                                  >
                                    {done ? "✓" : "·"}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded-md text-tiny font-semibold",
                                p.status === "on-track" ? "bg-success/10 text-success" :
                                p.status === "at-risk" ? "bg-warning/10 text-warning" :
                                p.status === "off-track" ? "bg-danger/10 text-danger" :
                                "bg-border/20 text-text-tertiary"
                              )}>
                                {p.status === "on-track" ? "On Track" :
                                 p.status === "at-risk" ? "At Risk" :
                                 p.status === "off-track" ? "Off Track" :
                                 "New"}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-end gap-1">
                                <Tooltip.Root>
                                  <Tooltip.Trigger asChild>
                                    <button
                                      onClick={() => handleMarkToday(p.habit)}
                                      disabled={toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id}
                                      className={cn(
                                        "p-1.5 rounded-lg transition-all duration-300",
                                        toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id
                                          ? "opacity-40 cursor-not-allowed"
                                          : "cursor-pointer",
                                        animatingId === p.habit.id
                                          ? "bg-success/20 text-success animate-pop"
                                          : p.habit.completedToday
                                            ? "bg-success/10 text-success"
                                            : "text-text-secondary hover:bg-success/10 hover:text-success"
                                      )}
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    </button>
                                  </Tooltip.Trigger>
                                  <Tooltip.Portal>
                                    <Tooltip.Content side="top" sideOffset={4} className="z-[100] px-2 py-1 rounded-lg bg-tooltip border border-border text-tiny text-text shadow-elevated select-none">
                                      {p.habit.completedToday ? "Unmark today" : "Mark today"}
                                      <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                                    </Tooltip.Content>
                                  </Tooltip.Portal>
                                </Tooltip.Root>
                                <Tooltip.Root>
                                  <Tooltip.Trigger asChild>
                                    <button
                                      onClick={() => { setEditingHabit(p.habit); setDialogOpen(true) }}
                                      className="p-1.5 rounded-lg hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                  </Tooltip.Trigger>
                                  <Tooltip.Portal>
                                    <Tooltip.Content side="top" sideOffset={4} className="z-[100] px-2 py-1 rounded-lg bg-tooltip border border-border text-tiny text-text shadow-elevated select-none">
                                      Edit
                                      <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                                    </Tooltip.Content>
                                  </Tooltip.Portal>
                                </Tooltip.Root>
                                <Tooltip.Root>
                                  <Tooltip.Trigger asChild>
                                    <button
                                      onClick={() => handleDelete(p.habit.id)}
                                      className="p-1.5 rounded-lg hover:bg-danger/10 text-text-secondary hover:text-danger transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </Tooltip.Trigger>
                                  <Tooltip.Portal>
                                    <Tooltip.Content side="top" sideOffset={4} className="z-[100] px-2 py-1 rounded-lg bg-tooltip border border-border text-tiny text-text shadow-elevated select-none">
                                      Delete
                                      <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                                    </Tooltip.Content>
                                  </Tooltip.Portal>
                                </Tooltip.Root>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* ── Mobile Cards ── */}
                  <div className="md:hidden p-5 space-y-3">
                    {habitPerformance.map((p) => (
                      <motion.div
                        key={p.habit.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl glass border border-border/20 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                              style={{ backgroundColor: `${p.habit.color}18`, color: p.habit.color }}
                            >
                              {p.habit.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-text truncate">{p.habit.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary tabular-nums">
                                  <Flame className="w-3 h-3 text-warning" />
                                  {p.habit.streak}d
                                </span>
                                <span className="text-xs text-text-secondary">&middot;</span>
                                <ProgressRing progress={p.compPct} size={22} strokeWidth={2.5}>
                                  <span className="text-[7px] font-bold text-text tabular-nums">{p.compPct}%</span>
                                </ProgressRing>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleMarkToday(p.habit)}
                              disabled={toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id}
                              className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id
                                  ? "opacity-40 cursor-not-allowed"
                                  : "cursor-pointer",
                                animatingId === p.habit.id
                                  ? "bg-success/20 text-success animate-pop"
                                  : p.habit.completedToday
                                    ? "bg-success/10 text-success"
                                    : "text-text-secondary hover:bg-success/10 hover:text-success"
                              )}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => { setEditingHabit(p.habit); setDialogOpen(true) }}
                              className="p-2 rounded-lg text-text-secondary hover:bg-border/30 hover:text-text transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(p.habit.id)}
                              className="p-2 rounded-lg text-text-secondary hover:bg-danger/10 hover:text-danger transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {p.habit.weeklyLogs.map((done, i) => (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1">
                              <div
                                className={cn(
                                  "w-full h-[6px] rounded-full transition-all",
                                  done ? "opacity-100" : "bg-border/10 opacity-40"
                                )}
                                style={{ backgroundColor: done ? p.habit.color : undefined }}
                              />
                              <span className="text-[9px] text-text-tertiary">{dayLabels[i]}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between text-xs text-text-tertiary">
                          <span className={cn(
                            "inline-flex items-center px-1.5 py-0.5 rounded-md text-tiny font-semibold",
                            p.status === "on-track" ? "bg-success/10 text-success" :
                            p.status === "at-risk" ? "bg-warning/10 text-warning" :
                            p.status === "off-track" ? "bg-danger/10 text-danger" :
                            "bg-border/20 text-text-tertiary"
                          )}>
                            {p.status === "on-track" ? "On Track" :
                             p.status === "at-risk" ? "At Risk" :
                             p.status === "off-track" ? "Off Track" :
                             "New"}
                          </span>
                          <span className="tabular-nums">{p.comp30}/30 days</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* ══ Achievements & XP ══ */}
            <section>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-semibold text-text">Achievements</h2>
                  <p className="text-sm text-text-secondary mt-0.5">{earnedCount}/{achievements.length} unlocked</p>
                </div>
                {totalXp > 0 && (
                  <div className="hidden sm:flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-warning" />
                      <span className="text-sm font-bold text-text tabular-nums">{totalXp} XP</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-light/10">
                      <Star className="w-3.5 h-3.5 text-primary-light" />
                      <span className="text-xs font-bold text-primary-light">Lv.{levelInfo.level}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl glass border border-border/20 p-6 shadow-sm">
                {/* XP Progress Bar */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-tiny text-text-secondary font-medium">Level {levelInfo.level} Progress</span>
                  <span className="text-tiny text-text-tertiary tabular-nums">{levelInfo.current} / {levelInfo.next} XP</span>
                </div>
                <div className="w-full h-2 rounded-full bg-border/20 overflow-hidden mb-6">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(levelInfo.current / levelInfo.next) * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-primary-light to-primary-lighter shadow-sm shadow-primary-light/20"
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {achievements.map((a) => (
                    <motion.div
                      key={a.id}
                      whileHover={{ scale: 1.03, y: -2 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-300",
                        a.earned
                          ? "bg-primary-light/[0.04] border-primary-light/15 hover:border-primary-light/30 hover:shadow-md hover:shadow-primary-light/5"
                          : "bg-border/5 border-border/20 opacity-40 hover:opacity-70"
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300",
                        a.earned
                          ? "bg-gradient-to-br from-primary-light/20 to-primary-light/5 shadow-sm"
                          : "bg-border/20"
                      )}>
                        <span className={cn(
                          a.earned ? "text-primary-light" : "text-text-tertiary",
                          "transition-transform duration-300",
                          a.earned && "group-hover:scale-110"
                        )}>
                          <AchievementIcon id={a.icon} />
                        </span>
                      </div>
                      <span className={cn(
                        "text-xs font-semibold text-center leading-tight",
                        a.earned ? "text-text" : "text-text-tertiary"
                      )}>
                        {a.label}
                      </span>
                      <span className={cn(
                        "text-[9px] text-center leading-tight line-clamp-2",
                        a.earned ? "text-text-secondary" : "text-text-tertiary"
                      )}>{a.desc}</span>
                      {a.earned && (
                        <span className="text-[9px] font-medium text-success flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Unlocked
                        </span>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* ══ SIDEBAR ══ */}
          {totalHabits > 0 && (
            <div className="flex flex-col gap-6 min-w-0">
              {/* ── Analytics (Chart + Heatmap) ── */}
              <section>
                <h2 className="text-lg font-semibold text-text mb-4">Analytics</h2>
                <div className="rounded-xl glass border border-border/20 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-semibold text-text uppercase tracking-wider">Monthly Completion</h3>
                    <div className="flex items-center gap-1.5 text-tiny text-text-secondary">
                      <TrendingUp className={cn("w-3 h-3", weeklyTrend.isUp ? "text-success" : "text-danger")} />
                      <span className={cn("font-semibold tabular-nums", weeklyTrend.isUp ? "text-success" : "text-danger")}>
                        {weeklyTrend.isUp ? "+" : ""}{weeklyTrend.change}%
                      </span>
                    </div>
                  </div>
                  <div className="h-[80px] mb-4">
                    <CompletionChart />
                  </div>

                  <div className="h-px bg-border/10 my-4" />

                  <h3 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">Activity Heatmap</h3>
                  <div className="overflow-x-auto">
                    <HeatmapGrid />
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-2.5">
                    <span className="text-[8px] text-text-tertiary">Less</span>
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="w-[12px] h-[12px] rounded-sm" style={{
                        backgroundColor: i === 0 ? "rgba(255,255,255,0.05)" : `rgba(99,102,241,${i * 0.25 + 0.1})`
                      }} />
                    ))}
                    <span className="text-[8px] text-text-tertiary">More</span>
                  </div>
                </div>
              </section>

              {/* ── Performance Summary ── */}
              <section>
                <h2 className="text-lg font-semibold text-text mb-4">Summary</h2>
                <div className="rounded-xl glass border border-border/20 p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-3">
                    {bestHabit != null ? (
                      <>
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                          style={{ backgroundColor: `${bestHabit.color}18`, color: bestHabit.color }}
                        >
                          {bestHabit.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-text truncate">Best Habit</p>
                          <p className="text-tiny text-text-secondary mt-0.5 truncate">{bestHabit.name} &middot; {bestHabitCount}/7 this week</p>
                        </div>
                        <span className="text-base font-bold tabular-nums shrink-0" style={{ color: bestHabit.color }}>
                          {Math.round((bestHabitCount / 7) * 100)}%
                        </span>
                      </>
                    ) : (
                      <p className="text-sm text-text-tertiary italic">No data yet.</p>
                    )}
                  </div>

                  <div className="h-px bg-border/10" />

                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-warning/10 flex items-center justify-center shrink-0">
                      <Flame className="w-4 h-4 text-warning" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-text">Current Streak</p>
                      <p className="text-lg font-bold text-text tabular-nums leading-none mt-0.5">{totalStreak} <span className="text-xs font-medium text-text-secondary">days</span></p>
                    </div>
                  </div>

                  <div className="h-px bg-border/10" />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-text-secondary">30-day completion rate</span>
                      <span className="text-sm font-bold text-text tabular-nums">{aggCompRate}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-border/20 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${aggCompRate}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="h-full rounded-full bg-gradient-to-r from-primary-light to-primary-lighter"
                      />
                    </div>
                    {weeklyTrend.change !== 0 && (
                      <div className="flex items-center gap-1">
                        <TrendingUp className={cn("w-3 h-3", weeklyTrend.isUp ? "text-success" : "text-danger")} />
                        <span className={cn("text-tiny font-semibold tabular-nums", weeklyTrend.isUp ? "text-success" : "text-danger")}>
                          {weeklyTrend.isUp ? "+" : ""}{weeklyTrend.change}% vs last week
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* ── Today&apos;s Goal ── */}
              <section>
                <div className="rounded-xl glass border border-border/20 p-5 shadow-sm">
                  <h3 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">Today&apos;s Goal</h3>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300",
                      completedToday === totalHabits && totalHabits > 0
                        ? "bg-success/20 shadow-sm shadow-success/20"
                        : "bg-border/20"
                    )}>
                      <CheckCircle2 className={cn("w-5 h-5", completedToday === totalHabits && totalHabits > 0 ? "text-success" : "text-text-tertiary")} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm font-semibold", completedToday === totalHabits && totalHabits > 0 ? "text-success" : "text-text")}>
                        {completedToday === totalHabits && totalHabits > 0 ? "All done!" : `${completedToday}/${totalHabits} completed`}
                      </p>
                      <p className="text-tiny text-text-secondary mt-0.5">
                        {totalHabits - completedToday > 0 ? `${totalHabits - completedToday} remaining` : "Great work today"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 w-full h-1.5 rounded-full bg-border/20 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${completionRate}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className={cn("h-full rounded-full transition-all", completedToday === totalHabits && totalHabits > 0 ? "bg-success" : "bg-primary-light")}
                    />
                  </div>

                  <div className="mt-4 space-y-2">
                    <p className="text-tiny font-medium text-text-tertiary uppercase tracking-wider">This Week</p>
                    <div className="flex items-center gap-1">
                      {weeklyCompletion.map((wd) => (
                        <div key={wd.date} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className={cn(
                              "w-full h-[5px] rounded-full transition-all duration-300",
                              wd.done > 0 ? "bg-primary-light/70" : "bg-border/10"
                            )}
                          />
                          <span className="text-[8px] text-text-tertiary">{wd.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* ── Longest Streak ── */}
              <section>
                <div className="rounded-xl glass border border-border/20 p-5 shadow-sm">
                  <h3 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">Longest Streak</h3>
                  {longestStreakValue > 0 && longestStreakHabit != null ? (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-warning/20 to-warning/5 flex items-center justify-center shrink-0 shadow-sm">
                        <Medal className="w-5 h-5 text-warning" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xl font-bold text-text tabular-nums leading-none">{longestStreakValue} <span className="text-sm font-medium text-text-secondary ml-0.5">days</span></p>
                        <p className="text-tiny text-text-secondary mt-0.5 truncate">{longestStreakHabit.name}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-border/20 flex items-center justify-center shrink-0">
                        <Medal className="w-5 h-5 text-text-tertiary" />
                      </div>
                      <p className="text-sm text-text-tertiary italic">No streaks yet.</p>
                    </div>
                  )}
                </div>
              </section>

              {/* ── Overall XP ── */}
              <section>
                <div className="rounded-xl glass border border-border/20 p-5 shadow-sm">
                  <h3 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">Experience</h3>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-light/20 to-primary-light/5 flex items-center justify-center shadow-sm shrink-0">
                      <Star className="w-6 h-6 text-primary-light" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-text tabular-nums leading-none">{totalXp} <span className="text-sm font-medium text-text-secondary">XP</span></p>
                      <p className="text-tiny text-text-secondary mt-0.5">Level {levelInfo.level} &middot; {levelInfo.current}/{levelInfo.next} to next level</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
        )}

        {/* ══ Empty State ══ */}
        {totalHabits === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center py-20 px-6"
          >
            <div className="relative mb-8">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary-light/20 via-primary-light/10 to-transparent flex items-center justify-center">
                <Target className="w-10 h-10 text-primary-light" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 rounded-xl bg-warning/20 flex items-center justify-center animate-bounce">
                <Flame className="w-4 h-4 text-warning" />
              </div>
            </div>

            <h2 className="text-2xl font-bold text-text text-center tracking-tight">
              Build Better Habits
            </h2>

            <p className="text-sm text-text-secondary text-center max-w-md mt-3 leading-relaxed">
              Track daily habits, maintain streaks, unlock achievements,
              <br />
              and grow consistently.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 mt-8">
              <Button onClick={() => { setEditingHabit(null); setDialogOpen(true) }} variant="primary" size="lg" className="gap-2 shadow-lg shadow-primary-light/20">
                <Plus className="w-5 h-5" />
                Create Your First Habit
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-12 w-full max-w-lg">
              {[
                { icon: Flame, label: "Streaks", desc: "Build momentum daily" },
                { icon: Trophy, label: "Achievements", desc: "Unlock milestones" },
                { icon: TrendingUp, label: "Insights", desc: "Track your progress" },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex flex-col items-center gap-2 p-4 rounded-xl glass border border-border/20">
                  <div className="w-8 h-8 rounded-lg bg-primary-light/10 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-primary-light" />
                  </div>
                  <span className="text-xs font-semibold text-text">{label}</span>
                  <span className="text-tiny text-text-tertiary text-center">{desc}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <HabitDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) setEditingHabit(null)
          }}
          habit={editingHabit ? { id: editingHabit.id, name: editingHabit.name, description: editingHabit.description || "", color: editingHabit.color } : null}
        />
      </div>
    </Tooltip.Provider>
  )
}
