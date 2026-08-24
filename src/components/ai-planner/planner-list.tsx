"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  ListTodo,
  Sparkles,
  Loader2,
  AlertCircle,
  Sunrise,
  Sun,
  Moon,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/ui/page-header"
import { toggleTaskDone } from "@/components/ai-planner/planner-actions"
import { generatePlan } from "@/lib/ai/generate-plan"
import { cn } from "@/lib/utils"
import type { TaskRow } from "@/lib/tasks/queries"
import type { AIBlock } from "@/lib/ai/generate-plan"
import type { ExamWithSubject } from "@/lib/academic/queries"

// ponytail: Supabase persistence, keyed per day — resets at midnight automatically
function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

async function loadPlan(): Promise<{ selectedIds: string[]; aiSchedule: AIBlock[] | null; completedIds: string[] } | null> {
  try {
    const { getDailyPlan } = await import("@/lib/academic/actions")
    const data = await getDailyPlan(todayKey())
    if (!data) return null
    return {
      selectedIds: data.selectedIds,
      aiSchedule: data.aiSchedule as AIBlock[] | null,
      completedIds: data.completedIds,
    }
  } catch { return null }
}

async function savePlan(data: { selectedIds: string[]; aiSchedule: AIBlock[] | null; completedIds: string[] }) {
  try {
    const { saveDailyPlan } = await import("@/lib/academic/actions")
    await saveDailyPlan(todayKey(), data)
  } catch { /* silent */ }
}

const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

const priorityColors: Record<string, string> = {
  urgent: "bg-danger/15 text-danger",
  high: "bg-warning/15 text-warning",
  medium: "bg-primary-light/15 text-primary-light",
  low: "bg-text-secondary/10 text-text-secondary",
}

const timeBlocks = [
  { label: "Morning", range: "09:00 – 12:00" },
  { label: "Afternoon", range: "13:00 – 17:00" },
  { label: "Evening", range: "19:00 – 22:00" },
]

interface PlannerListProps {
  tasks: TaskRow[]
  exams: ExamWithSubject[]
}

