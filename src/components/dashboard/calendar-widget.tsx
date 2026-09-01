"use client"

import { useMemo, useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn, formatDateKey } from "@/lib/utils"
import type { TaskData, ExamData } from "@/lib/dashboard/queries"

const dayLabels = ["M", "T", "W", "T", "F", "S", "S"]

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

interface CalendarWidgetProps {
  todayTasks: TaskData[]
  upcomingTasks: TaskData[]
  projects: { id: string; color: string }[]
  exams: ExamData[]
}

export function CalendarWidget({ todayTasks, upcomingTasks, projects, exams }: CalendarWidgetProps) {
  const [today, setToday] = useState<Date | null>(null)
  const [viewDate, setViewDate] = useState<Date | null>(null)

  useEffect(() => {
    const now = new Date()
    setToday(now)
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))
  }, [])

  const projectColorMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p.color])),
    [projects]
  )

  const deadlineMap = useMemo(() => {
    if (!today) return new Map<string, number>()
    const map = new Map<string, number>()
    const todayStr = formatDateKey(today)
    for (const t of todayTasks) {
      if (!t.due_date) continue
      const d = t.due_date.split("T")[0]
      if (d < todayStr) continue
      map.set(d, (map.get(d) ?? 0) + 1)
    }
    for (const t of upcomingTasks) {
      if (!t.due_date) continue
      const d = t.due_date.split("T")[0]
      if (d < todayStr) continue
      map.set(d, (map.get(d) ?? 0) + 1)
    }
    return map
  }, [todayTasks, upcomingTasks, today])

  const examMap = useMemo(() => {
    if (!today) return new Map<string, number>()
    const map = new Map<string, number>()
    const todayStr = formatDateKey(today)
    for (const e of exams) {
      if (!e.exam_date) continue
      const d = e.exam_date.split("T")[0]
      if (d < todayStr) continue
      map.set(d, (map.get(d) ?? 0) + 1)
    }
    return map
  }, [exams, today])

  if (!viewDate || !today) return <CalendarSkeleton />

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)
  const todayDate = today.getDate()
  const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1))
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1))
  const goToToday = () => setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))
  const monthName = viewDate.toLocaleDateString("en-US", { month: "short", year: "numeric" })

  const days: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(i)

  const overdueTasks = todayTasks.filter((t) => {
    if (!t.due_date) return false
    return new Date(t.due_date) < today
  })

  const getTaskColor = (task: TaskData) =>
    task.color || (task.project_id ? projectColorMap.get(task.project_id) : undefined)

  const formatTime = (iso: string) => iso.length > 10 ? iso.slice(11, 16) : null
  const formatDuration = (due: string, end: string) => {
    const diff = (new Date(end).getTime() - new Date(due).getTime()) / 60000
    if (diff <= 0) return null
    return diff >= 60 ? `${Math.round(diff / 60)}h` : `${Math.round(diff)}m`
  }

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Calendar</h2>
      </div>

      <Card className="shadow-sm flex flex-col gap-3">
        {/* Section 1: Mini calendar */}
        <div>
          <div className="flex items-center justify-between">
            <button onClick={prevMonth} className="w-5 h-5 flex items-center justify-center rounded-sm hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer">
              <ChevronLeft className="w-3 h-3" />
            </button>
            <span className="text-tiny font-semibold text-text">{monthName}</span>
            {!isCurrentMonth && (
              <button onClick={goToToday} className="text-[9px] font-medium text-primary-light hover:text-primary-light/80 transition-colors cursor-pointer px-1">
                Today
              </button>
            )}
            <button onClick={nextMonth} className="w-5 h-5 flex items-center justify-center rounded-sm hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer">
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <div className="grid grid-cols-7 mt-1">
            {dayLabels.map((name, i) => (
              <div key={`dl-${i}`} className="text-center text-tiny font-medium text-text-tertiary py-0.5">
                {name}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-fr">
            {days.map((day, i) => {
              if (day === null) return <div key={`e-${i}`} />
              const isToday = isCurrentMonth && day === todayDate
              const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
              const count = deadlineMap.get(dateStr) ?? 0
              const examCount = examMap.get(dateStr) ?? 0
              return (
                <div
                  key={day}
                  className={cn(
                    "relative flex items-center justify-center text-tiny rounded-sm transition-colors cursor-pointer py-0.5",
                    isToday
                      ? "bg-primary-light/15 text-primary-light font-semibold"
                      : "text-text-tertiary hover:bg-border/20 hover:text-text"
                  )}
                >
                  {day}
                  {count > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-danger" />
                  )}
                  {examCount > 0 && (
                    <span className="absolute -top-0.5 left-0.5 w-1.5 h-1.5 rounded-full bg-success" />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Section 2: Today's tasks */}
        <div className="border-t border-border/50 pt-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-text">Today</h3>
            {todayTasks.length > 0 && (
              <span className="text-tiny text-text-tertiary">{todayTasks.length} task{todayTasks.length !== 1 ? "s" : ""}</span>
            )}
          </div>

          {todayTasks.length === 0 ? (
            <div className="flex items-center justify-center py-4">
              <p className="text-tiny text-text-tertiary/60">No tasks today</p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {/* Overdue warning */}
              {overdueTasks.length > 0 && (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-danger/10 mb-1">
                  <AlertTriangle className="w-3 h-3 text-danger shrink-0" />
                  <span className="text-tiny text-danger font-medium">{overdueTasks.length} overdue</span>
                </div>
              )}
              {todayTasks.map((task) => {
                const color = getTaskColor(task)
                const time = task.due_date ? formatTime(task.due_date) : null
                const dur = task.due_date && task.end_time ? formatDuration(task.due_date, task.end_time) : null
                return (
                  <div
                    key={task.id}
                    className="rounded-md px-2.5 py-1.5"
                    style={{
                      backgroundColor: color ? `${color}12` : "var(--color-border)",
                      borderLeft: `3px solid ${color || "var(--color-border-light)"}`,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-tiny text-text truncate leading-tight flex-1 min-w-0">{task.title}</span>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {time && <span className="text-tiny text-text-tertiary/60">{time}</span>}
                        {dur && <span className="text-tiny text-text-tertiary/40 font-medium">{dur}</span>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Section 3: Upcoming Exams */}
        {exams.filter((e) => new Date(e.exam_date) >= today).length > 0 && (
          <div className="border-t border-border/50 pt-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-text">Upcoming Exams</h3>
              <span className="text-tiny text-text-tertiary">{exams.filter((e) => new Date(e.exam_date) >= today).length} exam{exams.filter((e) => new Date(e.exam_date) >= today).length !== 1 ? "s" : ""}</span>
            </div>
            <div className="flex flex-col gap-1">
              {exams.filter((e) => new Date(e.exam_date) >= today).slice(0, 3).map((exam) => {
                const dateStr = new Date(exam.exam_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                return (
                  <div
                    key={exam.id}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-border/10 transition-colors"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 bg-success"
                    />
                    <span className="flex-1 text-tiny text-text truncate">{exam.title}</span>
                    <span className="text-tiny text-text-tertiary/60 shrink-0">{dateStr}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Section 4: Upcoming */}
        {upcomingTasks.length > 0 && (
          <div className="border-t border-border/50 pt-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-text">Upcoming</h3>
              <span className="text-tiny text-text-tertiary">{upcomingTasks.length} deadline{upcomingTasks.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="flex flex-col gap-1">
              {upcomingTasks.slice(0, 5).map((task) => {
                const color = getTaskColor(task)
                const dateStr = task.due_date ? new Date(task.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""
                return (
                  <div
                    key={task.id}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-border/10 transition-colors"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: color || "var(--color-border-light)" }}
                    />
                    <span className="flex-1 text-tiny text-text truncate">{task.title}</span>
                    <span className="text-tiny text-text-tertiary/60 shrink-0">{dateStr}</span>
                  </div>
                )
              })}
              {upcomingTasks.length > 5 && (
                <p className="text-tiny text-text-tertiary/40 text-center pt-1">+{upcomingTasks.length - 5} more</p>
              )}
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}

function CalendarSkeleton() {
  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Calendar</h2>
      </div>
      <Card className="shadow-sm">
        <div className="animate-pulse space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-5 h-5" />
            <div className="h-3 w-20 bg-border rounded-sm" />
            <div className="w-5 h-5" />
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: 31 }).map((_, i) => (
              <div key={i} className="h-5 bg-border/50 rounded-sm" />
            ))}
          </div>
          <div className="space-y-1.5 pt-1 border-t border-border/50">
            <div className="h-3 w-24 bg-border rounded-sm" />
            <div className="h-3 w-32 bg-border rounded-sm" />
          </div>
        </div>
      </Card>
    </section>
  )
}
