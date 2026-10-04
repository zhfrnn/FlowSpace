"use client"

import { useMemo, useState, useEffect } from "react"
import { Timer } from "lucide-react"
import { Card } from "@/components/ui/card"
import { formatDateKey } from "@/lib/utils"
import { FOCUS_DAILY_GOAL } from "@/lib/dashboard/constants"

interface WeeklyChartProps {
  focusWeekDetail: Array<{ id: string; duration_minutes: number; started_at: string }>
}

type DayData = { label: string; minutes: number; date: string }

// Calendar week: Monday → Sunday (matches server weekStart)
function getCalendarWeek(today: Date): DayData[] {
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  const mondayOffset = (today.getDay() + 6) % 7
  const days: DayData[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() - mondayOffset + i)
    days.push({
      label: dayNames[i],
      minutes: 0,
      date: formatDateKey(d),
    })
  }
  return days
}

export function WeeklyChart({ focusWeekDetail }: WeeklyChartProps) {
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => { setToday(new Date()) }, [])

  const chartData = useMemo(() => {
    if (!today) return []
    const days = getCalendarWeek(today)
    const lookup = new Map<string, number>()
    for (const s of focusWeekDetail) {
      const d = s.started_at.split("T")[0]
      lookup.set(d, (lookup.get(d) ?? 0) + s.duration_minutes)
    }
    for (const day of days) {
      day.minutes = lookup.get(day.date) ?? 0
    }
    return days
  }, [focusWeekDetail, today])

  const totalMinutes = chartData.reduce((sum, d) => sum + d.minutes, 0)
  const avgMinutes = Math.round(totalMinutes / 7)
  const peak = chartData.reduce((best, d) => (d.minutes > best.minutes ? d : best), chartData[0] ?? { label: "", minutes: 0, date: "" })
  const maxMin = Math.max(...chartData.map((d) => d.minutes), 1)
  const barMaxHeight = 80
  const formatHm = (m: number) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`)

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Weekly Focus Time</h2>
      </div>
      <Card className="shadow-sm flex-1 flex flex-col">
        {chartData.length === 0 || totalMinutes === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center py-8">
            <Timer className="w-8 h-8 text-text-tertiary/30 mb-1" />
            <p className="text-xs text-text-tertiary">No focus sessions this week</p>
          </div>
        ) : (
          <>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <p className="text-lg font-semibold text-text tabular-nums">
                  {totalMinutes} min <span className="text-xs font-normal text-text-tertiary">/ {formatHm(totalMinutes)}</span>
                </p>
                {peak.minutes > 0 && (
                  <p className="text-tiny text-text-tertiary">Peak day: {peak.label}</p>
                )}
              </div>
            </div>

            <div className="flex items-end justify-between gap-1.5 flex-1 min-h-[100px]">
              {chartData.map((day) => {
                const height = Math.max((day.minutes / maxMin) * barMaxHeight, day.minutes > 0 ? 6 : 3)
                const isAboveAvg = day.minutes > 0 && day.minutes >= avgMinutes
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
                    <span className="text-tiny text-text-tertiary tabular-nums">{day.minutes > 0 ? `${day.minutes}m` : ""}</span>
                    <div
                      className={`w-full max-w-[28px] rounded-t-md transition-all duration-300 ${
                        day.minutes === 0
                          ? "bg-border/50"
                          : isAboveAvg
                            ? "bg-primary-light"
                            : "bg-primary/40"
                      }`}
                      style={{ height: `${height}px` }}
                    />
                    <span className="text-tiny text-text-tertiary">{day.label}</span>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/60 text-tiny text-text-tertiary">
              <span>Daily Average: <span className="text-text-secondary font-medium tabular-nums">{avgMinutes} min</span></span>
              <span>Target: <span className="text-text-secondary font-medium tabular-nums">{FOCUS_DAILY_GOAL} min/day</span></span>
            </div>
          </>
        )}
      </Card>
    </section>
  )
}
