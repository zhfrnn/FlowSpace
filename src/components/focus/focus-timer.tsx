"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Play, Pause, RotateCcw, SkipForward, Eye, Minimize2, Link2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useStartFocus, useEndFocus } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"

// ponytail: Web Audio API chime — no files, no deps
let audioCtx: AudioContext | null = null
let oscillators: OscillatorNode[] = []
let soundTimeout: ReturnType<typeof setTimeout> | null = null

function stopSound() {
  oscillators.forEach((osc) => { try { osc.stop() } catch {} })
  oscillators = []
  if (audioCtx) { audioCtx.close(); audioCtx = null }
  if (soundTimeout) { clearTimeout(soundTimeout); soundTimeout = null }
}

function playCompletionSound() {
  stopSound()
  audioCtx = new AudioContext()
  const notes = [523.25, 659.25, 783.99] // C5 → E5 → G5
  notes.forEach((freq, i) => {
    const osc = audioCtx!.createOscillator()
    const gain = audioCtx!.createGain()
    osc.connect(gain)
    gain.connect(audioCtx!.destination)
    osc.type = "sine"
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.3, audioCtx!.currentTime + i * 0.2)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx!.currentTime + i * 0.2 + 0.5)
    osc.start(audioCtx!.currentTime + i * 0.2)
    osc.stop(audioCtx!.currentTime + i * 0.2 + 0.5)
    oscillators.push(osc)
  })
  soundTimeout = setTimeout(() => stopSound(), 1500)
}

// ~10s soft jingle for pomodoro break start/end
function playJingle() {
  stopSound()
  audioCtx = new AudioContext()
  const ctx = audioCtx
  const totalSec = 10
  const step = 0.4
  const pattern = [659.25, 783.99, 880.0, 783.99] // E5 G5 A5 G5

  for (let t = 0; t < totalSec - 0.5; t += pattern.length * step) {
    pattern.forEach((freq, i) => {
      const start = ctx.currentTime + t + i * step
      if (start >= ctx.currentTime + totalSec) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = "sine"
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.18, start + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45)
      osc.start(start)
      osc.stop(start + 0.5)
      oscillators.push(osc)
    })
  }
  soundTimeout = setTimeout(() => stopSound(), (totalSec + 1) * 1000)
}

const DURATIONS = [15, 25, 30, 45, 60]
const DUR_SUFFIX: Record<number, string> = {
  25: " · Standard",
  60: " · Deep Dive",
}
const AUTO_KEY = "fs_pomodoro_auto"
const WORKS_PER_SET = 4

type TimerMode = "classic" | "pomodoro"
type Phase = "idle" | "running" | "paused" | "completed" | "break" | "break-done"
type Preset = "pomodoro" | "deep" | "custom" | "break-short" | "break-long"

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
}

// proportional breaks: short ≈ 20% work, long ≈ 60% work
// 25m → {5, 15}, 50m → {10, 30} — matches the Pomodoro/Deep Flow preset labels
function breakMinutes(workMin: number) {
  return {
    short: Math.max(1, Math.round(workMin * 0.2)),
    long: Math.max(1, Math.round(workMin * 0.6)),
  }
}

interface FocusTimerProps {
  activeSession: {
    id: string
    started_at: string
    duration_minutes: number
    mode?: "classic" | "pomodoro"
  } | null
  zen?: boolean
  onToggleZen?: () => void
  linkedLabel?: string | null
}

