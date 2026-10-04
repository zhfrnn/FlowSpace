"use client"

import { useEffect, useState } from "react"
import type { ActiveSessionData, ClassScheduleData } from "@/lib/dashboard/queries"

interface HeroSectionProps {
  displayName: string | null
  activeSession?: ActiveSessionData | null
  classSchedule?: ClassScheduleData[]
  todayTaskCount?: number
}

function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":")
  const hour = parseInt(h, 10)
  const suffix = hour >= 12 ? "PM" : "AM"
  const h12 = hour % 12 || 12
  return `${h12}:${m} ${suffix}`
}

export function HeroSection({ displayName, activeSession, classSchedule, todayTaskCount = 0 }: HeroSectionProps) {
  const [ready, setReady] = useState(false)
  const [greeting, setGreeting] = useState("")
  const [dateLabel, setDateLabel] = useState("")
  const [nowMinutes, setNowMinutes] = useState(0)

  useEffect(() => {
    const now = new Date()
    const hour = now.getHours()
    setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening")
    setDateLabel(now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }))
    setNowMinutes(hour * 60 + now.getMinutes())
    setReady(true)
  }, [])

  if (!ready) return null

  const firstName = (displayName || "there").split(" ")[0]

  // Next class: currently running or the first upcoming start today
  let nextLabel = ""
  if (classSchedule && classSchedule.length > 0) {
    const running = classSchedule.find((c) => {
      const [sh, sm] = c.start_time.split(":").map(Number)
      const [eh, em] = c.end_time.split(":").map(Number)
      const start = sh * 60 + sm
      const end = eh * 60 + em
      return nowMinutes >= start && nowMinutes < end
    })
    const upcoming = classSchedule.find((c) => {
      const [sh, sm] = c.start_time.split(":").map(Number)
      return sh * 60 + sm > nowMinutes
    })
    const next = running || upcoming
    if (next) {
      const subject = next.subject?.name || "Class"
      nextLabel = running
        ? `Now: ${subject}`
        : `Next: ${subject} (${formatTime(next.start_time)})`
    }
  }

  const summaryParts = [
    dateLabel,
    todayTaskCount > 0 ? `${todayTaskCount} task${todayTaskCount === 1 ? "" : "s"} due today` : "No tasks due today",
    nextLabel,
  ].filter(Boolean)

  return (
    <div className="page-header">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-hero font-semibold text-text tracking-tight">
            Hi {firstName},
          </h1>
          <p className="text-hero font-semibold text-text tracking-tight -mt-1">
            {greeting}!
          </p>
        </div>
        {activeSession && (
          <span className="inline-flex items-center gap-2 h-7 px-3 rounded-full bg-primary-light/10 border border-primary-light/25 text-tiny font-semibold text-primary-light shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-light opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-light" />
            </span>
            Active Session
          </span>
        )}
      </div>
      <p className="text-sm text-text-secondary mt-2 tabular-nums">
        {summaryParts.join(" • ")}
      </p>
    </div>
  )
}
