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
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { motion } from "framer-motion"
import * as Tooltip from "@radix-ui/react-tooltip"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { StatsCard } from "@/components/ui/stats-card"
import { HabitDialog } from "@/components/habits/habit-dialog"
import { useHabits, useToggleHabit, useDeleteHabit, useAnalyzeHabits } from "@/lib/query/hooks"
import { cn, formatDateKey } from "@/lib/utils"
import { ProgressRing } from "@/components/habits/progress-ring"
import type { HabitWithStreak } from "@/lib/habits/queries"
import { getLevelInfo, LEVEL_THRESHOLDS, ACHIEVEMENTS } from "@/features/gamification/constants"
import { HABIT_CATEGORIES, categoryLabel, categoryChipClass } from "@/lib/habits/categories"
import { renderAiText } from "@/lib/ai/format"
import { AskAiButton } from "@/components/ai/ask-ai-button"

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
  const [weekOffset, setWeekOffset] = useState(0) // 0 = minggu ini, -1 = minggu lalu, dst (min -3)
  const [catFilter, setCatFilter] = useState<string>("") // "" = all
  const [analysis, setAnalysis] = useState<string | null>(null)
  const analyzeMutation = useAnalyzeHabits()

  useEffect(() => { setToday(new Date()) }, [])

  const weekDates = today ? getWeekDates(today) : []
  const todayStr = today ? formatDateKey(today) : ""
  const last30Days = useMemo(() => today ? getLastNDays(30, today) : [], [today])

  // Tanggal → index di array last30Days (window data hanya 30 hari)
  const dateIndex = useMemo(() => new Map(last30Days.map((d, i) => [d, i])), [last30Days])

  // Minggu yang ditampilkan di tabel (weekOffset: 0 = minggu ini, -3 s/d +1)
  const viewedWeek = useMemo(() => {
    if (!today) return []
    const monday = new Date(today)
    const dow = today.getDay()
    monday.setDate(today.getDate() - ((dow + 6) % 7) + weekOffset * 7)
    return getWeekDates(monday)
  }, [today, weekOffset])

  // Apakah habit ter-log pada tanggal tertentu (di luar window 30 hari → false)
  const loggedOn = useCallback((h: HabitWithStreak, dateStr: string): boolean => {
    const i = dateIndex.get(dateStr)
    return i !== undefined && h.last30Days[i]
  }, [dateIndex])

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

  // Filter kategori untuk tabel weekly
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { "": habitPerformance.length }
    for (const p of habitPerformance) {
      const c = p.habit.category || "routine"
      counts[c] = (counts[c] ?? 0) + 1
    }
    return counts
  }, [habitPerformance])
  const activeCategoryCount = Object.keys(categoryCounts).filter((k) => k !== "").length
  const filteredPerformance = catFilter
    ? habitPerformance.filter((p) => (p.habit.category || "routine") === catFilter)
    : habitPerformance

  // Weekly rate habit untuk minggu yang sedang ditampilkan
  const weekRateOf = useCallback((h: HabitWithStreak): number =>
    viewedWeek.reduce((n, wd) => n + (loggedOn(h, wd.str) ? 1 : 0), 0),
  [viewedWeek, loggedOn])

  // Distribusi per kategori (untuk kartu Discipline Distribution)
  const categoryStats = useMemo(() =>
    HABIT_CATEGORIES.map((c) => {
      const items = habitPerformance.filter((p) => (p.habit.category || "routine") === c.value)
      const compSum = items.reduce((a, p) => a + p.comp30, 0)
      const pct = items.length > 0 ? Math.round((compSum / (items.length * 30)) * 100) : 0
      return { ...c, total: items.length, pct }
    }).filter((s) => s.total > 0),
  [habitPerformance])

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
      <svg viewBox={`0 0 ${container.w} ${container.h}`} className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary-light)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--color-primary-light)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#chartFill)" />
        <polyline
          points={poly}
          fill="none"
          stroke="var(--color-primary-light)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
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
      if (intensity <= 0.25) return "rgba(16,185,129,0.30)"
      if (intensity <= 0.5) return "rgba(16,185,129,0.50)"
      if (intensity <= 0.75) return "rgba(16,185,129,0.70)"
      return "rgba(16,185,129,0.90)"
    }

    return (
      <div className="flex gap-1">
        {/* Label kiri (M-S) — sejajar baris cell */}
        <div className="flex flex-col gap-1 shrink-0">
          <div className="h-[14px]" />
          {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
            <span key={i} className="text-[8px] text-text-tertiary leading-none h-[16px] flex items-center w-3">{l}</span>
          ))}
        </div>
        <Tooltip.Provider delayDuration={200}>
          <div className="flex-1 flex gap-1 min-w-0">
            {grid.map((col, ci) => {
              const firstDate = col.find((c) => c.date)?.date ?? ""
              const colLabel = firstDate
                ? new Date(firstDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
                : ""
              return (
                <div key={ci} className="flex-1 min-w-[38px] sm:min-w-[72px] flex flex-col gap-1">
                  <div className="h-[14px] text-[8px] text-text-tertiary leading-none flex items-center justify-center truncate">
                    {colLabel}
                  </div>
                  {col.map((cell, ri) => (
                    <Tooltip.Root key={`${ci}-${ri}`}>
                      <Tooltip.Trigger asChild>
                        <div
                          className="w-full h-[16px] rounded-sm cursor-pointer transition-all hover:brightness-125"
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
                            ? `${new Date(cell.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}: ${cell.count}/${totalHabits} completed · +${cell.count * 10} XP`
                            : "No data"}
                          <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
                        </Tooltip.Content>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  ))}
                </div>
              )
            })}
          </div>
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
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="relative overflow-hidden">
              <div className="absolute -inset-10 bg-primary-light/5 blur-3xl rounded-full pointer-events-none" />
              <h1 className="text-xl sm:text-3xl font-bold text-text tracking-tight relative">
                Daily Habit Tracker &amp; Discipline Engine
              </h1>
              <p className="hidden sm:block text-sm text-text-secondary mt-1.5 relative">
                Systematic micro-routines engineered for prolonged academic endurance and cognitive velocity.
              </p>
              <div className="flex items-center gap-2 mt-2.5 relative flex-wrap">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-tiny font-semibold px-2.5 py-1 rounded-full bg-primary-light/10 text-primary-light border border-primary-light/20">
                  <Zap className="w-3 h-3" />
                  Daily completion: +10 XP
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-tiny font-semibold px-2.5 py-1 rounded-full bg-warning/10 text-warning border border-warning/20">
                  <Flame className="w-3 h-3" />
                  Streak bonus: +2 XP/day
                </span>
                {totalHabits > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-tiny text-text-secondary tabular-nums">
                    <Calendar className="w-3 h-3" />
                    {completedToday}/{totalHabits} today
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AskAiButton prompt="Analyze my habit consistency and suggest improvements." />
            <Button onClick={() => { setEditingHabit(null); setDialogOpen(true) }} variant="primary" className="gap-2">
              <Plus className="w-4 h-4" />
              New Habit
            </Button>
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatsCard
              icon={Target}
              title="Active Habits"
              value={totalHabits}
              accentColor="var(--color-primary-light)"
              iconBg="bg-primary-light/10"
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
              title="Completion Rate"
              value={`${aggCompRate}%`}
              accentColor="var(--color-primary-light)"
              iconBg="bg-primary-light/10"
              gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
            />
            <StatsCard
              icon={Star}
              title="Total Habit XP"
              value={totalXp}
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

        {/* ── Full-width layout (only when habits exist) ── */}
        {totalHabits > 0 && (
        <div className="space-y-6">
          <div className="min-w-0 page-section-compact">
            {/* ══ Habit Performance ══ */}
            <section>
              <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-semibold text-text">Weekly Habit Tracker</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Tick habits across the week. Past days stay editable</p>
                </div>
                {/* Navigasi minggu */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setWeekOffset((o) => Math.max(-3, o - 1))}
                    disabled={weekOffset <= -3}
                    aria-label="Previous week"
                    className="p-1.5 rounded-lg border border-border/40 text-text-secondary hover:text-text hover:border-border-light transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-xs font-medium text-text tabular-nums px-2 py-1 rounded-lg bg-border/10 min-w-[130px] text-center">
                    {viewedWeek.length > 0
                      ? `${viewedWeek[0].date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${viewedWeek[6].date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                      : "-"}
                  </div>
                  <button
                    onClick={() => setWeekOffset((o) => Math.min(1, o + 1))}
                    disabled={weekOffset >= 1}
                    aria-label="Next week"
                    className="p-1.5 rounded-lg border border-border/40 text-text-secondary hover:text-text hover:border-border-light transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setWeekOffset(0)}
                    disabled={weekOffset === 0}
                    className={cn(
                      "ml-1 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer disabled:cursor-not-allowed",
                      weekOffset === 0
                        ? "border-primary/40 bg-primary/10 text-primary-light"
                        : "border-border/40 text-text-secondary hover:text-text hover:border-border-light"
                    )}
                  >
                    Today
                  </button>
                </div>
              </div>

              {/* Filter chips kategori — muncul hanya jika >=2 kategori berbeda */}
              {(activeCategoryCount >= 2 || catFilter !== "") && (
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                {[
                  { value: "", label: "All Habits" },
                  ...HABIT_CATEGORIES.map((c) => ({ value: c.value as string, label: c.label })),
                ].map((chip) => {
                  const count = categoryCounts[chip.value] ?? 0
                  if (chip.value && count === 0) return null
                  return (
                    <button
                      key={chip.value || "all"}
                      onClick={() => setCatFilter(chip.value)}
                      className={cn(
                        "text-xs font-medium px-3 py-1.5 rounded-full border transition-colors cursor-pointer",
                        catFilter === chip.value
                          ? "border-primary-light/50 bg-primary-light/10 text-primary-light"
                          : "border-border/40 text-text-secondary hover:text-text hover:border-border-light"
                      )}
                    >
                      {chip.label} ({count})
                    </button>
                  )
                })}
              </div>
              )}

              {habitPerformance.length === 0 ? (
                <div className="rounded-xl glass border border-border/20 p-12 text-center text-sm text-text-tertiary">No habits tracked yet.</div>
              ) : (
                <div className="rounded-xl glass border border-border/20 overflow-hidden shadow-sm">
                  {/* ── Desktop Table ── */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border/10">
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-5 py-3.5">Habit Details</th>
                          {viewedWeek.map((wd) => {
                            const isToday = wd.str === todayStr
                            const isFuture = wd.str > todayStr
                            return (
                              <th
                                key={wd.str}
                                className={cn(
                                  "text-center px-1 py-3.5 border-x border-border/5",
                                  isToday && "bg-primary/[0.07]"
                                )}
                              >
                                <span className={cn(
                                  "block text-[10px] font-semibold uppercase tracking-wider",
                                  isToday ? "text-primary-light" : "text-text-tertiary",
                                  isFuture && !isToday && "opacity-40"
                                )}>
                                  {wd.date.toLocaleDateString("en-US", { weekday: "short" })}
                                </span>
                                <span className={cn(
                                  "block text-xs tabular-nums mt-0.5",
                                  isToday ? "text-primary-light font-bold" : "text-text-secondary",
                                  isFuture && !isToday && "opacity-40"
                                )}>
                                  {wd.date.getDate()}
                                </span>
                              </th>
                            )
                          })}
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-4 py-3.5">Streak</th>
                          <th className="text-left text-tiny font-semibold text-text-tertiary uppercase tracking-wider px-4 py-3.5">Weekly Rate</th>
                          <th className="w-24 px-4 py-3.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPerformance.length === 0 && (
                          <tr>
                            <td colSpan={10} className="px-5 py-8 text-center text-sm text-text-tertiary">
                              No habits in this category.
                            </td>
                          </tr>
                        )}
                        {filteredPerformance.map((p) => (
                          <tr key={p.habit.id} className="group border-b border-border/5 last:border-0 hover:bg-white/[0.01] transition-colors">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0" style={{ backgroundColor: `${p.habit.color}18`, color: p.habit.color }}>
                                  {p.habit.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-sm font-medium text-text truncate">{p.habit.name}</span>
                                  <span className={cn(
                                    "inline-flex items-center text-[10px] font-semibold px-1.5 py-px rounded mt-0.5",
                                    categoryChipClass(p.habit.category || "routine")
                                  )}>
                                    {categoryLabel(p.habit.category || "routine")}
                                  </span>
                                </div>
                              </div>
                            </td>
                            {viewedWeek.map((wd) => {
                              const done = loggedOn(p.habit, wd.str)
                              const isToday = wd.str === todayStr
                              const isFuture = wd.str > todayStr
                              const outsideWindow = !dateIndex.has(wd.str)
                              const canToggle = !isFuture && !outsideWindow && viewedWeek.length > 0
                              const pending = toggleMutation.isPending && toggleMutation.variables?.habitId === p.habit.id
                              return (
                                <td key={wd.str} className={cn("px-1 py-4 text-center border-x border-border/5", isToday && "bg-primary/[0.07]")}>
                                  <button
                                    onClick={() => canToggle && handleToggle(p.habit.id, wd.str, done)}
                                    disabled={!canToggle || pending}
                                    aria-label={`${p.habit.name} on ${wd.str}`}
                                    className={cn(
                                      "w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center mx-auto transition-all",
                                      done
                                        ? "text-white hover:brightness-110 cursor-pointer"
                                        : isFuture || outsideWindow
                                          ? "border border-dashed border-border/40 text-border/50 cursor-not-allowed"
                                          : "border border-dashed border-warning/40 text-warning/60 hover:bg-warning/10 cursor-pointer",
                                      pending && "opacity-50"
                                    )}
                                    style={done ? { backgroundColor: p.habit.color } : undefined}
                                  >
                                    {done ? "✓" : ""}
                                  </button>
                                </td>
                              )
                            })}
                            <td className="px-4 py-4">
                              <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-warning/5">
                                <Flame className="w-3 h-3 text-warning" />
                                <span className="text-sm font-semibold text-text tabular-nums">{p.habit.streak}d</span>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-text tabular-nums">{weekRateOf(p.habit)}/7</span>
                                <div className="w-14 h-1.5 rounded-full bg-border/20 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{ width: `${(weekRateOf(p.habit) / 7) * 100}%`, backgroundColor: p.habit.color }}
                                  />
                                </div>
                              </div>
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

          </div>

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
                  <div className="h-[160px] sm:h-[200px]">
                    <CompletionChart />
                  </div>
                  <div className="flex justify-between px-[7%] mt-1 mb-4">
                    {chartData.map((d) => (
                      <span key={d.label} className="text-[9px] text-text-tertiary tabular-nums">{d.label}</span>
                    ))}
                  </div>

                  <div className="h-px bg-border/10 my-4" />

                  <div className="flex items-center justify-between mb-3 gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-text uppercase tracking-wider">30-Day Consistency Heatmap</h3>
                      <p className="text-tiny text-text-tertiary mt-0.5">
                        Execution over the last 30 days · {activeDays} active
                      </p>
                    </div>
                    <span className="shrink-0 text-tiny font-bold tabular-nums px-2 py-1 rounded-lg bg-primary-light/10 text-primary-light border border-primary-light/20">
                      {aggCompRate}%
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <HeatmapGrid />
                  </div>
                  <div className="flex items-center justify-end gap-1.5 mt-3">
                    <span className="text-[9px] text-text-tertiary">Less</span>
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="w-4 h-4 rounded-sm" style={{
                        backgroundColor: i === 0 ? "rgba(255,255,255,0.05)" : `rgba(16,185,129,${i * 0.2 + 0.3})`
                      }} />
                    ))}
                    <span className="text-[9px] text-text-tertiary">More</span>
                  </div>
                </div>
              </section>

              {/* ── Bottom row: Discipline Distribution · Milestones · AI Coach ── */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Discipline Distribution */}
                <section className="rounded-xl glass border border-border/20 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4 gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-text uppercase tracking-wider">Discipline Distribution</h3>
                      <p className="text-tiny text-text-secondary mt-0.5">Execution by habit category</p>
                    </div>
                    <span className="shrink-0 text-tiny font-bold tabular-nums px-2 py-1 rounded-lg bg-primary-light/10 text-primary-light border border-primary-light/20">
                      {aggCompRate}% balance
                    </span>
                  </div>
                  <div className="space-y-3.5">
                    {categoryStats.map((s) => (
                      <div key={s.value}>
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <span className="text-xs font-medium text-text truncate">{s.label}</span>
                          <span className="text-xs font-bold tabular-nums text-text-secondary shrink-0">{s.total} · {s.pct}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-border/15 overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                        </div>
                      </div>
                    ))}
                    {categoryStats.length === 0 && <p className="text-sm text-text-tertiary italic">No data yet.</p>}
                  </div>
                  <div className="h-px bg-border/10 my-4" />
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-text">Today&apos;s Goal</p>
                      <p className="text-tiny text-text-secondary mt-0.5">
                        {completedToday === totalHabits && totalHabits > 0 ? "All done. Great work." : `${totalHabits - completedToday} remaining today`}
                      </p>
                    </div>
                    <span className={cn("text-sm font-bold tabular-nums shrink-0", completedToday === totalHabits && totalHabits > 0 ? "text-success" : "text-text")}>
                      {completedToday}/{totalHabits}
                    </span>
                  </div>
                  <div className="mt-2 w-full h-1.5 rounded-full bg-border/20 overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all", completedToday === totalHabits && totalHabits > 0 ? "bg-success" : "bg-primary-light")}
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>
                </section>

                {/* Milestones & Accolades */}
                <section className="rounded-xl glass border border-border/20 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4 gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-text uppercase tracking-wider">Milestones &amp; Accolades</h3>
                      <p className="text-tiny text-text-secondary mt-0.5">{earnedCount}/{achievements.length} unlocked</p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary-light/10 text-primary-light border border-primary-light/20">
                      <Star className="w-3 h-3" />
                      <span className="text-tiny font-bold tabular-nums">Lv.{levelInfo.level}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-tiny mb-1.5">
                    <span className="text-text-secondary font-medium">{totalXp} XP</span>
                    <span className="text-text-tertiary tabular-nums">{levelInfo.current} / {levelInfo.next}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-border/20 overflow-hidden mb-4">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-light to-primary-lighter transition-all"
                      style={{ width: `${(levelInfo.current / Math.max(1, levelInfo.next)) * 100}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-warning/5 border border-warning/10 mb-4">
                    <Medal className="w-4 h-4 text-warning shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-text tabular-nums">
                        {longestStreakValue} <span className="text-xs font-medium text-text-secondary">day streak</span>
                      </p>
                      <p className="text-tiny text-text-secondary truncate">{longestStreakHabit?.name ?? "No streaks yet"}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {achievements.map((a) => (
                      <div
                        key={a.id}
                        title={`${a.label} - ${a.desc}`}
                        className={cn(
                          "flex flex-col items-center gap-1 p-2 rounded-lg border transition-all",
                          a.earned
                            ? "bg-primary-light/[0.04] border-primary-light/15"
                            : "bg-border/5 border-border/15 opacity-40"
                        )}
                      >
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center",
                          a.earned ? "bg-gradient-to-br from-primary-light/20 to-primary-light/5" : "bg-border/20"
                        )}>
                          <AchievementIcon id={a.icon} />
                        </div>
                        <span className={cn("text-[9px] font-semibold text-center leading-tight", a.earned ? "text-text" : "text-text-tertiary")}>
                          {a.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* AI Habit Coach */}
                <section className="rounded-xl border border-primary/40 bg-primary/[0.03] p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-primary-light shrink-0" />
                      <h3 className="text-xs font-semibold text-text uppercase tracking-wider">AI Habit Coach</h3>
                    </div>
                    <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary-light/10 text-primary-light border border-primary-light/20 uppercase tracking-wider">
                      Optimization
                    </span>
                  </div>
                  {analysis ? (
                    <div className="text-sm text-text-secondary space-y-1.5 leading-relaxed">
                      {renderAiText(analysis)}
                    </div>
                  ) : (
                    <p className="text-sm text-text-secondary leading-relaxed">
                      Scan your 30-day logs for weak days, timing drift, and category imbalances, and get 4-6 concrete tweaks.
                    </p>
                  )}
                  <Button
                    onClick={() => analyzeMutation.mutate(undefined, { onSuccess: (r) => setAnalysis(r) })}
                    disabled={analyzeMutation.isPending}
                    variant="outline"
                    className="w-full mt-4 gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {analyzeMutation.isPending ? "Analyzing..." : analysis ? "Re-analyze Patterns" : "Analyze Patterns"}
                  </Button>
                </section>
              </div>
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
              <Button onClick={() => { setEditingHabit(null); setDialogOpen(true) }} variant="primary" size="lg" className="gap-2">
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
          habit={editingHabit ? { id: editingHabit.id, name: editingHabit.name, description: editingHabit.description || "", color: editingHabit.color, category: editingHabit.category } : null}
        />
      </div>
    </Tooltip.Provider>
  )
}