export function PlannerList({ tasks, exams }: PlannerListProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [planned, setPlanned] = useState<TaskRow[]>([])
  const [isPlanned, setIsPlanned] = useState(false)
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiSchedule, setAiSchedule] = useState<AIBlock[] | null>(null)
  const [todayDisplay, setTodayDisplay] = useState("")

  useEffect(() => {
    setTodayDisplay(new Date().toLocaleDateString("id-ID", {
      weekday: "long", day: "numeric", month: "long",
    }))
  }, [])

  // Load plan from Supabase on mount
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    loadPlan().then((saved) => {
      if (saved) {
        if (saved.selectedIds.length > 0) setSelectedIds(new Set(saved.selectedIds))
        if (saved.aiSchedule) {
          setAiSchedule(saved.aiSchedule as AIBlock[])
          setIsPlanned(true)
        }
        if (saved.completedIds.length > 0) setCompletedIds(new Set(saved.completedIds))
      }
      setLoaded(true)
    })
  }, [])

  // Save plan to Supabase on change (debounced 500ms)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!loaded) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      savePlan({
        selectedIds: [...selectedIds],
        aiSchedule,
        completedIds: [...completedIds],
      })
    }, 500)
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
  }, [selectedIds, aiSchedule, completedIds, loaded])

  const blockMeta = useMemo(() => new Map(timeBlocks.map((b) => [b.label, b.range])), [])

  const blockIcons: Record<string, React.ElementType> = {
    Morning: Sunrise,
    Afternoon: Sun,
    Evening: Moon,
  }

  const pendingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== "done")
        .sort((a, b) => (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99)),
    [tasks]
  )

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handlePlanDay = () => {
    const selected = pendingTasks.filter((t) => selectedIds.has(t.id))
    const sorted = [...selected].sort(
      (a, b) => (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99)
    )
    setPlanned(sorted)
    setIsPlanned(true)
  }

  const handleAIPlan = async () => {
    const selected = pendingTasks.filter((t) => selectedIds.has(t.id))
    if (selected.length === 0) return
    setAiLoading(true)
    setAiError(null)
    setAiSchedule(null)
    const result = await generatePlan(
      selected.map((t) => ({ id: t.id, title: t.title, priority: t.priority, due_date: t.due_date, description: t.description })),
      exams.map((e) => ({ id: e.id, title: e.title, exam_date: e.exam_date, subject_name: e.subject?.name || null, readiness_level: e.readiness_level, target_score: e.target_score }))
    )
    setAiLoading(false)
    if (result.error) {
      setAiError(result.error)
      return
    }
    const schedule = result.schedule!
    const ordered = schedule.flatMap((b) => b.items.map((i) => selected.find((t) => t.id === i.taskId)).filter((t): t is TaskRow => t !== undefined))
    setAiSchedule(schedule)
    setPlanned(ordered)
    setIsPlanned(true)
  }

  const handleToggleDone = async (task: TaskRow) => {
    await toggleTaskDone(task.id, "todo")
    setCompletedIds((prev) => new Set(prev).add(task.id))
  }

  const handleReset = () => {
    setSelectedIds(new Set())
    setPlanned([])
    setIsPlanned(false)
    setCompletedIds(new Set())
    setAiSchedule(null)
    setAiError(null)
  }

  const plannedBlocks = useMemo(() => {
    if (planned.length === 0) return timeBlocks.map((b) => ({ ...b, tasks: [] as TaskRow[] }))
    const perBlock = Math.ceil(planned.length / Math.min(timeBlocks.length, planned.length))
    return timeBlocks.map((block, i) => ({
      ...block,
      tasks: planned.slice(i * perBlock, (i + 1) * perBlock),
    }))
  }, [planned])

  return (
    <div className="page-section">
        <PageHeader
          title="Plan My Day"
          subtitle={todayDisplay || ""}
        action={isPlanned ? (
          <Button onClick={handleReset} variant="ghost" size="sm">
            Start Over
          </Button>
        ) : undefined}
      />

      <AnimatePresence mode="wait">
        {!isPlanned ? (
          <motion.div
            key="selector"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
          >
            <div className="panel-grid grid-cols-2">
              <div className="rounded-lg bg-card border border-border px-5 py-4">
                <p className="text-xs text-text-secondary mb-1">Pending</p>
                <p className="text-lg font-semibold text-text tabular-nums">{pendingTasks.length}</p>
              </div>
              <div className="rounded-lg bg-card border border-border px-5 py-4">
                <p className="text-xs text-text-secondary mb-1">Selected</p>
                <p className="text-lg font-semibold text-text tabular-nums">{selectedIds.size}</p>
              </div>
            </div>

            <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
              Select tasks
            </p>

            <div className="rounded-lg bg-card border border-border overflow-hidden">
              {pendingTasks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-text-secondary px-5">
                  <ListTodo className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-sm">No pending tasks</p>
                  <p className="text-xs mt-1 text-text-secondary/60">Create some tasks first.</p>
                </div>
              )}

              <div className="divide-y divide-border/50 overflow-hidden rounded-lg">
                {pendingTasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => toggleSelect(task.id)}
                  className={cn(
                    "flex items-center gap-3 w-full px-4 py-4 text-left transition-colors cursor-pointer",
                    selectedIds.has(task.id) ? "bg-primary-light/5" : "hover:bg-border/20"
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                      selectedIds.has(task.id)
                        ? "border-primary-light bg-primary-light"
                        : "border-border"
                    )}
                  >
                    {selectedIds.has(task.id) && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 text-left">
                    <p className={cn("text-sm", selectedIds.has(task.id) ? "text-text font-medium" : "text-text-secondary")}>
                      {task.title}
                    </p>
                  </div>

                  <Badge className={cn("shrink-0", priorityColors[task.priority])}>
                    {task.priority}
                  </Badge>
                </button>
              ))}
            </div>
            </div>

            {aiError && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-danger/10 border border-danger/20 text-xs text-danger">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {aiError}
              </div>
            )}

            <div className="flex items-center gap-3">
              <Button
                onClick={handleAIPlan}
                variant="primary"
                disabled={selectedIds.size === 0 || aiLoading}
                className="gap-2 flex-1"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {aiLoading ? "Generating…" : "AI Generate"}
              </Button>
              <Button
                onClick={handlePlanDay}
                variant="secondary"
                disabled={selectedIds.size === 0}
                className="gap-2"
              >
                <CalendarDays className="w-4 h-4" />
                Manual ({selectedIds.size})
              </Button>
            </div>
          </motion.div>
        ) : aiSchedule ? (
          <motion.div
            key="ai-timeline"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {aiSchedule.map((block, bi) => {
              const BlockIcon = blockIcons[block.block]
              const totalMinutes = block.items.reduce((s, i) => s + i.estimatedMinutes, 0)
              return (
                <motion.div
                  key={bi}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: bi * 0.1, duration: 0.3 }}
                >
                  <div className="rounded-xl glass border border-border/20 p-6 shadow-sm">
                    {/* Block Header */}
                    <div className="flex items-center justify-between mb-5 pb-5 border-b border-border/10">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center">
                          <BlockIcon className="w-[18px] h-[18px] text-warning" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-text">{block.block}</h3>
                          <p className="text-tiny text-text-secondary">{blockMeta.get(block.block) ?? ""}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="neutral" className="text-tiny tabular-nums">
                          {block.items.length} task{block.items.length !== 1 ? "s" : ""}
                        </Badge>
                        {totalMinutes > 0 && (
                          <span className="inline-flex items-center gap-1.5 text-tiny text-text-tertiary tabular-nums">
                            <Clock className="w-3.5 h-3.5" />
                            {totalMinutes}m
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Task Cards */}
                    <div className="space-y-3">
                      {block.items.length === 0 ? (
                        <p className="text-sm text-text-secondary/40 italic py-4 text-center">Free time, take a break</p>
                      ) : (
                        block.items.map((item, ti) => {
                          const isExam = item.taskId.startsWith("exam:")
                          const task = isExam ? null : pendingTasks.find((t) => t.id === item.taskId)
                          const examId = isExam ? item.taskId.replace("exam:", "") : null
                          const exam = examId ? exams.find((e) => e.id === examId) : null
                          const isCompleted = !isExam && task ? completedIds.has(task.id) : false
                          const title = isExam ? `Study: ${exam?.title || "Exam"}` : task?.title || "Unknown task"
                          return (
                            <motion.div
                              key={item.taskId}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: ti * 0.05, duration: 0.2 }}
                              className={cn(
                                "rounded-xl border transition-all",
                                isCompleted
                                  ? "bg-success/5 border-success/20 opacity-60"
                                  : isExam
                                    ? "bg-amber-500/5 border-amber-500/20"
                                    : "bg-card border-border hover:border-border-light hover:shadow-sm"
                              )}
                            >
                              <div className="p-4">
                                <div className="flex items-start gap-3">
                                  {!isExam && task && (
                                    <button onClick={() => handleToggleDone(task)} className="mt-0.5 shrink-0 cursor-pointer">
                                      {isCompleted ? (
                                        <CheckCircle2 className="w-[18px] h-[18px] text-success" />
                                      ) : (
                                        <Circle className="w-[18px] h-[18px] text-text-secondary/30 hover:text-primary-light transition-colors" />
                                      )}
                                    </button>
                                  )}
                                  {isExam && (
                                    <div className="mt-0.5 shrink-0 w-[18px] h-[18px] rounded-full bg-amber-500/20 flex items-center justify-center">
                                      <CalendarDays className="w-3 h-3 text-amber-500" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <h4 className={cn("text-sm font-semibold leading-snug", isCompleted ? "line-through text-text-secondary/50" : isExam ? "text-amber-400" : "text-text")}>
                                      {title}
                                    </h4>
                                    {isExam && exam && (
                                      <p className="text-xs text-amber-400/60 mt-1">
                                        {exam.exam_date} · {exam.readiness_level} readiness{exam.target_score ? ` · target: ${exam.target_score}` : ""}
                                      </p>
                                    )}
                                    {!isExam && task?.description && (
                                      <p className="text-xs text-text-secondary/70 mt-1.5 line-clamp-2 leading-relaxed">
                                        {task.description}
                                      </p>
                                    )}
                                  </div>
                                  <Badge variant="neutral" className="shrink-0 text-tiny gap-1.5 tabular-nums">
                                    <Clock className="w-3.5 h-3.5" />
                                    {item.estimatedMinutes}m
                                  </Badge>
                                </div>

                                {!isExam && task && (
                                  <div className="flex items-center gap-2.5 flex-wrap mt-3 pl-[34px]">
                                    <Badge className={cn("text-tiny capitalize", priorityColors[task.priority])}>
                                      {task.priority}
                                    </Badge>
                                    {task.tags && task.tags.length > 0 && task.tags.slice(0, 3).map((tag) => (
                                      <Badge key={tag} variant="neutral" className="text-tiny">
                                        {tag}
                                      </Badge>
                                    ))}
                                    {task.due_date && (
                                      <span className="inline-flex items-center gap-1.5 text-tiny text-text-secondary">
                                        <CalendarDays className="w-3.5 h-3.5" />
                                        {new Date(task.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {item.note && (
                                  <p className="text-xs text-text-tertiary italic mt-2 pl-[34px]">
                                    {item.note}
                                  </p>
                                )}
                              </div>
                            </motion.div>
                          )
                        })
                      )}
                    </div>

                    {/* AI Reasoning */}
                    {block.reasoning && (
                      <div className="mt-5 pt-5 border-t border-border/10">
                        <p className="text-tiny text-text-tertiary italic leading-relaxed flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary-light" />
                          {block.reasoning}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })}

            <p className="text-xs text-text-secondary/60 text-center">
              Check off tasks as you complete them
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="timeline"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
          >
            <div className="relative space-y-8">
              {plannedBlocks.map((block, bi) => (
                <div key={bi} className="relative pl-8">
                  {bi < plannedBlocks.length - 1 && (
                    <div className="absolute left-[7px] top-3 bottom-0 w-px bg-border" />
                  )}
                  <div className="absolute left-0 top-1.5 w-[15px] h-[15px] rounded-full bg-card border-2 border-primary-light flex items-center justify-center">
                    <div className="w-[5px] h-[5px] rounded-full bg-primary-light" />
                  </div>
                  <div className="mb-2">
                    <p className="text-sm font-medium text-text">{block.label}</p>
                    <p className="text-xs text-text-secondary">{block.range}</p>
                  </div>
                  <div className="space-y-2">
                    {block.tasks.length === 0 ? (
                      <p className="text-xs text-text-secondary/40 italic py-1">Free time</p>
                    ) : (
                      block.tasks.map((task) => {
                        const isCompleted = completedIds.has(task.id)
                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all",
                              isCompleted
                                ? "bg-success/5 border-success/20 opacity-60"
                                : "bg-card/50 border-border hover:bg-card"
                            )}
                          >
                            <button onClick={() => handleToggleDone(task)} className="shrink-0 cursor-pointer">
                              {isCompleted ? (
                                <CheckCircle2 className="w-4 h-4 text-success" />
                              ) : (
                                <Circle className="w-4 h-4 text-text-secondary/30 hover:text-primary-light transition-colors" />
                              )}
                            </button>
                            <p className={cn("flex-1 text-sm min-w-0 truncate", isCompleted ? "line-through text-text-secondary/50" : "text-text")}>
                              {task.title}
                            </p>
                            <Badge className={cn("shrink-0", priorityColors[task.priority])}>
                              {task.priority}
                            </Badge>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-text-secondary/60 text-center mt-8">
              Check off tasks as you complete them
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
