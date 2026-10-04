"use client"

import { useMemo, useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, BookOpen, GraduationCap, FileText, ListTodo, Clock, Zap } from "lucide-react"
import { cn, formatDateKey } from "@/lib/utils"
import { useTasks } from "@/lib/query/hooks"
import { TaskSidebar } from "./task-sidebar"
import { AskAiButton } from "@/components/ai/ask-ai-button"
import { DayView } from "./day-view"
import { StatsCard } from "@/components/ui/stats-card"
import { XP_REWARDS } from "@/features/gamification/constants"
import type { TaskRow } from "@/lib/tasks/queries"
import type { ExamWithSubject, AssignmentWithSubject } from "@/lib/academic/queries"
import type { FocusSession } from "@/lib/focus/queries"

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const dayLabelsMobile = ["M", "T", "W", "T", "F", "S", "S"]

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  const d = new Date(year, month, 1).getDay()
  return d === 0 ? 6 : d - 1
}

interface ClassScheduleItem {
  id: string; day_of_week: number; start_time: string; end_time: string; room: string | null
  subject: { name: string; color: string } | null
}

interface CalendarPageProps {
  initialTasks: TaskRow[]
  projects: { id: string; name: string; color: string }[]
  classSchedule: ClassScheduleItem[]
  exams: ExamWithSubject[]
  assignments: AssignmentWithSubject[]
  focusSessions: FocusSession[]
}

type ViewMode = "month" | "day"

const FILTER_CHIPS = [
  { key: "classes", label: "Classes", icon: BookOpen },
  { key: "exams", label: "Exams", icon: GraduationCap },
  { key: "assignments", label: "Assignments", icon: FileText },
  { key: "tasks", label: "Tasks", icon: ListTodo },
] as const

type FilterKey = (typeof FILTER_CHIPS)[number]["key"]

function timeToMinutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
}

