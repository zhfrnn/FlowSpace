"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Play, Pause, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useStartFocus, useEndFocus } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"

// ponytail: Web Audio API chime — no files, no deps
let audioCtx: AudioContext | null = null
let oscillators: OscillatorNode[] = []

function playCompletionSound() {
  audioCtx = new AudioContext()
  oscillators = []
  const notes = [523.25, 659.25, 783.99] // C5 → E5 → G5
  notes.forEach((freq, i) => {
    const osc = audioCtx!.createOscillator()
    const gain = audioCtx!.createGain()
    osc.connect(gain)
    gain.connect(audioCtx!.destination)
    osc.frequency.value = freq
    osc.type = "sine"
    gain.gain.setValueAtTime(0.3, audioCtx!.currentTime + i * 0.2)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx!.currentTime + i * 0.2 + 0.5)
    osc.start(audioCtx!.currentTime + i * 0.2)
    osc.stop(audioCtx!.currentTime + i * 0.2 + 0.5)
    oscillators.push(osc)
  })
}

function stopSound() {
  oscillators.forEach((osc) => { try { osc.stop() } catch {} })
  oscillators = []
  if (audioCtx) { audioCtx.close(); audioCtx = null }
}

const DURATIONS = [15, 25, 30, 45, 60]

const DEFAULT_STATE = {
  duration: 25,
  timeLeft: 25 * 60,
  isRunning: false,
  sessionId: null,
  phase: "idle" as const,
  elapsed: 0,
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
}

interface FocusTimerProps {
  activeSession: { id: string; started_at: string; duration_minutes: number } | null
}

function getInitialState(activeSession: FocusTimerProps["activeSession"], now: number) {
  if (activeSession) {
    const elapsed = Math.floor(
      (now - new Date(activeSession.started_at).getTime()) / 1000
    )
    const remaining = activeSession.duration_minutes * 60 - elapsed
    if (remaining > 0) {
      return {
        duration: activeSession.duration_minutes,
        timeLeft: remaining,
        isRunning: true,
        sessionId: activeSession.id,
        phase: "running" as const,
        elapsed,
      }
    }
  }
  return {
    duration: 25,
    timeLeft: 25 * 60,
    isRunning: false,
    sessionId: null,
    phase: "idle" as const,
    elapsed: 0,
  }
}

