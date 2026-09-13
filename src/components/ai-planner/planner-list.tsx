"use client"

import { useState, useMemo, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence, Reorder } from "framer-motion"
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
  BookOpen,
  Target,
  GripVertical,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/ui/page-header"
import { toggleTaskDone } from "@/components/ai-planner/planner-actions"
import { generatePlan } from "@/lib/ai/generate-plan"
import { cn, formatDateKey } from "@/lib/utils"
import type { TaskRow } from "@/lib/tasks/queries"
import type { AIBlock } from "@/lib/ai/generate-plan"
import type { ExamWithSubject, AssignmentWithSubject } from "@/lib/academic/queries"
import type { StudyGoal } from "@/types/database"
import type { ManualScheduleBlock, DailyPlanItem } from "@/lib/academic/actions"
import type { ClassScheduleWithSubject } from "@/lib/academic/schedule-types"

// ponytail: Supabase persistence, keyed per day — resets at midnight automatically
function todayKey() {
  return formatDateKey()
}

async function loadPlan(): Promise<{
  selectedIds: string[]
  aiSchedule: AIBlock[] | null
  manualSchedule: ManualScheduleBlock[] | null
  completedIds: string[]
} | null> {
  try {
    const { getDailyPlan } = await import("@/lib/academic/actions")
    const data = await getDailyPlan(todayKey())
    if (!data) return null
    return {
      selectedIds: data.selectedIds,
      aiSchedule: data.aiSchedule as AIBlock[] | null,
      manualSchedule: (data.manualSchedule as ManualScheduleBlock[]) || null,
      completedIds: data.completedIds,
    }
  } catch { return null }
}