function formatHM(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ""}`.trim()
}

export function CalendarPage({ initialTasks, projects, classSchedule, exams, assignments, focusSessions }: CalendarPageProps) {
  const { data } = useTasks(initialTasks)
  const tasks = data ?? initialTasks
  const [today, setToday] = useState<Date | null>(null)
  const [viewDate, setViewDate] = useState<Date | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("month")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [filters, setFilters] = useState<Record<FilterKey, boolean>>({
    classes: true, exams: true, assignments: true, tasks: true,
  })
  const toggleFilter = (key: FilterKey) => setFilters((prev) => ({ ...prev, [key]: !prev[key] }))

  useEffect(() => {
    const now = new Date()
    setToday(now)
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelectedDate(formatDateKey(now))
  }, [])

  const projectColorMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of projects) map.set(p.id, p.color)
    return map
  }, [projects])

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskRow[]>()
    for (const t of tasks) {
      if (!t.due_date) continue
      const d = t.due_date.split("T")[0]
      if (!map.has(d)) map.set(d, [])
      map.get(d)!.push(t)
    }
    return map
  }, [tasks])

  const examsByDate = useMemo(() => {
    const map = new Map<string, ExamWithSubject[]>()
    for (const e of exams) {
      const d = e.exam_date.split("T")[0]
      if (!map.has(d)) map.set(d, [])
      map.get(d)!.push(e)
    }
    return map
  }, [exams])

  const assignmentsByDate = useMemo(() => {
    const map = new Map<string, AssignmentWithSubject[]>()
    for (const a of assignments) {
      if (!a.due_date) continue
      const d = a.due_date.split("T")[0]
      if (!map.has(d)) map.set(d, [])
      map.get(d)!.push(a)
    }
    return map
  }, [assignments])

  // weekday index (Mon=0..Sun=6) -> recurring classes
  const classesByWeekday = useMemo(() => {
    const map = new Map<number, ClassScheduleItem[]>()
    for (const c of classSchedule) {
      if (!map.has(c.day_of_week)) map.set(c.day_of_week, [])
      map.get(c.day_of_week)!.push(c)
    }
    return map
  }, [classSchedule])

  // Stats untuk 4 StatsCard di day view
  const dayStats = useMemo(() => {
    if (!selectedDate) return null
    const dow = new Date(selectedDate + "T00:00:00").getDay()
    const adj = dow === 0 ? 6 : dow - 1
    const dayClasses = classesByWeekday.get(adj) ?? []
    const classMin = dayClasses.reduce(
      (s, c) => s + timeToMinutes(c.end_time) - timeToMinutes(c.start_time), 0
    )

    const dayTasks = tasksByDate.get(selectedDate) ?? []
    const timed = dayTasks.filter((t) => t.due_date && t.due_date.length > 10 && t.end_time)
    const taskMin = timed.reduce((s, t) => {
      const diff = timeToMinutes(t.end_time!.slice(11, 16)) - timeToMinutes(t.due_date!.slice(11, 16))
      return s + Math.max(diff, 0)
    }, 0)

    const dayExams = examsByDate.get(selectedDate) ?? []
    const dayAssignments = assignmentsByDate.get(selectedDate) ?? []
    const sessions = focusSessions.filter(
      (s) => s.started_at.slice(0, 10) === selectedDate && s.is_completed
    )

    return {
      totalMin: classMin + taskMin,
      classMin,
      classCount: dayClasses.length,
      blockCount: timed.length,
      deliverables: dayTasks.length + dayAssignments.length + dayExams.length,
      deliverablesMeta: `${dayTasks.length} tasks, ${dayAssignments.length} assignments, ${dayExams.length} exams`,
      xp: sessions.length * XP_REWARDS.FOCUS_SESSION,
      sessionCount: sessions.length,
    }
  }, [selectedDate, classesByWeekday, tasksByDate, examsByDate, assignmentsByDate, focusSessions])

  if (!viewDate || !today) return null

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)
  const todayDate = today.getDate()
  const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year

  const selectedDateObj = selectedDate ? new Date(selectedDate + "T00:00:00") : today
  const selectedYear = selectedDateObj.getFullYear()
  const selectedMonth = selectedDateObj.getMonth()

  const prev = () => {
    if (viewMode === "month") {
      setViewDate(new Date(year, month - 1, 1))
    } else if (selectedDate) {
      const d = new Date(selectedDate + "T00:00:00")
      d.setDate(d.getDate() - 1)
      const str = formatDateKey(d)
      setSelectedDate(str)
      if (d.getMonth() !== selectedMonth || d.getFullYear() !== selectedYear) {
        setViewDate(new Date(d.getFullYear(), d.getMonth(), 1))
      }
    }
  }

  const next = () => {
    if (viewMode === "month") {
      setViewDate(new Date(year, month + 1, 1))
    } else if (selectedDate) {
      const d = new Date(selectedDate + "T00:00:00")
      d.setDate(d.getDate() + 1)
      const str = formatDateKey(d)
      setSelectedDate(str)
      if (d.getMonth() !== selectedMonth || d.getFullYear() !== selectedYear) {
        setViewDate(new Date(d.getFullYear(), d.getMonth(), 1))
      }
    }
  }

  const goToToday = () => {
    const now = new Date()
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelectedDate(formatDateKey(now))
    setViewMode("day")
  }

  const displayTitle = viewMode === "month"
    ? viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : selectedDate
      ? new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
      : ""

  const days: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(i)

  const selectedTasks = selectedDate ? tasksByDate.get(selectedDate) ?? [] : []
  const selectedExams = selectedDate ? examsByDate.get(selectedDate) ?? [] : []
  const selectedAssignments = selectedDate ? assignmentsByDate.get(selectedDate) ?? [] : []

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      {/* Calendar grid or Day View */}
      <div className="flex-1 flex flex-col">
        {/* Header card */}
        <div className="bg-card border border-border rounded-xl p-3 sm:p-4 mb-3 sm:mb-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={prev}
                className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h1 className="text-base sm:text-lg font-semibold text-text">{displayTitle}</h1>
              <button
                onClick={next}
                className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
              <AskAiButton prompt="Help me plan my week around upcoming deadlines and events." />
              <div className="flex bg-border/30 rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode("month")}
                  className={cn(
                    "px-2 sm:px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                    viewMode === "month" ? "bg-card text-text shadow-sm" : "text-text-tertiary hover:text-text"
                  )}
                >
                  Month
                </button>
                <button
                  onClick={() => setViewMode("day")}
                  className={cn(
                    "px-2 sm:px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                    viewMode === "day" ? "bg-card text-text shadow-sm" : "text-text-tertiary hover:text-text"
                  )}
                >
                  Day
                </button>
              </div>
              <button
                onClick={goToToday}
                className="text-xs font-medium text-primary-light hover:text-primary-light/80 transition-colors cursor-pointer px-1.5 sm:px-2 py-1 rounded-md hover:bg-primary-light/10"
              >
                Today
              </button>
            </div>
          </div>

          {/* Category filter chips (month view only) */}
          {viewMode === "month" && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-border/30">
              {FILTER_CHIPS.map((chip) => (
                <button
                  key={chip.key}
                  onClick={() => toggleFilter(chip.key)}
                  className={cn(
                    "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer",
                    filters[chip.key]
                      ? "bg-primary-light/10 border-primary-light/30 text-primary-light"
                      : "bg-border/20 border-transparent text-text-tertiary hover:text-text"
                  )}
                >
                  <chip.icon className="w-3 h-3" />
                  {chip.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Month grid */}
        {viewMode === "month" && (
          <>
            <div className="grid grid-cols-7 mb-2">
              {dayLabels.map((name, i) => (
                <div key={name} className="text-center text-[10px] sm:text-xs font-medium text-text-tertiary py-1">
                  <span className="sm:hidden">{dayLabelsMobile[i]}</span>
                  <span className="hidden sm:inline">{name}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 auto-rows-fr flex-1 gap-px bg-border/30">
              {days.map((day, i) => {
                if (day === null) return <div key={`e-${i}`} className="bg-card" />
                const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                const isToday = isCurrentMonth && day === todayDate
                const isSelected = selectedDate === dateStr
                const dow = new Date(year, month, day).getDay()
                const adjDow = dow === 0 ? 6 : dow - 1
                const dayClasses = filters.classes ? classesByWeekday.get(adjDow) ?? [] : []
                const dayTasks = filters.tasks ? tasksByDate.get(dateStr) ?? [] : []
                const dayExams = filters.exams ? examsByDate.get(dateStr) ?? [] : []
                const dayAssignments = filters.assignments ? assignmentsByDate.get(dateStr) ?? [] : []
                const totalItems = dayClasses.length + dayExams.length + dayAssignments.length + dayTasks.length
                const shownItems =
                  Math.min(dayClasses.length, 1) +
                  Math.min(dayExams.length, 1) +
                  Math.min(dayAssignments.length, 1) +
                  Math.min(dayTasks.length, 2)
                return (
                  <button
                    key={day}
                    onClick={() => { setSelectedDate(dateStr); setViewMode("day"); setSidebarOpen(true) }}
                    className={cn(
                      "flex flex-col items-start gap-1 p-1.5 rounded-sm transition-colors cursor-pointer text-left min-h-[64px] sm:min-h-[70px]",
                      isSelected
                        ? "bg-primary-light/10 ring-1 ring-primary-light/30"
                        : "bg-card hover:bg-border/10"
                    )}
                  >
                    <span
                      className={cn(
                        "text-xs font-medium leading-none",
                        isToday
                          ? "bg-primary-light text-white w-5 h-5 flex items-center justify-center rounded-full"
                          : "text-text-tertiary"
                      )}
                    >
                      {day}
                    </span>
                    <div className="flex flex-col gap-1 w-full mt-0.5">
                      {dayClasses.slice(0, 1).map((c) => (
                        <div
                          key={`cls-${c.id}`}
                          className="text-[9px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5 text-text-secondary"
                          style={{ backgroundColor: `${c.subject?.color || "#6366f1"}15`, borderLeft: `2px dashed ${c.subject?.color || "#6366f1"}` }}
                        >
                          {c.subject?.name || "Class"}
                        </div>
                      ))}
                      {dayExams.slice(0, 1).map((e) => (
                        <div
                          key={`exam-${e.id}`}
                          className="text-[9px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5 text-text-secondary hidden sm:block"
                          style={{ backgroundColor: `${e.subject?.color || "#6366f1"}15`, borderLeft: `2px solid ${e.subject?.color || "#6366f1"}` }}
                        >
                          {e.title}
                        </div>
                      ))}
                      {dayAssignments.slice(0, 1).map((a) => (
                        <div
                          key={`asgn-${a.id}`}
                          className={cn(
                            "text-[9px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5 hidden sm:block",
                            a.status === "done"
                              ? "text-text-tertiary/40 line-through"
                              : "text-text-secondary"
                          )}
                          style={{ backgroundColor: `${a.subject?.color || "#6366f1"}15`, borderLeft: `2px solid ${a.subject?.color || "#6366f1"}` }}
                        >
                          {a.title}
                        </div>
                      ))}
                      {dayTasks.slice(0, 2).map((t, i) => {
                        const color = t.project_id ? projectColorMap.get(t.project_id) : null
                        return (
                          <div
                            key={t.id}
                            className={cn(
                              "text-[9px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5",
                              i === 1 && "hidden sm:block",
                              t.status === "done"
                                ? "text-text-tertiary/40 line-through"
                                : "text-text-secondary"
                            )}
                            style={color && t.status !== "done" ? { backgroundColor: `${color}15`, borderLeft: `2px solid ${color}` } : undefined}
                          >
                            {t.title}
                          </div>
                        )
                      })}
                      {totalItems > shownItems && (
                        <span className="text-[9px] text-text-tertiary/60 px-0.5 sm:px-1">
                          +{totalItems - shownItems} more
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Legend */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[10px] text-text-tertiary">
              <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />Class</span>
              <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />Exam</span>
              <span className="flex items-center gap-1"><FileText className="w-3 h-3" />Assignment</span>
              <span className="flex items-center gap-1"><ListTodo className="w-3 h-3" />Task</span>
              <span className="text-text-tertiary/60">Colors follow subject / project</span>
            </div>
          </>
        )}

        {/* Day view + stats */}
        {viewMode === "day" && selectedDate && dayStats && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3 sm:mb-4">
              <StatsCard
                icon={Clock}
                title="Total Commitment"
                value={formatHM(dayStats.totalMin)}
                accentColor="#3b82f6"
                iconBgStyle={{ backgroundColor: "#3b82f620" }}
                iconColor="text-[#3b82f6]"
                meta={`${dayStats.classCount} classes + ${dayStats.blockCount} blocks`}
              />
              <StatsCard
                icon={BookOpen}
                title="Academic Focus"
                value={formatHM(dayStats.classMin)}
                accentColor="#14b8a6"
                iconBgStyle={{ backgroundColor: "#14b8a620" }}
                iconColor="text-[#14b8a6]"
                meta={`${dayStats.classCount} classes today`}
              />
              <StatsCard
                icon={FileText}
                title="Deliverables Due"
                value={dayStats.deliverables}
                accentColor="#f97316"
                iconBgStyle={{ backgroundColor: "#f9731620" }}
                iconColor="text-[#f97316]"
                meta={dayStats.deliverablesMeta}
              />
              <StatsCard
                icon={Zap}
                title="Focus XP"
                value={`+${dayStats.xp} XP`}
                accentColor="#22c55e"
                iconBgStyle={{ backgroundColor: "#22c55e20" }}
                iconColor="text-[#22c55e]"
                meta={`${dayStats.sessionCount} session${dayStats.sessionCount !== 1 ? "s" : ""}`}
              />
            </div>

            <DayView
              date={selectedDate}
              tasks={selectedTasks}
              projects={projects}
              projectColorMap={projectColorMap}
              classSchedule={classSchedule}
              exams={selectedExams}
              assignments={selectedAssignments}
            />
          </>
        )}
      </div>

      {/* Task sidebar - desktop: inline, mobile: bottom sheet */}
      {selectedDate && (
        <>
          {/* Desktop: inline sidebar */}
          <div className="hidden lg:block">
            <TaskSidebar
              date={selectedDate}
              tasks={selectedTasks}
              projects={projects}
              classSchedule={classSchedule}
              exams={selectedExams}
              assignments={selectedAssignments}
              onClose={() => setSelectedDate(null)}
            />
          </div>

          {/* Mobile: bottom sheet */}
          {sidebarOpen && (
            <div className="lg:hidden fixed inset-0 z-50">
              <div
                className="absolute inset-0 bg-black/40"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="absolute bottom-0 left-0 right-0 max-h-[70vh] bg-card border-t border-border rounded-t-2xl overflow-hidden flex flex-col">
                <div className="flex justify-center pt-2 pb-1">
                  <div className="w-10 h-1 rounded-full bg-border" />
                </div>
                <div className="flex-1 overflow-y-auto">
                  <TaskSidebar
                    date={selectedDate}
                    tasks={selectedTasks}
                    projects={projects}
                    classSchedule={classSchedule}
                    exams={selectedExams}
                    assignments={selectedAssignments}
                    onClose={() => setSidebarOpen(false)}
                    mobile
                  />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
