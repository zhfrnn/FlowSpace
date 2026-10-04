"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Play, ArrowRight, Timer } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useStartFocus } from "@/lib/query/hooks"
import { FOCUS_DAILY_GOAL } from "@/lib/dashboard/constants"
import type { ActiveSessionData } from "@/lib/dashboard/queries"

const DURATIONS = [15, 25, 30, 45, 60]

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
}

interface FocusWidgetProps {
  activeSession: ActiveSessionData | null
  focusMinutesToday: number
}

export function FocusWidget({ activeSession, focusMinutesToday }: FocusWidgetProps) {
  const router = useRouter()
  const startFocus = useStartFocus()
  const [selectedDuration, setSelectedDuration] = useState(25)
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  // Derive remaining from activeSession (same math as /focus FocusTimer)
  let timeLeft: number | null = null
  if (activeSession && now !== null) {
    const elapsed = Math.floor((now - new Date(activeSession.started_at).getTime()) / 1000)
    const remaining = activeSession.duration_minutes * 60 - elapsed
    timeLeft = remaining > 0 ? remaining : 0
  }

  const handleStart = async () => {
    const result = await startFocus.mutateAsync({ durationMinutes: selectedDuration, mode: "classic" })
    if (result && "sessionId" in result && result.sessionId) {
      router.push("/focus")
    }
  }

  const goalPct = Math.round((focusMinutesToday / FOCUS_DAILY_GOAL) * 100)
  const running = timeLeft !== null && timeLeft > 0

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Focus Timer</h2>
        {running && (
          <span className="inline-flex items-center gap-1.5 text-tiny font-semibold text-primary-light bg-primary-light/10 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-light animate-pulse" />
            Running
          </span>
        )}
      </div>
      <Card className="shadow-sm flex-1 flex flex-col items-center justify-center gap-4 py-6 min-h-[200px]">
        {running ? (
          <>
            <p className="text-4xl font-bold text-text tabular-nums tracking-tight">
              {formatTime(timeLeft!)}
            </p>
            <p className="text-tiny text-text-tertiary">
              {activeSession!.duration_minutes} min session
            </p>
            <button
              onClick={() => router.push("/focus")}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary-light/10 border border-primary-light/25 text-primary-light text-sm font-semibold hover:bg-primary-light/15 transition-all duration-150 cursor-pointer"
            >
              Open Focus
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDuration(d)}
                  className={cn(
                    "h-7 px-2.5 rounded-lg text-tiny font-medium tabular-nums transition-all duration-150 cursor-pointer",
                    selectedDuration === d
                      ? "bg-primary-light/15 text-primary-light border border-primary-light/30"
                      : "bg-border/30 text-text-tertiary border border-transparent hover:bg-border/50 hover:text-text-secondary"
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
            <p className="text-4xl font-bold text-text tabular-nums tracking-tight">
              {formatTime(selectedDuration * 60)}
            </p>
            <button
              onClick={handleStart}
              disabled={startFocus.isPending}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-primary-light/15 border border-primary-light/30 text-primary-light text-sm font-semibold hover:bg-primary-light/20 transition-all duration-150 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {startFocus.isPending ? "Starting..." : "Start"}
            </button>
          </>
        )}
      </Card>
      <div className="flex items-center justify-between mt-2 px-1 text-tiny text-text-tertiary tabular-nums">
        <span className="flex items-center gap-1">
          <Timer className="w-3 h-3" />
          Today: {focusMinutesToday} / {FOCUS_DAILY_GOAL} min
        </span>
        <span>{goalPct}% complete</span>
      </div>
    </section>
  )
}
