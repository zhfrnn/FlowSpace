"use client"

import { useMemo, useState, useEffect } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTasks } from "@/lib/query/hooks"
import { TaskSidebar } from "./task-sidebar"
import { DayView } from "./day-view"
import type { TaskRow } from "@/lib/tasks/queries"

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  const d = new Date(year, month, 1).getDay()
  return d === 0 ? 6 : d - 1
}

interface CalendarPageProps {
  initialTasks: TaskRow[]
  projects: { id: string; name: string; color: string }[]
}

type ViewMode = "month" | "day"

export function CalendarPage({ initialTasks, projects }: CalendarPageProps) {
  const { data: tasks } = useTasks(initialTasks)
  const [today, setToday] = useState<Date | null>(null)
  const [viewDate, setViewDate] = useState<Date | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("month")

  useEffect(() => {
    const now = new Date()
    setToday(now)
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelectedDate(now.toISOString().split("T")[0])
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
      const str = d.toISOString().split("T")[0]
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
      const str = d.toISOString().split("T")[0]
      setSelectedDate(str)
      if (d.getMonth() !== selectedMonth || d.getFullYear() !== selectedYear) {
        setViewDate(new Date(d.getFullYear(), d.getMonth(), 1))
      }
    }
  }

  const goToToday = () => {
    const now = new Date()
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelectedDate(now.toISOString().split("T")[0])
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

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      {/* Calendar grid or Day View */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button
              onClick={prev}
              className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h1 className="text-lg font-semibold text-text">{displayTitle}</h1>
            <button
              onClick={next}
              className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-border/30 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode("month")}
                className={cn(
                  "px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                  viewMode === "month" ? "bg-card text-text shadow-sm" : "text-text-tertiary hover:text-text"
                )}
              >
                Month
              </button>
              <button
                onClick={() => setViewMode("day")}
                className={cn(
                  "px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                  viewMode === "day" ? "bg-card text-text shadow-sm" : "text-text-tertiary hover:text-text"
                )}
              >
                Day
              </button>
            </div>
            <button
              onClick={goToToday}
              className="text-xs font-medium text-primary-light hover:text-primary-light/80 transition-colors cursor-pointer px-2 py-1 rounded-md hover:bg-primary-light/10"
            >
              Today
            </button>
          </div>
        </div>

        {/* Month grid */}
        {viewMode === "month" && (
          <>
            <div className="grid grid-cols-7 mb-2">
              {dayLabels.map((name) => (
                <div key={name} className="text-center text-xs font-medium text-text-tertiary py-1">
                  {name}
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
                return (
                  <button
                    key={day}
                    onClick={() => { setSelectedDate(dateStr); setViewMode("day") }}
                    className={cn(
                      "flex flex-col items-start gap-0.5 p-1.5 rounded-sm transition-colors cursor-pointer text-left min-h-[70px]",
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
                    <div className="flex flex-col gap-0.5 w-full mt-0.5">
                      {dayTasks.slice(0, 3).map((t) => {
                        const color = t.project_id ? projectColorMap.get(t.project_id) : null
                        return (
                          <div
                            key={t.id}
                            className={cn(
                              "text-[10px] leading-tight truncate rounded-sm px-1 py-0.5",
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
                      {dayTasks.length > 3 && (
                        <span className="text-[9px] text-text-tertiary/60 px-1">
                          +{dayTasks.length - 3} more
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
          />
        )}
      </div>

      {/* Task sidebar */}
      {selectedDate && (
        <TaskSidebar
          date={selectedDate}
          tasks={selectedTasks}
          projects={projects}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  )
}
