"use client"

import { useMemo, useState, useEffect } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn, formatDateKey } from "@/lib/utils"
import { useTasks } from "@/lib/query/hooks"
import { TaskSidebar } from "./task-sidebar"
import { DayView } from "./day-view"
import type { TaskRow } from "@/lib/tasks/queries"
import type { ExamWithSubject, AssignmentWithSubject } from "@/lib/academic/queries"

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
}

type ViewMode = "month" | "day"

export function CalendarPage({ initialTasks, projects, classSchedule, exams, assignments }: CalendarPageProps) {
  const { data } = useTasks(initialTasks)
  const tasks = data ?? initialTasks
  const [today, setToday] = useState<Date | null>(null)
  const [viewDate, setViewDate] = useState<Date | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("month")
  const [sidebarOpen, setSidebarOpen] = useState(false)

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
        {/* Header */}
        <div className="flex items-center justify-between mb-3 sm:mb-4">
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

          <div className="flex items-center gap-1.5 sm:gap-2">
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
                const dayTasks = tasksByDate.get(dateStr) ?? []
                const dayExams = examsByDate.get(dateStr) ?? []
                const dayAssignments = assignmentsByDate.get(dateStr) ?? []
                return (
                  <button
                    key={day}
                    onClick={() => { setSelectedDate(dateStr); setViewMode("day"); setSidebarOpen(true) }}
                    className={cn(
                      "flex flex-col items-start gap-0.5 p-1 sm:p-1.5 rounded-sm transition-colors cursor-pointer text-left min-h-[48px] sm:min-h-[70px]",
                      isSelected
                        ? "bg-primary-light/10 ring-1 ring-primary-light/30"
                        : "bg-card hover:bg-border/10"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] sm:text-xs font-medium leading-none",
                        isToday
                          ? "bg-primary-light text-white w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center rounded-full"
                          : "text-text-tertiary"
                      )}
                    >
                      {day}
                    </span>
                    <div className="flex flex-col gap-0.5 w-full mt-0.5">
                      {dayExams.slice(0, 1).map((e) => (
                        <div
                          key={`exam-${e.id}`}
                          className="text-[8px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5 text-text-secondary hidden sm:block"
                          style={{ backgroundColor: `${e.subject?.color || "#6366f1"}15`, borderLeft: `2px solid ${e.subject?.color || "#6366f1"}` }}
                        >
                          {e.title}
                        </div>
                      ))}
                      {dayAssignments.slice(0, 1).map((a) => (
                        <div
                          key={`asgn-${a.id}`}
                          className={cn(
                            "text-[8px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5 hidden sm:block",
                            a.status === "done"
                              ? "text-text-tertiary/40 line-through"
                              : "text-text-secondary"
                          )}
                          style={{ backgroundColor: `${a.subject?.color || "#6366f1"}15`, borderLeft: `2px solid ${a.subject?.color || "#6366f1"}` }}
                        >
                          {a.title}
                        </div>
                      ))}
                      {dayTasks.slice(0, 2).map((t) => {
                        const color = t.project_id ? projectColorMap.get(t.project_id) : null
                        return (
                          <div
                            key={t.id}
                            className={cn(
                              "text-[8px] sm:text-[10px] leading-tight truncate rounded-sm px-0.5 sm:px-1 py-0.5",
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
                      {(dayTasks.length + dayExams.length + dayAssignments.length) > 4 && (
                        <span className="text-[8px] sm:text-[9px] text-text-tertiary/60 px-0.5 sm:px-1 hidden sm:inline">
                          +{(dayTasks.length + dayExams.length + dayAssignments.length) - 4} more
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        )}

        {/* Day view */}
        {viewMode === "day" && selectedDate && (
          <DayView
            date={selectedDate}
            tasks={selectedTasks}
            projects={projects}
            projectColorMap={projectColorMap}
            classSchedule={classSchedule}
            exams={selectedExams}
            assignments={selectedAssignments}
          />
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
