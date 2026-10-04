"use client"

import { useState } from "react"
import Link from "next/link"
import { Circle, CheckCircle2, ArrowRight, Plus, Clock, ListTodo, Loader2, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useCreateTask, useToggleTask } from "@/lib/query/hooks"
import type { TaskData, AssignmentData } from "@/lib/dashboard/queries"

const priorityConfig: Record<string, { color: "danger" | "warning" | "info"; label: string }> = {
  urgent: { color: "danger", label: "Urgent" },
  high: { color: "danger", label: "High" },
  medium: { color: "warning", label: "Medium" },
  low: { color: "info", label: "Low" },
}

const statusConfig: Record<string, { color: "danger" | "warning" | "info" | "neutral" | "success"; label: string }> = {
  todo: { color: "neutral", label: "Pending" },
  in_progress: { color: "info", label: "In Progress" },
  done: { color: "success", label: "Completed" },
}

// ponytail: heuristic category — tags[0] academic-ish OR has project → Academic
function taskCategory(t: TaskData): "academic" | "personal" {
  if (t.project_id) return "academic"
  const tag = (t.tags?.[0] || "").toLowerCase()
  return /academic|study|uni|course|lecture|class|exam/.test(tag) ? "academic" : "personal"
}

function TaskRow({ task, isAssignment }: { task: TaskData; isAssignment?: boolean }) {
  const toggleTask = useToggleTask()
  const checked = task.status === "done"
  const status = statusConfig[task.status]
  const prio = priorityConfig[task.priority]
  const cat = isAssignment ? "academic" : taskCategory(task)

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-5 py-2 hover:bg-white/[0.02] transition-colors group",
        checked && "opacity-40"
      )}
    >
      {!isAssignment ? (
        <button onClick={() => toggleTask.mutate({ taskId: task.id, currentStatus: task.status })} className="cursor-pointer shrink-0">
          {checked ? (
            <CheckCircle2 className="w-[18px] h-[18px] text-primary-light" />
          ) : (
            <Circle className="w-[18px] h-[18px] text-text-tertiary/30 group-hover:text-text-tertiary/50 transition-colors" />
          )}
        </button>
      ) : (
        <div className="w-[18px] h-[18px] shrink-0 flex items-center justify-center">
          <BookOpen className="w-3.5 h-3.5 text-success" />
        </div>
      )}
      <span
        className={cn(
          "flex-1 text-sm min-w-0 truncate",
          checked ? "text-text-secondary line-through" : "text-text"
        )}
      >
        {task.title}
      </span>
      <span className="text-tiny text-text-tertiary/70 shrink-0 hidden sm:inline capitalize">
        {cat}
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        {task.due_date && (
          <span className="text-tiny text-text-tertiary flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(task.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
        {status && !checked && (
          <Badge variant={status.color} className="shrink-0 text-tiny px-1.5 py-0">
            {status.label}
          </Badge>
        )}
        {prio && task.priority !== "medium" && (
          <Badge variant={prio.color} className="shrink-0 text-tiny px-1.5 py-0">
            {prio.label}
          </Badge>
        )}
      </div>
    </div>
  )
}

const FILTERS = ["All", "Academic", "Personal"] as const
type Filter = (typeof FILTERS)[number]

function matchesFilter(task: TaskData, filter: Filter): boolean {
  if (filter === "All") return true
  const cat = taskCategory(task)
  return filter === "Academic" ? cat === "academic" : cat === "personal"
}

interface TaskOverviewProps {
  todayTasks: TaskData[]
  upcomingTasks: TaskData[]
  completedTasks: TaskData[]
  assignments: AssignmentData[]
  allTasks: TaskData[]
}

