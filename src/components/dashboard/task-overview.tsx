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

function TaskRow({ task, isAssignment }: { task: TaskData; isAssignment?: boolean }) {
  const toggleTask = useToggleTask()
  const checked = task.status === "done"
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
      <div className="flex items-center gap-2 shrink-0">
        {task.due_date && (
          <span className="text-tiny text-text-tertiary flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(task.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
        {task.priority && task.priority !== "low" && (
          <Badge variant={priorityConfig[task.priority]?.color || "info"} className="shrink-0 text-tiny px-1.5 py-0">
            {priorityConfig[task.priority]?.label || task.priority}
          </Badge>
        )}
      </div>
    </div>
  )
}

function TaskSection({
  title,
  count,
  tasks,
  assignments,
}: {
  title: string
  count: number
  tasks: TaskData[]
  assignments?: Array<{ id: string; title: string; due_date: string | null; subject: { name: string; color: string } | null }>
}) {
  const hasItems = tasks.length > 0 || (assignments && assignments.length > 0)
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-border/40">
        <h3 className="text-sm font-medium text-text">{title}</h3>
        <span className="text-xs text-text-tertiary tabular-nums">{count}</span>
      </div>
      {!hasItems ? (
          <div className="flex flex-col items-center justify-center py-10 text-text-tertiary px-5">
          <ListTodo className="w-6 h-6 mb-2 opacity-20" />
          <p className="text-sm font-medium text-text-secondary">No {title.toLowerCase()} tasks</p>
          <p className="text-xs text-text-tertiary mt-0.5">
            {title === "Today" ? "Add a task above to get started" : title === "Upcoming" ? "No upcoming tasks scheduled" : "No completed tasks yet"}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl">
          <div className="space-y-1 divide-y divide-border/40">
            {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
            {assignments?.map((a) => (
              <TaskRow
                key={`asgn-${a.id}`}
                isAssignment
                task={{ id: a.id, title: a.title, due_date: a.due_date, status: "todo", priority: "medium", end_time: null, color: null, tags: [], project_id: null }}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

interface TaskOverviewProps {
  todayTasks: TaskData[]
  upcomingTasks: TaskData[]
  completedTasks: TaskData[]
  assignments: AssignmentData[]
}

export function TaskOverview({ todayTasks, upcomingTasks, completedTasks, assignments }: TaskOverviewProps) {
  const [newTitle, setNewTitle] = useState("")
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

  const upcomingAssignments = assignments
    .filter((a) => a.due_date && new Date(a.due_date) > new Date())
    .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
    .slice(0, 5)

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Today&apos;s Tasks</h2>
        <Link
          href="/tasks"
          className="flex items-center gap-1.5 text-xs text-text-tertiary hover:text-text transition-colors font-medium"
        >
          View all
          <ArrowRight className="w-3 h-3" />
        </Link>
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

      <div className="space-y-2">
        <TaskSection title="Today" count={todayTasks.length} tasks={todayTasks} />
        <TaskSection
          title="Upcoming"
          count={upcomingTasks.length + upcomingAssignments.length}
          tasks={upcomingTasks.slice(0, 5)}
          assignments={upcomingAssignments}
        />
        {completedTasks.length > 0 && (
          <TaskSection title="Completed" count={completedTasks.length} tasks={completedTasks.slice(0, 3)} />
        )}
      </div>
    </section>
  )
}
