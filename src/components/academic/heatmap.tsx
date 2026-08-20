"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"

interface HeatmapProps {
  minutesByDay: Map<string, number>
  weeks?: number
}

const LEVEL_PCT = [0.12, 0.3, 0.55, 0.85]

function levelFor(minutes: number): number {
  if (minutes <= 0) return -1
  if (minutes < 30) return 0
  if (minutes < 60) return 1
  if (minutes < 120) return 2
  return 3
}

export function Heatmap({ minutesByDay, weeks = 15 }: HeatmapProps) {
  const { cells, months } = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Monday as week start (matches habits weekly view)
    const monday = new Date(today)
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
    const start = new Date(monday)
    start.setDate(monday.getDate() - (weeks - 1) * 7)

    const dateKey = (d: Date) => {
      const m = String(d.getMonth() + 1).padStart(2, "0")
      const day = String(d.getDate()).padStart(2, "0")
      return `${d.getFullYear()}-${m}-${day}`
    }

    const cells: { date: Date; key: string; minutes: number }[] = []
    const months: { label: string; col: number }[] = []
    const d = new Date(start)
    let lastMonth = -1
    for (let w = 0; w < weeks; w++) {
      for (let i = 0; i < 7; i++) {
        const key = dateKey(d)
        cells.push({ date: new Date(d), key, minutes: minutesByDay.get(key) || 0 })
        if (d.getMonth() !== lastMonth) {
          months.push({ label: d.toLocaleDateString("en", { month: "short" }), col: w })
          lastMonth = d.getMonth()
        }
        d.setDate(d.getDate() + 1)
      }
    }

    return { cells, months }
  }, [minutesByDay, weeks])

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-block">
        <div className="relative flex h-3 mb-1.5">
          {months.map((m, i) => (
            <span
              key={`${m.label}-${i}`}
              className="absolute text-[9px] text-text-tertiary leading-none"
              style={{ transform: `translateX(${m.col * 13}px)` }}
            >
              {m.label}
            </span>
          ))}
        </div>
        <div className="flex gap-0.5">
          {Array.from({ length: weeks }, (_, w) => (
            <div key={w} className="flex flex-col gap-0.5">
              {cells.slice(w * 7, w * 7 + 7).map((cell) => {
                const level = levelFor(cell.minutes)
                return (
                  <div
                    key={cell.key}
                    title={`${cell.key}: ${cell.minutes}m studied`}
                    className={cn("w-2.5 h-2.5 rounded-[3px]",
                      level === -1 ? "bg-border/25" : "bg-primary-light")}
                    style={level === -1 ? undefined : { opacity: LEVEL_PCT[level] }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-1 mt-1.5 text-[9px] text-text-tertiary">
          <span>Less</span>
          {LEVEL_PCT.map((p, i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-[3px] bg-primary-light" style={{ opacity: p }} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  )
}