export function TaskOverview({ todayTasks, upcomingTasks, completedTasks, assignments, allTasks }: TaskOverviewProps) {
  const [newTitle, setNewTitle] = useState("")
  const [filter, setFilter] = useState<Filter>("All")
  const createTask = useCreateTask()

  const handleQuickAdd = () => {
    if (!newTitle.trim() || createTask.isPending) return
    const formData = new FormData()
    formData.append("title", newTitle.trim())
    formData.append("priority", "medium")
    createTask.mutate(formData, {
      onSuccess: () => setNewTitle(""),
    })
  }

  const due = (t: TaskData) => (t.due_date ? new Date(t.due_date).getTime() : Number.MAX_SAFE_INTEGER)

  // Union: not-done tasks with due today or upcoming, sorted by due, filtered by category
  const openTasks = allTasks
    .filter((t) => t.status !== "done" && t.due_date)
    .sort((a, b) => due(a) - due(b))

  const filteredOpen = openTasks.filter((t) => matchesFilter(t, filter)).slice(0, 8)
  const filteredCompleted = completedTasks.filter((t) => matchesFilter(t, filter)).slice(0, 3)

  const upcomingAssignments = assignments
    .filter((a) => a.due_date && new Date(a.due_date) > new Date())
    .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
    .slice(0, 5)
    .filter((a) => filter === "All" || filter === "Academic")

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
        <h2 className="text-section-title text-text">Upcoming Tasks</h2>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 bg-border/30 rounded-lg p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-2.5 h-6 rounded-md text-tiny font-medium transition-all duration-150 cursor-pointer",
                  filter === f
                    ? "bg-card text-text shadow-sm"
                    : "text-text-tertiary hover:text-text-secondary"
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <Link
            href="/tasks"
            className="flex items-center gap-1.5 text-xs text-text-tertiary hover:text-text transition-colors font-medium"
          >
            View all
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Quick add */}
      <Card className="flex items-center gap-2 p-2 mb-3 shadow-sm">
        {createTask.isPending ? (
          <Loader2 className="w-4 h-4 text-primary-light animate-spin shrink-0" />
        ) : (
          <Plus className="w-4 h-4 text-text-tertiary shrink-0" />
        )}
        <input
          type="text"
          placeholder="Add a task..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && newTitle.trim()) {
              handleQuickAdd()
            }
          }}
          className="flex-1 bg-transparent text-sm text-text placeholder:text-text-tertiary/30 focus:outline-none"
        />
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-border/40 text-tiny text-text-tertiary font-mono">
          ↵
        </kbd>
      </Card>

      {/* Open tasks */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-border/40">
          <h3 className="text-sm font-medium text-text">Open</h3>
          <span className="text-xs text-text-tertiary tabular-nums">
            {openTasks.filter((t) => matchesFilter(t, filter)).length}
          </span>
        </div>
        {filteredOpen.length === 0 && upcomingAssignments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-text-tertiary px-5">
            <ListTodo className="w-6 h-6 mb-2 opacity-20" />
            <p className="text-sm font-medium text-text-secondary">No {filter.toLowerCase()} tasks</p>
            <p className="text-xs text-text-tertiary mt-0.5">Add a task above to get started</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {filteredOpen.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
            {upcomingAssignments.map((a) => (
              <TaskRow
                key={`asgn-${a.id}`}
                isAssignment
                task={{
                  id: a.id,
                  title: a.title,
                  due_date: a.due_date,
                  status: a.status === "done" ? "done" : "todo",
                  priority: "medium",
                  end_time: null,
                  color: null,
                  tags: [],
                  project_id: null,
                }}
              />
            ))}
          </div>
        )}
      </Card>

      {filteredCompleted.length > 0 && (
        <Card className="overflow-hidden p-0 mt-2">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-border/40">
            <h3 className="text-sm font-medium text-text">Completed</h3>
            <span className="text-xs text-text-tertiary tabular-nums">{filteredCompleted.length}</span>
          </div>
          <div className="divide-y divide-border/40">
            {filteredCompleted.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </div>
        </Card>
      )}
    </section>
  )
}
