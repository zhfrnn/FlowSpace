"use client"

import { useMemo, useState, useEffect } from "react"
import { Timer } from "lucide-react"
import { Card } from "@/components/ui/card"

interface WeeklyChartProps {
  focusSessions: Array<{ id: string; duration_minutes: number; started_at: string }>
}

type DayData = { label: string; minutes: number; date: string }

function getLast7Days(today: Date): DayData[] {
  const days: DayData[] = []
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split("T")[0]
    days.push({
      label: i === 0 ? "Today" : dayNames[d.getDay()],
      minutes: 0,
      date: dateStr,
    })
  }
  return days
}

export function WeeklyChart({ focusSessions }: WeeklyChartProps) {
  const [today, setToday] = useState<Date | null>(null)

  useEffect(() => { setToday(new Date()) }, [])

  const chartData = useMemo(() => {
    if (!today) return []
    const days = getLast7Days(today)
    const lookup = new Map<string, number>()
    for (const s of focusSessions) {
      const d = s.started_at.split("T")[0]
      lookup.set(d, (lookup.get(d) ?? 0) + s.duration_minutes)
    }
    for (const day of days) {
      day.minutes = lookup.get(day.date) ?? 0
    }
    return days
  }, [focusSessions, today])

  const maxMin = Math.max(...chartData.map((d) => d.minutes), 1)
  const barMaxHeight = 80

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-section-title text-text">Focus This Week</h2>
      </div>
      <Card className="p-4 shadow-sm flex-1">
        {chartData.length === 0 || chartData.every((d) => d.minutes === 0) ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Timer className="w-8 h-8 text-text-tertiary/30 mb-2" />
            <p className="text-xs text-text-secondary font-medium">No focus sessions this week</p>
            <p className="text-tiny text-text-tertiary mt-1">Start a focus session to see your progress here.</p>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-2" style={{ height: barMaxHeight + 24 }}>
            {chartData.map((day) => {
              const h = Math.max((day.minutes / maxMin) * barMaxHeight, day.minutes > 0 ? 4 : 0)
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[9px] font-medium text-text-secondary tabular-nums">
                    {day.minutes > 0 ? `${day.minutes}m` : ""}
                  </span>
                  <div
                    className="w-full rounded-sm transition-all duration-300"
                    style={{
                      height: `${h}px`,
                      backgroundColor: day.minutes > 0 ? "var(--color-primary-light)" : "var(--color-border)",
                      opacity: day.minutes > 0 ? 0.8 : 0.3,
                    }}
                  />
                  <span className="text-[8px] text-text-tertiary">{day.label}</span>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </section>
  )
}
