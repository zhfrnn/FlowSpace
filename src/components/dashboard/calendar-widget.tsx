"use client"

import { useMemo, useState, useEffect } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const dayLabels = ["M", "T", "W", "T", "F", "S", "S"]

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

interface CalendarWidgetProps {
  tasks: Array<{ id: string; due_date: string | null }>
}

export function CalendarWidget({ tasks }: CalendarWidgetProps) {
  const [today, setToday] = useState<Date | null>(null)
  const [viewDate, setViewDate] = useState<Date | null>(null)

  useEffect(() => {
    const now = new Date()
    setToday(now)
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))
  }, [])

  const deadlineMap = useMemo(() => {
    if (!today) return new Map<string, number>()
    const map = new Map<string, number>()
    const todayStr = today.toISOString().split("T")[0]
    for (const t of tasks) {
      if (!t.due_date) continue
      const d = t.due_date.split("T")[0]
      if (d < todayStr) continue
      map.set(d, (map.get(d) ?? 0) + 1)
    }
    return map
  }, [tasks, today])

  const todayDeadlineCount = !today ? 0 : tasks.filter((t) => t.due_date && t.due_date.split("T")[0] === today.toISOString().split("T")[0]).length
  const upcomingCount = !today ? 0 : tasks.filter((t) => t.due_date && new Date(t.due_date) > today).length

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

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-section-title text-text">Calendar</h2>
      </div>

      <Card className="shadow-sm flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={prevMonth}
            className="w-5 h-5 flex items-center justify-center rounded-sm hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <span className="text-[11px] font-semibold text-text">{monthName}</span>
          {(!isCurrentMonth) && (
            <button
              onClick={goToToday}
              className="text-[9px] font-medium text-primary-light hover:text-primary-light/80 transition-colors cursor-pointer px-1"
            >
              Today
            </button>
          )}
          <button
            onClick={nextMonth}
            className="w-5 h-5 flex items-center justify-center rounded-sm hover:bg-border/20 text-text-secondary hover:text-text transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-7 mb-0.5">
            {dayLabels.map((name, i) => (
              <div key={`dl-${i}`} className="text-center text-[8px] font-medium text-text-tertiary py-0.5">
                {name}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 flex-1">
            {days.map((day, i) => {
              if (day === null) return <div key={`e-${i}`} />
              const isToday = isCurrentMonth && day === todayDate
              const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
              const count = deadlineMap.get(dateStr) ?? 0
              return (
                <div
                  key={day}
                  className={cn(
                    "relative flex items-center justify-center text-[9px] rounded-sm transition-colors cursor-pointer",
                    isToday
                      ? "bg-primary-light/15 text-primary-light font-semibold"
                      : "text-text-tertiary hover:bg-border/20 hover:text-text"
                  )}
                >
                  {day}
                  {count > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-danger" />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-border/50 space-y-1">
          {todayDeadlineCount > 0 ? (
            <div className="flex items-center gap-1.5">
              <div className="w-1 h-1 rounded-full bg-primary-light shrink-0" />
              <p className="text-tiny text-text-tertiary">
                {todayDeadlineCount} task{todayDeadlineCount !== 1 ? "s" : ""} due today
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="w-1 h-1 rounded-full bg-primary-light shrink-0" />
              <p className="text-tiny text-text-tertiary">No events today</p>
            </div>
          )}
          {upcomingCount > 0 && (
            <div className="flex items-center gap-1.5">
              <div className="w-1 h-1 rounded-full bg-info shrink-0" />
              <p className="text-tiny text-text-tertiary">{upcomingCount} upcoming deadline{upcomingCount !== 1 ? "s" : ""}</p>
            </div>
          )}
        </div>
      </Card>
    </section>
  )
}

function CalendarSkeleton() {
  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-section-title text-text">Calendar</h2>
      </div>
      <Card className="shadow-sm flex-1">
        <div className="flex items-center justify-between mb-2">
          <div className="w-5 h-5" />
          <span className="text-[11px] font-semibold text-text/50">--- ----</span>
          <div className="w-5 h-5" />
        </div>
        <div className="grid grid-cols-7 mb-0.5">
          {dayLabels.map((name, i) => (
            <div key={`dl-${i}`} className="text-center text-[8px] font-medium text-text-tertiary py-0.5">{name}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: 31 }).map((_, i) => (
            <div key={`s-${i}`} className="h-5 flex items-center justify-center text-[9px] text-text-tertiary/30">{i + 1}</div>
          ))}
        </div>
      </Card>
    </section>
  )
}