async function savePlan(data: {
  selectedIds: string[]
  aiSchedule: AIBlock[] | null
  manualSchedule: ManualScheduleBlock[] | null
  completedIds: string[]
}) {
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

const blockIcons: Record<string, React.ElementType> = {
  Morning: Sunrise,
  Afternoon: Sun,
  Evening: Moon,
}

const blockColorClasses: Record<string, string> = {
  Morning: "text-warning",
  Afternoon: "text-amber-400",
  Evening: "text-blue-400",
}

function getItemTitle(id: string, pendingTasks: TaskRow[], exams: ExamWithSubject[], pendingAssignments: AssignmentWithSubject[], studyGoals: StudyGoal[]): string {
  if (id.startsWith("exam:")) {
    const examId = id.replace("exam:", "")
    return `Study: ${exams.find((e) => e.id === examId)?.title || "Exam"}`
  }
  if (id.startsWith("assignment:")) {
    const aId = id.replace("assignment:", "")
    return pendingAssignments.find((a) => a.id === aId)?.title || "Assignment"
  }
  if (id.startsWith("goal:")) {
    const gId = id.replace("goal:", "")
    return studyGoals.find((g) => g.id === gId)?.title || "Study Goal"
  }
  return pendingTasks.find((t) => t.id === id)?.title || "Unknown"
}

function getItemType(id: string): DailyPlanItem["type"] {
  if (id.startsWith("exam:")) return "exam"
  if (id.startsWith("assignment:")) return "assignment"
  if (id.startsWith("goal:")) return "goal"
  return "task"
}

function getItemColorClass(id: string): string {
  if (id.startsWith("exam:")) return "bg-amber-500/10 border-amber-500/20 text-amber-400"
  if (id.startsWith("assignment:")) return "bg-success/10 border-success/20 text-success"
  if (id.startsWith("goal:")) return "bg-info/10 border-info/20 text-info"
  return "bg-card border-border text-text"
}

interface PlannerListProps {
  tasks: TaskRow[]
  exams: ExamWithSubject[]
  assignments: AssignmentWithSubject[]
  studyGoals: StudyGoal[]
}

export function PlannerList({ tasks, exams, assignments, studyGoals }: PlannerListProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isPlanned, setIsPlanned] = useState(false)
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiSchedule, setAiSchedule] = useState<AIBlock[] | null>(null)
  const [todayDisplay, setTodayDisplay] = useState("")
  const [manualSchedule, setManualSchedule] = useState<ManualScheduleBlock[]>([])
  const [editingBlock, setEditingBlock] = useState<string | null>(null)
  const [classSchedule, setClassSchedule] = useState<ClassScheduleWithSubject[]>([])

  useEffect(() => {
    setTodayDisplay(new Date().toLocaleDateString("en-US", {
      weekday: "long", day: "numeric", month: "long",
    }))
  }, [])

  // Load plan and class schedule from Supabase on mount
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    fetch("/api/academic/schedule").then((r) => r.json()).then((d) => setClassSchedule(d.schedule ?? [])).catch(() => {})
    loadPlan().then((saved) => {
      if (saved) {
        if (saved.selectedIds.length > 0) setSelectedIds(new Set(saved.selectedIds))
        if (saved.aiSchedule) {
          setAiSchedule(saved.aiSchedule as AIBlock[])
          setIsPlanned(true)
        }
        if (saved.manualSchedule && saved.manualSchedule.length > 0) {
          setManualSchedule(saved.manualSchedule)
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
        manualSchedule,
        completedIds: [...completedIds],
      })
    }, 500)
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
  }, [selectedIds, aiSchedule, manualSchedule, completedIds, loaded])

  const blockMeta = useMemo(() => new Map(timeBlocks.map((b) => [b.label, b.range])), [])

  const pendingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== "done")
        .sort((a, b) => (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99)),
    [tasks]
  )

  const pendingAssignments = useMemo(
    () => assignments.filter((a) => a.status !== "done"),
    [assignments]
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
    setAiSchedule(null)
    setManualSchedule(timeBlocks.map((b) => ({ block: b.label as ManualScheduleBlock["block"], items: [] })))
    setIsPlanned(true)
  }

  const handleAIPlan = async () => {
    if (selectedIds.size === 0) return
    setAiLoading(true)
    setAiError(null)
    setAiSchedule(null)
    setManualSchedule([])

    const selectedTaskItems = pendingTasks.filter((t) => selectedIds.has(t.id))
    const selectedAssignmentItems = pendingAssignments.filter((a) => selectedIds.has(`assignment:${a.id}`))
    const selectedGoalItems = studyGoals.filter((g) => selectedIds.has(`goal:${g.id}`))
    const allExams = exams

    if (selectedTaskItems.length === 0 && selectedAssignmentItems.length === 0 && selectedGoalItems.length === 0 && allExams.length === 0) {
      setAiLoading(false)
      return
    }

    const result = await generatePlan(
      selectedTaskItems.map((t) => ({ id: t.id, title: t.title, priority: t.priority, due_date: t.due_date, description: t.description })),
      allExams.map((e) => ({ id: e.id, title: e.title, exam_date: e.exam_date, subject_name: e.subject?.name || null, readiness_level: e.readiness_level, target_score: e.target_score })),
      selectedAssignmentItems.map((a) => ({ id: a.id, title: a.title, due_date: a.due_date, subject_name: a.subject?.name || null, priority: a.priority })),
      selectedGoalItems.map((g) => ({ id: g.id, title: g.title, target_date: g.target_date || null, subject_name: null })),
      classSchedule.map((c) => ({ subject: c.subject?.name || "Class", day_of_week: c.day_of_week, start_time: c.start_time, end_time: c.end_time, room: c.room || undefined }))
    )
    setAiLoading(false)
    if (result.error) {
      setAiError(result.error)
      return
    }
    setAiSchedule(result.schedule!)
    setIsPlanned(true)
  }

  const handleToggleDone = (taskId: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })
  }

  const handleReset = () => {
    setSelectedIds(new Set())
    setIsPlanned(false)
    setCompletedIds(new Set())
    setAiSchedule(null)
    setAiError(null)
    setManualSchedule([])
    setEditingBlock(null)
  }

  // Manual schedule handlers
  const handleAssignToBlock = useCallback((blockLabel: string, itemId: string) => {
    setManualSchedule((prev) =>
      prev.map((b) =>
        b.block === blockLabel
          ? { ...b, items: [...b.items, { id: itemId, title: getItemTitle(itemId, pendingTasks, exams, pendingAssignments, studyGoals), type: getItemType(itemId) }] }
          : b
      )
    )
  }, [pendingTasks, exams, pendingAssignments, studyGoals])

  const handleRemoveFromBlock = useCallback((blockLabel: string, itemId: string) => {
    setManualSchedule((prev) =>
      prev.map((b) =>
        b.block === blockLabel
          ? { ...b, items: b.items.filter((i) => i.id !== itemId) }
          : b
      )
    )
  }, [])

  const handleReorderBlock = useCallback((blockLabel: string, newItems: DailyPlanItem[]) => {
    setManualSchedule((prev) =>
      prev.map((b) =>
        b.block === blockLabel ? { ...b, items: newItems } : b
      )
    )
  }, [])

  const handleDurationChange = useCallback((blockLabel: string, itemId: string, minutes: number) => {
    setManualSchedule((prev) =>
      prev.map((b) =>
        b.block === blockLabel
          ? { ...b, items: b.items.map((i) => i.id === itemId ? { ...i, estimatedMinutes: minutes } : i) }
          : b
      )
    )
  }, [])

  const totalSelected = selectedIds.size

  // Compute assigned IDs for manual view
  const assignedIds = useMemo(
    () => new Set(manualSchedule.flatMap((b) => b.items.map((i) => i.id))),
    [manualSchedule]
  )

  // Available items for BlockEditor
  const availableItems = useMemo(() => {
    const items: { id: string; title: string; type: DailyPlanItem["type"]; subtitle?: string; badge?: string }[] = []
    for (const t of pendingTasks) {
      if (!assignedIds.has(t.id)) {
        items.push({ id: t.id, title: t.title, type: "task", badge: t.priority })
      }
    }
    for (const a of pendingAssignments) {
      const aid = `assignment:${a.id}`
      if (!assignedIds.has(aid)) {
        items.push({ id: aid, title: a.title, type: "assignment", subtitle: a.subject?.name || undefined, badge: a.priority })
      }
    }
    for (const g of studyGoals) {
      const gid = `goal:${g.id}`
      if (!assignedIds.has(gid)) {
        items.push({ id: gid, title: g.title, type: "goal" })
      }
    }
    for (const e of exams) {
      const eid = `exam:${e.id}`
      if (!assignedIds.has(eid)) {
        items.push({ id: eid, title: e.title, type: "exam", subtitle: e.subject?.name || undefined, badge: e.readiness_level })
      }
    }
    return items
  }, [pendingTasks, pendingAssignments, studyGoals, exams, assignedIds])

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
                <p className="text-lg font-semibold text-text tabular-nums">{pendingTasks.length + pendingAssignments.length + studyGoals.length}</p>
              </div>
              <div className="rounded-lg bg-card border border-border px-5 py-4">
                <p className="text-xs text-text-secondary mb-1">Selected</p>
                <p className="text-lg font-semibold text-text tabular-nums">{totalSelected}</p>
              </div>
            </div>

            {/* ─── Tasks Section ─── */}
            <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
              Tasks
            </p>

            <div className="rounded-lg bg-card border border-border overflow-hidden">
              {pendingTasks.length === 0 && (
                <div className="flex flex-col items-center justify-center py-8 text-text-secondary px-5">
                  <ListTodo className="w-6 h-6 mb-2 opacity-30" />
                  <p className="text-sm">No pending tasks</p>
                </div>
              )}

              <div className="divide-y divide-border/50 overflow-hidden rounded-lg">
                {pendingTasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => toggleSelect(task.id)}
                  className={cn(
                    "flex items-center gap-3 w-full px-4 py-3 text-left transition-colors cursor-pointer",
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

            {/* ─── Assignments Section ─── */}
            {pendingAssignments.length > 0 && (
              <>
                <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
                  Assignments
                </p>
                <div className="rounded-lg bg-card border border-border overflow-hidden">
                  <div className="divide-y divide-border/50 overflow-hidden rounded-lg">
                    {pendingAssignments.map((a) => (
                    <button
                      key={`assignment:${a.id}`}
                      onClick={() => toggleSelect(`assignment:${a.id}`)}
                      className={cn(
                        "flex items-center gap-3 w-full px-4 py-3 text-left transition-colors cursor-pointer",
                        selectedIds.has(`assignment:${a.id}`) ? "bg-success/5" : "hover:bg-border/20"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                          selectedIds.has(`assignment:${a.id}`)
                            ? "border-success bg-success"
                            : "border-border"
                        )}
                      >
                        {selectedIds.has(`assignment:${a.id}`) && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <p className={cn("text-sm", selectedIds.has(`assignment:${a.id}`) ? "text-text font-medium" : "text-text-secondary")}>
                          {a.title}
                        </p>
                        {a.subject && (
                          <p className="text-tiny text-text-tertiary mt-0.5">{a.subject.name}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {a.due_date && (
                          <span className="text-tiny text-text-tertiary flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" />
                            {new Date(a.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </span>
                        )}
                        <Badge className={cn("shrink-0", priorityColors[a.priority])}>
                          {a.priority}
                        </Badge>
                      </div>
                    </button>
                  ))}
                  </div>
                </div>
              </>
            )}

            {/* ─── Study Goals Section ─── */}
            {studyGoals.length > 0 && (
              <>
                <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
                  Study Goals
                </p>
                <div className="rounded-lg bg-card border border-border overflow-hidden">
                  <div className="divide-y divide-border/50 overflow-hidden rounded-lg">
                    {studyGoals.map((g) => (
                    <button
                      key={`goal:${g.id}`}
                      onClick={() => toggleSelect(`goal:${g.id}`)}
                      className={cn(
                        "flex items-center gap-3 w-full px-4 py-3 text-left transition-colors cursor-pointer",
                        selectedIds.has(`goal:${g.id}`) ? "bg-info/5" : "hover:bg-border/20"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                          selectedIds.has(`goal:${g.id}`)
                            ? "border-info bg-info"
                            : "border-border"
                        )}
                      >
                        {selectedIds.has(`goal:${g.id}`) && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <p className={cn("text-sm", selectedIds.has(`goal:${g.id}`) ? "text-text font-medium" : "text-text-secondary")}>
                          {g.title}
                        </p>
                      </div>

                      {g.target_date && (
                        <span className="text-tiny text-text-tertiary flex items-center gap-1 shrink-0">
                          <Target className="w-3 h-3" />
                          {new Date(g.target_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      )}
                    </button>
                  ))}
                  </div>
                </div>
              </>
            )}

            {aiError && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-danger/10 border border-danger/20 text-xs text-danger">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {aiError}
              </div>
            )}

            <div className="flex items-center gap-3 mt-2">
              <Button
                onClick={handleAIPlan}
                variant="primary"
                disabled={totalSelected === 0 || aiLoading}
                className="gap-2 flex-1"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {aiLoading ? "Generating..." : "AI Generate"}
              </Button>
              <Button
                onClick={handlePlanDay}
                variant="secondary"
                disabled={totalSelected === 0}
                className="gap-2"
              >
                <CalendarDays className="w-4 h-4" />
                Manual ({totalSelected})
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
                          {block.items.length} item{block.items.length !== 1 ? "s" : ""}
                        </Badge>
                        {totalMinutes > 0 && (
                          <span className="inline-flex items-center gap-1.5 text-tiny text-text-tertiary tabular-nums">
                            <Clock className="w-3.5 h-3.5" />
                            {totalMinutes}m
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Items */}
                    <div className="space-y-3">
                      {block.items.length === 0 ? (
                        <p className="text-sm text-text-secondary/40 italic py-4 text-center">Free time, take a break</p>
                      ) : (
                        block.items.map((item, ti) => {
                          const isExam = item.taskId.startsWith("exam:")
                          const isAssignment = item.taskId.startsWith("assignment:")
                          const isGoal = item.taskId.startsWith("goal:")
                          const isTask = !isExam && !isAssignment && !isGoal

                          const task = isTask ? pendingTasks.find((t) => t.id === item.taskId) : null
                          const examId = isExam ? item.taskId.replace("exam:", "") : null
                          const exam = examId ? exams.find((e) => e.id === examId) : null
                          const assignmentId = isAssignment ? item.taskId.replace("assignment:", "") : null
                          const assignment = assignmentId ? pendingAssignments.find((a) => a.id === assignmentId) : null
                          const goalId = isGoal ? item.taskId.replace("goal:", "") : null
                          const goal = goalId ? studyGoals.find((g) => g.id === goalId) : null

                          const isCompleted = completedIds.has(item.taskId)
                          const title = isExam
                            ? `Study: ${exam?.title || "Exam"}`
                            : isAssignment
                              ? assignment?.title || "Assignment"
                              : isGoal
                                ? goal?.title || "Study Goal"
                                : task?.title || "Unknown task"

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
                                    : isAssignment
                                      ? "bg-success/5 border-success/20"
                                      : isGoal
                                        ? "bg-info/5 border-info/20"
                                        : "bg-card border-border hover:border-border-light hover:shadow-sm"
                              )}
                            >
                              <div className="p-4">
                                <div className="flex items-start gap-3">
                                  {isTask && task && (
                                    <button onClick={() => handleToggleDone(item.taskId)} className="mt-0.5 shrink-0 cursor-pointer">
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
                                  {isAssignment && (
                                    <div className="mt-0.5 shrink-0 w-[18px] h-[18px] rounded-full bg-success/20 flex items-center justify-center">
                                      <BookOpen className="w-3 h-3 text-success" />
                                    </div>
                                  )}
                                  {isGoal && (
                                    <div className="mt-0.5 shrink-0 w-[18px] h-[18px] rounded-full bg-info/20 flex items-center justify-center">
                                      <Target className="w-3 h-3 text-info" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <h4 className={cn("text-sm font-semibold leading-snug",
                                      isCompleted ? "line-through text-text-secondary/50"
                                        : isExam ? "text-amber-400"
                                          : isAssignment ? "text-success"
                                            : isGoal ? "text-info"
                                              : "text-text"
                                    )}>
                                      {title}
                                    </h4>
                                    {isExam && exam && (
                                      <p className="text-xs text-amber-400/60 mt-1">
                                        {exam.exam_date} · {exam.readiness_level} readiness{exam.target_score ? ` · target: ${exam.target_score}` : ""}
                                      </p>
                                    )}
                                    {isAssignment && assignment && (
                                      <p className="text-xs text-success/60 mt-1">
                                        {assignment.due_date ? new Date(assignment.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "No due date"}
                                        {assignment.subject ? ` · ${assignment.subject.name}` : ""}
                                      </p>
                                    )}
                                    {isGoal && goal && (
                                      <p className="text-xs text-info/60 mt-1">
                                        {goal.target_date ? `Target: ${new Date(goal.target_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Ongoing"}
                                      </p>
                                    )}
                                    {!isExam && !isAssignment && !isGoal && task?.description && (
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

                                {isTask && task && (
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
              Check off items as you complete them
            </p>
          </motion.div>
        ) : (
          /* ─── Manual Timeline ─── */
          <motion.div
            key="manual-timeline"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
          >
            <div className="relative space-y-8">
              {timeBlocks.map((block, bi) => {
                const BlockIcon = blockIcons[block.label]
                const blockData = manualSchedule.find((b) => b.block === block.label)
                const itemCount = blockData?.items.length || 0
                const totalMinutes = blockData?.items.reduce((s, i) => s + (i.estimatedMinutes || 0), 0) || 0

                return (
                  <div key={bi} className="relative pl-8">
                    {bi < timeBlocks.length - 1 && (
                      <div className="absolute left-[7px] top-3 bottom-0 w-px bg-border" />
                    )}
                    <div className="absolute left-0 top-1.5 w-[15px] h-[15px] rounded-full bg-card border-2 border-primary-light flex items-center justify-center">
                      <div className="w-[5px] h-[5px] rounded-full bg-primary-light" />
                    </div>

                    <button
                      onClick={() => setEditingBlock(block.label)}
                      className="w-full text-left rounded-xl border border-border/30 hover:border-primary-light/30 hover:bg-card/50 transition-all p-4 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center group-hover:scale-110 transition-transform">
                            <BlockIcon className={cn("w-4 h-4", blockColorClasses[block.label])} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-text">{block.label}</p>
                            <p className="text-xs text-text-secondary">{block.range}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {totalMinutes > 0 && (
                            <span className="inline-flex items-center gap-1 text-tiny text-text-tertiary tabular-nums">
                              <Clock className="w-3 h-3" />
                              {totalMinutes}m
                            </span>
                          )}
                          <Badge variant="neutral" className="text-tiny tabular-nums">
                            {itemCount}
                          </Badge>
                        </div>
                      </div>

                      {itemCount === 0 ? (
                        <p className="text-xs text-text-secondary/40 italic mt-1">Tap to add items...</p>
                      ) : (
                        <div className="space-y-1.5 mt-3">
                          {blockData?.items.slice(0, 3).map((item) => (
                            <div
                              key={item.id}
                              className={cn(
                                "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs",
                                getItemColorClass(item.id)
                              )}
                            >
                              <span className="truncate flex-1">{item.title}</span>
                              {item.estimatedMinutes && (
                                <span className="text-text-tertiary tabular-nums shrink-0">{item.estimatedMinutes}m</span>
                              )}
                            </div>
                          ))}
                          {itemCount > 3 && (
                            <p className="text-tiny text-text-tertiary">+{itemCount - 3} more</p>
                          )}
                        </div>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>

            <p className="text-xs text-text-secondary/60 text-center mt-6">
              Tap a time block to assign items
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Block Editor Overlay ─── */}
      <AnimatePresence>
        {editingBlock && (
          <BlockEditor
            blockLabel={editingBlock}
            range={blockMeta.get(editingBlock) || ""}
            items={manualSchedule.find((b) => b.block === editingBlock)?.items || []}
            available={availableItems}
            onAssign={(itemId) => handleAssignToBlock(editingBlock, itemId)}
            onRemove={(itemId) => handleRemoveFromBlock(editingBlock, itemId)}
            onReorder={(newItems) => handleReorderBlock(editingBlock, newItems)}
            onDurationChange={(itemId, minutes) => handleDurationChange(editingBlock, itemId, minutes)}
            onClose={() => setEditingBlock(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Block Editor Overlay ──────────────────────────────────────────────

interface BlockEditorProps {
  blockLabel: string
  range: string
  items: DailyPlanItem[]
  available: { id: string; title: string; type: DailyPlanItem["type"]; subtitle?: string; badge?: string }[]
  onAssign: (itemId: string) => void
  onRemove: (itemId: string) => void
  onReorder: (newItems: DailyPlanItem[]) => void
  onDurationChange: (itemId: string, minutes: number) => void
  onClose: () => void
}

function BlockEditor({ blockLabel, range, items, available, onAssign, onRemove, onReorder, onDurationChange, onClose }: BlockEditorProps) {
  const BlockIcon = blockIcons[blockLabel]

  const typeIcon = (type: DailyPlanItem["type"]) => {
    switch (type) {
      case "exam": return <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
      case "assignment": return <BookOpen className="w-3.5 h-3.5 text-success" />
      case "goal": return <Target className="w-3.5 h-3.5 text-info" />
      default: return <ListTodo className="w-3.5 h-3.5 text-text-secondary" />
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-background/95 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center">
              <BlockIcon className={cn("w-4 h-4", blockColorClasses[blockLabel])} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text">{blockLabel}</h2>
              <p className="text-xs text-text-secondary">{range}</p>
            </div>
          </div>
        </div>
        <Button onClick={onClose} variant="primary" size="sm">
          Done
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Assigned Items */}
        <div>
          <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold mb-3">
            Assigned ({items.length})
          </p>
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/50 p-8 text-center">
              <p className="text-sm text-text-secondary/40">No items assigned yet</p>
              <p className="text-xs text-text-secondary/30 mt-1">Tap items below to add them</p>
            </div>
          ) : (
            <Reorder.Group axis="y" values={items} onReorder={onReorder} className="space-y-2">
              {items.map((item) => (
                <Reorder.Item key={item.id} value={item} className="cursor-grab active:cursor-grabbing">
                  <div className={cn(
                    "flex items-center gap-3 rounded-xl border p-3 transition-all",
                    getItemColorClass(item.id)
                  )}>
                    <GripVertical className="w-4 h-4 text-text-tertiary shrink-0" />
                    {typeIcon(item.type)}
                    <span className="text-sm font-medium truncate flex-1">{item.title}</span>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      step={5}
                      value={item.estimatedMinutes || ""}
                      onChange={(e) => onDurationChange(item.id, parseInt(e.target.value) || 0)}
                      placeholder="--"
                      className="w-14 text-xs text-center bg-transparent border border-border/30 rounded-md px-1 py-1 text-text tabular-nums focus:outline-none focus:border-primary-light/50"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <span className="text-tiny text-text-tertiary">min</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); onRemove(item.id) }}
                      className="p-1 rounded-md hover:bg-danger/10 text-text-tertiary hover:text-danger transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
        </div>

        {/* Available Items */}
        <div>
          <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold mb-3">
            Available ({available.length})
          </p>
          {available.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/50 p-8 text-center">
              <p className="text-sm text-text-secondary/40">All items assigned</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {available.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onAssign(item.id)}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl border border-border/20 hover:border-primary-light/30 hover:bg-primary-light/5 transition-all text-left cursor-pointer group"
                >
                  {typeIcon(item.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-secondary group-hover:text-text transition-colors truncate">{item.title}</p>
                    {item.subtitle && (
                      <p className="text-tiny text-text-tertiary">{item.subtitle}</p>
                    )}
                  </div>
                  {item.badge && (
                    <Badge className={cn("text-tiny shrink-0", priorityColors[item.badge] || "bg-border/20 text-text-secondary")}>
                      {item.badge}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