export function FocusTimer({ activeSession }: FocusTimerProps) {
  const router = useRouter()
  const [duration, setDuration] = useState(DEFAULT_STATE.duration)
  const [timeLeft, setTimeLeft] = useState(DEFAULT_STATE.timeLeft)
  const [isRunning, setIsRunning] = useState(DEFAULT_STATE.isRunning)
  const [sessionId, setSessionId] = useState<string | null>(DEFAULT_STATE.sessionId)
  const [phase, setPhase] = useState<"idle" | "running" | "paused" | "completed">(DEFAULT_STATE.phase)
  const startMutation = useStartFocus()
  const endMutation = useEndFocus()
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const elapsedRef = useRef<number>(DEFAULT_STATE.elapsed)

  useEffect(() => {
    if (activeSession) {
      const elapsed = Math.floor((Date.now() - new Date(activeSession.started_at).getTime()) / 1000)
      const remaining = activeSession.duration_minutes * 60 - elapsed
      if (remaining > 0) {
        setDuration(activeSession.duration_minutes)
        setTimeLeft(remaining)
        setIsRunning(true)
        setSessionId(activeSession.id)
        setPhase("running")
        elapsedRef.current = elapsed
      }
    }
  }, [activeSession])

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      return
    }

    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!)
          setIsRunning(false)
          setPhase("completed")
          playCompletionSound()
          if (sessionId) {
            endMutation.mutate({ sessionId, actualMinutes: duration }, {
              onSuccess: () => router.refresh(),
            })
          }
          return 0
        }
        return prev - 1
      })
      elapsedRef.current += 1
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isRunning, sessionId, duration, endMutation])

  const handleStart = async () => {
    let result: { sessionId?: string } | undefined
    try {
      result = await startMutation.mutateAsync(duration)
    } catch {
      return
    }
    if (result?.sessionId) {
      setSessionId(result.sessionId)
      setTimeLeft(duration * 60)
      setIsRunning(true)
      setPhase("running")
      elapsedRef.current = 0
    }
  }

  const handlePause = () => { setIsRunning(false); setPhase("paused") }
  const handleResume = () => { setIsRunning(true); setPhase("running") }

  const handleStop = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setIsRunning(false)
    if (sessionId) {
      try {
        const elapsed = Math.floor(elapsedRef.current / 60)
        await endMutation.mutateAsync({ sessionId, actualMinutes: Math.max(1, elapsed) })
      } catch {
        // session end failed silently — data still in DB from timer expiry
      }
    }
    setSessionId(null)
    setPhase("idle")
    setTimeLeft(duration * 60)
    elapsedRef.current = 0
  }

  const handleDurationChange = (min: number) => {
    setDuration(min)
    if (phase === "idle") setTimeLeft(min * 60)
  }

  const progress = timeLeft / (duration * 60)
  const circumference = 2 * Math.PI * 54
  const strokeDashoffset = circumference * progress

  return (
    <div className="flex flex-col items-center max-w-sm mx-auto gap-8">
      {/* Timer ring */}
      <div className="relative w-52 h-52">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="3" className="text-border" />
          <circle
            cx="60" cy="60" r="54"
            fill="none" stroke="currentColor" strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={cn(
              "transition-all duration-1000 ease-linear",
              isRunning ? "text-primary-light" : phase === "completed" ? "text-success" : "text-primary-light/50"
            )}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn(
            "text-4xl font-semibold tracking-tight tabular-nums",
            isRunning ? "text-text" : phase === "completed" ? "text-success" : phase === "paused" ? "text-text-secondary" : "text-text/80"
          )}>
            {formatTime(timeLeft)}
          </span>
          <span className="text-tiny text-text-secondary/60 mt-1 uppercase tracking-widest font-medium">
            {phase === "completed" ? "completed" : phase === "paused" ? "paused" : "focus"}
          </span>
        </div>
      </div>

      {/* Duration */}
      {phase === "idle" && (
        <div className="flex items-center gap-1.5">
          {DURATIONS.map((min) => (
            <button
              key={min}
              onClick={() => handleDurationChange(min)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer",
                duration === min
                  ? "bg-primary-light/15 text-primary-light"
                  : "text-text-secondary hover:text-text hover:bg-border/30"
              )}
            >
              {min}m
            </button>
          ))}
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center gap-3">
        {phase === "idle" && (
          <Button onClick={handleStart} variant="primary" className="gap-2 px-8">
            <Play className="w-4 h-4" />
            Start
          </Button>
        )}
        {phase === "running" && (
          <>
            <Button onClick={handlePause} variant="secondary" className="gap-2">
              <Pause className="w-4 h-4" />
              Pause
            </Button>
            <Button onClick={handleStop} variant="ghost" className="gap-2 text-danger hover:text-danger">
              <RotateCcw className="w-4 h-4" />
              Stop
            </Button>
          </>
        )}
        {phase === "paused" && (
          <>
            <Button onClick={handleResume} variant="primary" className="gap-2">
              <Play className="w-4 h-4" />
              Resume
            </Button>
            <Button onClick={handleStop} variant="ghost" className="gap-2 text-danger hover:text-danger">
              <RotateCcw className="w-4 h-4" />
              Stop
            </Button>
          </>
        )}
        {phase === "completed" && (
          <Button onClick={() => { stopSound(); setPhase("idle") }} variant="primary" className="gap-2">
            <RotateCcw className="w-4 h-4" />
            New Session
          </Button>
        )}
      </div>
    </div>
  )
}