export function FocusTimer({ activeSession, zen, onToggleZen, linkedLabel }: FocusTimerProps) {
  const router = useRouter()
  const [mode, setMode] = useState<TimerMode>("classic")
  const [duration, setDuration] = useState(25)
  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [completedInSet, setCompletedInSet] = useState(0)
  const [breakType, setBreakType] = useState<"short" | "long">("short")
  const [autoStart, setAutoStart] = useState(true)
  const startMutation = useStartFocus()
  const endMutation = useEndFocus()
  const elapsedRef = useRef(0)
  const autoRef = useRef(true)
  const phaseRef = useRef<Phase>("idle")
  const modeRef = useRef<TimerMode>("classic")
  const setRef = useRef(0)
  const durationRef = useRef(25)
  const sessionIdRef = useRef<string | null>(null)
  const transitioningRef = useRef(false)

  phaseRef.current = phase
  modeRef.current = mode
  setRef.current = completedInSet
  durationRef.current = duration
  sessionIdRef.current = sessionId

  useEffect(() => {
    const stored = localStorage.getItem(AUTO_KEY)
    if (stored !== null) {
      const v = stored === "1"
      setAutoStart(v)
      autoRef.current = v
    }
  }, [])

  const toggleAuto = () => {
    const next = !autoStart
    setAutoStart(next)
    autoRef.current = next
    localStorage.setItem(AUTO_KEY, next ? "1" : "0")
  }

  // DND flag: lokal — banner notifikasi dicek lewat event "fs-focus"
  useEffect(() => {
    localStorage.setItem("fs_focus_active", isRunning ? "1" : "0")
    window.dispatchEvent(new Event("fs-focus"))
    if (!isRunning) return
    return () => {
      localStorage.setItem("fs_focus_active", "0")
      window.dispatchEvent(new Event("fs-focus"))
    }
  }, [isRunning])

  // Hydrate from active session (server)
  useEffect(() => {
    if (activeSession) {
      const elapsed = Math.floor((Date.now() - new Date(activeSession.started_at).getTime()) / 1000)
      const remaining = activeSession.duration_minutes * 60 - elapsed
      if (remaining > 0) {
        const m: TimerMode = activeSession.mode === "pomodoro" ? "pomodoro" : "classic"
        setMode(m)
        setDuration(activeSession.duration_minutes)
        setTimeLeft(remaining)
        setIsRunning(true)
        setSessionId(activeSession.id)
        setPhase("running")
        elapsedRef.current = elapsed
        // ponytail: cycle progress is local-only — refresh mid-pomodoro resets set counter
        setCompletedInSet(0)
      }
    }
  }, [activeSession])

  const startWork = async () => {
    if (setRef.current >= WORKS_PER_SET) setCompletedInSet(0)
    let result: { sessionId?: string } | undefined
    try {
      result = await startMutation.mutateAsync({ durationMinutes: durationRef.current, mode: modeRef.current })
    } catch {
      return
    }
    if (result?.sessionId) {
      setSessionId(result.sessionId)
      setTimeLeft(durationRef.current * 60)
      setIsRunning(true)
      setPhase("running")
      elapsedRef.current = 0
    }
  }

  const beginBreak = (completedWorks: number) => {
    const isLong = completedWorks >= WORKS_PER_SET
    const mins = breakMinutes(durationRef.current)
    const breakMin = isLong ? mins.long : mins.short
    setBreakType(isLong ? "long" : "short")
    setCompletedInSet(completedWorks)
    setTimeLeft(breakMin * 60)
    setPhase("break")
    setIsRunning(true)
    playJingle()
  }

  const finishWork = () => {
    setIsRunning(false)
    const sid = sessionIdRef.current
    if (sid) {
      endMutation.mutate(
        { sessionId: sid, actualMinutes: durationRef.current },
        { onSuccess: () => router.refresh() }
      )
    }
    setSessionId(null)
    elapsedRef.current = 0
    if (modeRef.current === "pomodoro") {
      beginBreak(setRef.current + 1)
    } else {
      playCompletionSound()
      setPhase("completed")
    }
  }

  const finishBreak = () => {
    setIsRunning(false)
    playJingle()
    if (autoRef.current) {
      // reset set counter after long break before next work
      if (setRef.current >= WORKS_PER_SET) setCompletedInSet(0)
      void startWork()
    } else {
      setPhase("break-done")
    }
  }

  // Countdown: work (running) or break — side effects only tick elapsed
  useEffect(() => {
    const active = phase === "running" || phase === "break"
    if (!isRunning || !active) return

    const t = setInterval(() => {
      setTimeLeft((prev) => (prev > 1 ? prev - 1 : 0))
      if (phaseRef.current === "running") elapsedRef.current += 1
    }, 1000)

    return () => clearInterval(t)
  }, [isRunning, phase])

  // Phase transition when timer hits 0 (runs once via transitioningRef)
  useEffect(() => {
    if (timeLeft !== 0) {
      transitioningRef.current = false
      return
    }
    if (transitioningRef.current) return
    if (phase === "running" && isRunning) {
      transitioningRef.current = true
      finishWork()
    } else if (phase === "break" && isRunning) {
      transitioningRef.current = true
      finishBreak()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase, isRunning])

  const handlePause = () => { setIsRunning(false); setPhase("paused") }
  const handleResume = () => { setIsRunning(true); setPhase("running") }

  const handleStop = async () => {
    setIsRunning(false)
    const sid = sessionIdRef.current
    if (sid && phaseRef.current !== "break" && phaseRef.current !== "break-done") {
      try {
        const elapsed = Math.floor(elapsedRef.current / 60)
        await endMutation.mutateAsync({ sessionId: sid, actualMinutes: Math.max(1, elapsed) })
        router.refresh()
      } catch {
        // session end failed silently — data still in DB from timer expiry
      }
    }
    setSessionId(null)
    setPhase("idle")
    setCompletedInSet(0)
    setTimeLeft(durationRef.current * 60)
    elapsedRef.current = 0
    stopSound()
  }

  const handleSkipBreak = async () => {
    stopSound()
    if (setRef.current >= WORKS_PER_SET) setCompletedInSet(0)
    setIsRunning(false)
    setPhase("idle")
    await startWork()
  }

  const handlePreset = (p: Preset) => {
    if (phase !== "idle" || sessionId) return
    if (p === "pomodoro") {
      setMode("pomodoro")
      setDuration(25)
      setTimeLeft(25 * 60)
    } else if (p === "deep") {
      setMode("pomodoro")
      setDuration(50)
      setTimeLeft(50 * 60)
    } else if (p === "custom") {
      setMode("classic")
      setTimeLeft(duration * 60)
    } else if (p === "break-short" || p === "break-long") {
      // solo break: tanpa DB session, phase break murni
      stopSound()
      const mins = p === "break-short" ? 5 : 15
      setBreakType(p === "break-short" ? "short" : "long")
      setTimeLeft(mins * 60)
      setPhase("break")
      setIsRunning(true)
      playJingle()
    }
  }

  const handleDurationChange = (min: number) => {
    setDuration(min)
    if (phase === "idle") setTimeLeft(min * 60)
  }

  const progress = duration > 0 ? timeLeft / (duration * 60) : 0
  const breakProgress = phase === "break" || phase === "break-done"
    ? timeLeft / (breakMinutes(duration)[breakType] * 60)
    : progress
  const ringProgress = phase === "break" || phase === "break-done" ? breakProgress : progress
  const circumference = 2 * Math.PI * 54
  const strokeDashoffset = circumference * (phase === "break-done" ? 0 : ringProgress)
  const breaks = breakMinutes(duration)
  const isBreakPhase = phase === "break" || phase === "break-done"

  const selectedPreset: Preset | null = isBreakPhase
    ? breakType === "long" ? "break-long" : "break-short"
    : mode === "pomodoro"
      ? duration === 50 ? "deep" : duration === 25 ? "pomodoro" : null
      : "custom"

  const round = Math.min(completedInSet + (phase === "running" || phase === "paused" ? 1 : 0), WORKS_PER_SET)
  const topLabel =
    phase === "completed" ? "Session completed" :
    phase === "break-done" ? "Break finished" :
    isBreakPhase ? (breakType === "long" ? "Long break" : "Short break") :
    mode === "pomodoro" ? "Deep focus interval" :
    "Focus session"

  const statusLabel =
    phase === "completed" ? "completed" :
    phase === "paused" ? "paused" :
    phase === "break" ? (breakType === "long" ? "long break" : "short break") :
    phase === "break-done" ? "break done" :
    mode === "pomodoro" ? "focus" : "focus"

  const presets: { key: Preset; label: string; short: string }[] = [
    { key: "pomodoro", label: "Pomodoro 25/5", short: "25/5" },
    { key: "break-short", label: "Short Break 5m", short: "Break 5m" },
    { key: "break-long", label: "Long Break 15m", short: "Break 15m" },
    { key: "deep", label: "Deep Flow 50/10", short: "50/10" },
    { key: "custom", label: "Custom", short: "Custom" },
  ]

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="w-full rounded-xl glass border border-border/20 p-5 sm:p-7 shadow-sm">
        {/* Status bar + Zen toggle */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary-light">
              {topLabel}
            </p>
            {mode === "pomodoro" && !isBreakPhase && phase !== "idle" && phase !== "completed" && (
              <p className="text-xs text-text-secondary mt-0.5 tabular-nums">
                Round {round} of {WORKS_PER_SET}
              </p>
            )}
            {isBreakPhase && (
              <p className="text-xs text-text-secondary mt-0.5 tabular-nums">
                {breakType === "long" ? breaks.long : breaks.short} min · auto-rest
              </p>
            )}
          </div>
          {onToggleZen && (
            <button
              onClick={onToggleZen}
              className="flex items-center gap-1.5 shrink-0 rounded-lg border border-border/40 px-2.5 py-1.5 text-[11px] font-medium text-text-secondary hover:text-text hover:bg-border/30 transition-colors cursor-pointer"
            >
              {zen ? <Minimize2 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{zen ? "Exit Zen" : "Zen View"}</span>
            </button>
          )}
        </div>

        {/* Focus mode selector — disabled di luar idle */}
        {/* Focus mode selector — 1 baris geser di HP, wrap di ≥sm; disabled di luar idle */}
        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap sm:overflow-visible justify-start sm:justify-center gap-1 rounded-xl border border-border/50 bg-card/60 p-1 mb-5 sm:mb-6 -mx-1 px-1 sm:mx-0 sm:px-1">
          {presets.map((p) => {
            const isSelected = selectedPreset === p.key
            const locked = phase !== "idle" && !isSelected
            return (
              <button
                key={p.key}
                onClick={() => handlePreset(p.key)}
                disabled={locked}
                className={cn(
                  "shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap",
                  isSelected
                    ? "bg-primary-light/15 text-primary-light shadow-sm"
                    : "text-text-secondary hover:text-text",
                  locked && "opacity-40 cursor-not-allowed hover:text-text-secondary"
                )}
              >
                <span className="sm:hidden">{p.short}</span>
                <span className="hidden sm:inline">{p.label}</span>
              </button>
            )
          })}
        </div>

        {/* Timer ring */}
        <div className="relative w-[min(72vw,300px)] h-[min(72vw,300px)] mx-auto">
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
                isBreakPhase
                  ? "text-success"
                  : isRunning
                    ? "text-primary-light"
                    : phase === "completed"
                      ? "text-success"
                      : "text-primary-light/50"
              )}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn(
              "text-5xl font-semibold tracking-tight tabular-nums",
              isBreakPhase
                ? "text-success"
                : isRunning
                  ? "text-text"
                  : phase === "completed"
                    ? "text-success"
                    : phase === "paused"
                      ? "text-text-secondary"
                      : "text-text/80"
            )}>
              {formatTime(timeLeft)}
            </span>
            <span className="text-tiny text-text-secondary/60 mt-1 uppercase tracking-widest font-medium text-center px-4">
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Pomodoro cycle dots */}
        {mode === "pomodoro" && phase !== "idle" && (
          <div className="flex flex-col items-center gap-2 mt-4">
            <div className="flex items-center gap-2">
              {Array.from({ length: WORKS_PER_SET }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "w-2 h-2 rounded-full transition-colors",
                    i < completedInSet ? "bg-success" : "bg-border"
                  )}
                />
              ))}
            </div>
            <p className="text-tiny text-text-tertiary tabular-nums">
              Set {round}/{WORKS_PER_SET}
              {" · "}break {breaks.short}m / long {breaks.long}m
            </p>
          </div>
        )}

        {/* Linked task pill */}
        {linkedLabel && (
          <div className="mt-4 flex items-center justify-center gap-2 max-w-full mx-auto rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5">
            <Link2 className="w-3 h-3 text-primary-light shrink-0" />
            <span className="text-xs text-text-secondary truncate">{linkedLabel}</span>
          </div>
        )}

        {/* Auto-start toggle during break / break-done */}
        {mode === "pomodoro" && isBreakPhase && (
          <label className="flex items-center justify-center gap-2 text-xs text-text-secondary mt-5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoStart}
              onChange={toggleAuto}
              className="accent-primary-light w-3.5 h-3.5 cursor-pointer"
            />
            Auto-start focus after break
          </label>
        )}

        {/* Controls */}
        <div className="flex items-center gap-3 flex-wrap justify-center mt-6">
          {phase === "idle" && (
            <Button onClick={() => void startWork()} variant="primary" className="gap-2 px-10 py-5 text-base" disabled={startMutation.isPending}>
              <Play className="w-5 h-5" />
              {startMutation.isPending ? "Starting..." : "Start Focus"}
            </Button>
          )}
          {phase === "running" && (
            <>
              <Button onClick={() => void handleStop()} variant="ghost" className="gap-2 text-danger hover:text-danger">
                <RotateCcw className="w-4 h-4" />
                Stop
              </Button>
              <Button onClick={handlePause} variant="primary" className="gap-2 px-8 py-5 text-base">
                <Pause className="w-5 h-5" />
                Pause
              </Button>
              <Button onClick={() => void finishWork()} variant="secondary" className="gap-2 hidden sm:inline-flex">
                <SkipForward className="w-4 h-4" />
                Skip
              </Button>
            </>
          )}
          {phase === "paused" && (
            <>
              <Button onClick={handleResume} variant="primary" className="gap-2 px-8 py-5 text-base">
                <Play className="w-5 h-5" />
                Resume
              </Button>
              <Button onClick={() => void handleStop()} variant="ghost" className="gap-2 text-danger hover:text-danger">
                <RotateCcw className="w-4 h-4" />
                Stop
              </Button>
            </>
          )}
          {phase === "break" && (
            <>
              <Button onClick={() => void handleSkipBreak()} variant="primary" className="gap-2">
                <SkipForward className="w-4 h-4" />
                Skip break
              </Button>
              <Button onClick={() => void handleStop()} variant="ghost" className="gap-2 text-danger hover:text-danger">
                <RotateCcw className="w-4 h-4" />
                End
              </Button>
            </>
          )}
          {phase === "break-done" && (
            <Button onClick={() => void startWork()} variant="primary" className="gap-2 px-8 py-5 text-base" disabled={startMutation.isPending}>
              <Play className="w-5 h-5" />
              Start Focus
            </Button>
          )}
          {phase === "completed" && (
            <Button onClick={() => { stopSound(); setPhase("idle"); setTimeLeft(duration * 60) }} variant="primary" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              New Session
            </Button>
          )}
        </div>
      </div>

      {/* Quick duration row — di bawah timer card, hanya saat idle */}
      {phase === "idle" && (
        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap sm:overflow-visible justify-start sm:justify-center gap-1.5 -mx-1 px-1">
          {DURATIONS.map((min) => (
            <button
              key={min}
              onClick={() => handleDurationChange(min)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
                duration === min
                  ? "bg-primary-light/15 text-primary-light"
                  : "text-text-secondary hover:text-text hover:bg-border/30"
              )}
            >
              {min} min
              <span className="hidden sm:inline">{DUR_SUFFIX[min] ?? ""}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
