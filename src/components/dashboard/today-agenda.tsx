"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { CalendarClock, Sparkles, MapPin } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ClassScheduleData, TaskData, ActiveSessionData } from "@/lib/dashboard/queries"

interface TodayAgendaProps {
  classSchedule: ClassScheduleData[]
  todayTasks: TaskData[]
  activeSession: ActiveSessionData | null
}

type AgendaItem = {
  id: string
  time: string
  timeLabel: string
  title: string
  subtitle?: string
  kind: "class" | "task" | "focus"
}

const KIND_LABEL = { class: "Class", task: "Task", focus: "Focus" } as const

function formatTimeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":")
  const hour = parseInt(h, 10)
  const suffix = hour >= 12 ? "PM" : "AM"
  const h12 = hour % 12 || 12
  return `${h12}:${m} ${suffix}`
}

function kindDot(kind: AgendaItem["kind"]): string {
  return kind === "class" ? "bg-info" : kind === "focus" ? "bg-primary-light" : "bg-warning"
}

export function TodayAgenda({ classSchedule, todayTasks, activeSession }: TodayAgendaProps) {
  const [nowMinutes, setNowMinutes] = useState<number | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const n = new Date()
    setNowMinutes(n.getHours() * 60 + n.getMinutes())
    setReady(true)
  }, [])

  const items: AgendaItem[] = [
    ...classSchedule.map((c) => ({
      id: `class-${c.id}`,
      time: c.start_time,
      timeLabel: formatTimeLabel(c.start_time.slice(0, 5)),
      title: c.subject?.name || "Class",
      subtitle: c.room || undefined,
      kind: "class" as const,
    })),
    ...todayTasks
      .filter((t) => t.end_time)
      .map((t) => ({
        id: `task-${t.id}`,
        time: t.end_time!.slice(0, 5),
        timeLabel: formatTimeLabel(t.end_time!.slice(0, 5)),
        title: t.title,
        kind: "task" as const,
      })),
    ...(activeSession
      ? [
          {
            id: "focus-active",
            time: "00:00",
            timeLabel: "Now",
            title: `Focus · ${activeSession.duration_minutes} min`,
            kind: "focus" as const,
          },
        ]
      : []),
  ].sort((a, b) => a.time.localeCompare(b.time))

  const anytimeTasks = todayTasks.filter((t) => !t.end_time)

  let nextId: string | null = null
  if (ready && nowMinutes !== null) {
    const upcoming = items.find((it) => {
      if (it.kind === "focus") return false
      const [h, m] = it.time.split(":").map(Number)
      return h * 60 + m > nowMinutes
    })
    nextId = upcoming?.id ?? null
  }

  const isEmpty = items.length === 0 && anytimeTasks.length === 0

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Today&apos;s Agenda</h2>
        <span className="text-tiny text-text-tertiary font-medium bg-border/20 px-2 py-0.5 rounded-md tabular-nums">
          {ready ? new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}
        </span>
      </div>

      <Card className="shadow-sm flex-1 flex flex-col">
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center flex-1 py-10 text-center">
            <CalendarClock className="w-8 h-8 text-text-tertiary/30 mb-2" />
            <p className="text-sm font-medium text-text-secondary">No classes or deadlines today</p>
            <Link
              href="/calendar"
              className="text-xs text-primary-light hover:underline mt-1"
            >
              Set up your schedule →
            </Link>
          </div>
        ) : (
          <div className="flex-1">
            {items.length > 0 && (
              <div className="relative px-4 pt-3 pb-1">
                {/* vertical timeline rail */}
                <span
                  aria-hidden
                  className="absolute left-[38px] top-5 bottom-4 w-px bg-border/60"
                />
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const isNext = nextId === item.id
                    const isFocus = item.kind === "focus"
                    const past =
                      ready &&
                      !isFocus &&
                      nowMinutes !== null &&
                      (() => {
                        const [h, m] = item.time.split(":").map(Number)
                        return h * 60 + m <= nowMinutes
                      })()

                    return (
                      <li
                        key={item.id}
                        className={cn(
                          "relative flex items-start gap-3 py-3 pr-2 rounded-lg transition-colors",
                          isNext && "bg-primary-light/[0.04] pl-2 -ml-2",
                          past && "opacity-45"
                        )}
                      >
                        {/* left accent bar for Next */}
                        {isNext && (
                          <span
                            aria-hidden
                            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-primary-light"
                          />
                        )}

                        <span className="relative z-10 w-[18px] shrink-0 flex justify-center pt-1.5">
                          <span
                            className={cn(
                              "w-2.5 h-2.5 rounded-full ring-2 ring-background",
                              kindDot(item.kind),
                              isFocus && "ring-primary-light/40 animate-pulse",
                              isNext && "ring-primary-light/50"
                            )}
                          />
                        </span>

                        <span className="w-[52px] shrink-0 pt-0.5 text-tiny font-medium tabular-nums text-text-tertiary">
                          {item.timeLabel}
                        </span>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className={cn("text-sm truncate", past ? "text-text-secondary" : "text-text")}>
                              {item.title}
                            </p>
                            {isNext && (
                              <span className="text-tiny font-semibold text-primary-light bg-primary-light/10 px-1.5 py-0 rounded shrink-0">
                                Next
                              </span>
                            )}
                            {isFocus && (
                              <span className="inline-flex items-center gap-1 text-tiny font-semibold text-primary-light bg-primary-light/10 px-1.5 py-0 rounded shrink-0">
                                <span className="w-1 h-1 rounded-full bg-primary-light animate-pulse" />
                                Live
                              </span>
                            )}
                            {!isNext && !isFocus && (
                              <span className="text-tiny text-text-tertiary/70 bg-border/30 px-1.5 py-0 rounded shrink-0">
                                {KIND_LABEL[item.kind]}
                              </span>
                            )}
                          </div>
                          {item.subtitle && (
                            <p className="text-tiny text-text-tertiary flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {anytimeTasks.length > 0 && (
              <div className={cn("px-4 py-3", items.length > 0 && "border-t border-border/30")}>
                <p className="text-tiny text-text-tertiary font-medium uppercase tracking-wider mb-2">
                  Anytime
                </p>
                <div className="space-y-1.5">
                  {anytimeTasks.slice(0, 5).map((t) => (
                    <div key={t.id} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-border shrink-0" />
                      <p className="text-sm text-text-secondary truncate">{t.title}</p>
                    </div>
                  ))}
                  {anytimeTasks.length > 5 && (
                    <p className="text-tiny text-text-tertiary">+{anytimeTasks.length - 5} more</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <Link
          href="/ai-planner"
          className="flex items-center justify-center gap-1.5 h-10 border-t border-border/50 text-xs font-medium text-text-secondary hover:text-primary-light hover:bg-primary-light/[0.04] transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Generate My Day with AI
        </Link>
      </Card>
    </section>
  )
}
