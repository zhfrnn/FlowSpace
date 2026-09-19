"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import {
  ArrowLeft, Plus, Trash2, Edit3, Circle, CheckCircle2,
  ListTodo, Calendar, Activity,
  FileText, GitBranch, Timer, Target,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useProject, useToggleTask, useDeleteTask } from "@/lib/query/hooks"
import { TaskDialog } from "@/components/tasks/task-dialog"
import type { ProjectWithProgress } from "@/lib/projects/queries"
import { cn } from "@/lib/utils"

type ProjectTask = {
  id: string
  title: string
  description?: string | null
  priority: "low" | "medium" | "high" | "urgent"
  status: string
  due_date: string | null
  tags: string[]
  created_at: string
}

const priorityBadge = {
  urgent: { label: "Urgent", variant: "danger" as const },
  high: { label: "High", variant: "danger" as const },
  medium: { label: "Medium", variant: "warning" as const },
  low: { label: "Low", variant: "info" as const },
}

const statusMeta = {
  active: { label: "Active", variant: "success" as const },
  completed: { label: "Completed", variant: "info" as const },
  archived: { label: "Archived", variant: "neutral" as const },
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

// ── ProjectDetailContent ─────────────────────────────────────────────

interface ProjectDetailContentProps {
  projectId: string
  initialData: ProjectWithProgress & { tasks: ProjectTask[] }
  projects: { id: string; name: string; color: string }[]
}

export function ProjectDetailContent({ projectId, initialData, projects }: ProjectDetailContentProps) {
  const { data } = useProject(projectId, initialData)
  const project = data ?? initialData
  const toggleMutation = useToggleTask()
  const deleteMutation = useDeleteTask()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null)

  const doneTasks = project.tasks.filter((t) => t.status === "done").length
  const pct = project.progress

  const handleToggle = useCallback((task: ProjectTask) => {
    toggleMutation.mutate({ taskId: task.id, currentStatus: task.status })
  }, [toggleMutation])

  const handleDelete = useCallback((taskId: string) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return
    deleteMutation.mutate(taskId)
  }, [deleteMutation])

  const handleEdit = useCallback((task: ProjectTask) => {
    setEditingTask(task)
    setDialogOpen(true)
  }, [])

  return (
    <div className="page-section-compact">
      {/* ─── Back ────────────────────────────────────────────────────── */}
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-text-tertiary hover:text-text transition-colors w-fit"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </Link>

      {/* ─── Header ──────────────────────────────────────────────────── */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <div
              className="w-5 h-5 rounded-full shrink-0 mt-1 ring-2 ring-border/30"
              style={{ backgroundColor: project.color }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl font-bold text-text tracking-tight">{project.name}</h1>
                <Badge variant={statusMeta[project.status].variant} className="capitalize">
                  {project.status}
                </Badge>
              </div>
              {project.description && (
                <p className="text-sm text-text-secondary mt-2 max-w-2xl leading-relaxed">
                  {project.description}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Quick Stats ─────────────────────────────────────────────── */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="rounded-xl glass border border-border/20 p-6 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5 text-primary-light" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text tabular-nums leading-none">{pct}%</p>
              <p className="text-xs text-text-tertiary mt-0.5">Progress</p>
            </div>
          </div>
          <div className="rounded-xl glass border border-border/20 p-6 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center shrink-0">
              <ListTodo className="w-5 h-5 text-info" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text tabular-nums leading-none">{project.taskCount}</p>
              <p className="text-xs text-text-tertiary mt-0.5">Total tasks</p>
            </div>
          </div>
          <div className="rounded-xl glass border border-border/20 p-6 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text tabular-nums leading-none">{doneTasks}</p>
              <p className="text-xs text-text-tertiary mt-0.5">Completed</p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Progress ────────────────────────────────────────────────── */}
      <section>
        <div className="rounded-xl glass border border-border/20 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-text-tertiary" />
              <h2 className="text-sm font-semibold text-text">Project Progress</h2>
            </div>
            <span className="text-xs font-bold tabular-nums text-text">{doneTasks}/{project.taskCount} done</span>
          </div>
          <div className="w-full h-3 rounded-full bg-border/20 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${pct}%`,
                backgroundColor: pct >= 80 ? "var(--color-primary-light)" : pct >= 50 ? "var(--color-warning)" : pct >= 25 ? "var(--color-info)" : "var(--color-text-tertiary)",
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-tiny text-text-tertiary/60">0%</span>
            <span className="text-tiny text-text-tertiary/60 tabular-nums font-medium">{pct}%</span>
            <span className="text-tiny text-text-tertiary/60">100%</span>
          </div>
        </div>
      </section>

      {/* ─── Tasks ───────────────────────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-text">Tasks</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              {doneTasks} of {project.taskCount} completed
              {project.taskCount > 0 && ` (${pct}%)`}
            </p>
          </div>
          <Button
            onClick={() => { setEditingTask(null); setDialogOpen(true) }}
            variant="primary"
            size="sm"
            className="gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </Button>
        </div>

        <div className="rounded-xl glass border border-border/20 overflow-hidden shadow-sm">
          {project.tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-text-tertiary px-6">
              <ListTodo className="w-10 h-10 mb-3 opacity-20" />
              <p className="text-sm font-medium text-text-secondary">No tasks in this project</p>
              <p className="text-xs text-text-tertiary mt-1">Create the first task to get started</p>
              <Button onClick={() => { setEditingTask(null); setDialogOpen(true) }} variant="ghost" className="text-sm text-primary-light mt-4">
                <Plus className="w-3.5 h-3.5 mr-1" />
                Create Task
              </Button>
            </div>
          )}

          <div className="divide-y divide-border/10">
            {project.tasks.map((task) => (
              <div
                key={task.id}
                className={cn(
                  "flex items-center gap-4 px-6 py-4 group hover:bg-white/[0.01] transition-colors",
                  task.status === "done" && "opacity-40"
                )}
              >
                <button onClick={() => handleToggle(task)} className="cursor-pointer shrink-0">
                  {task.status === "done" ? (
                    <CheckCircle2 className="w-[20px] h-[20px] text-primary-light" />
                  ) : (
                    <Circle className="w-[20px] h-[20px] text-text-tertiary/30 group-hover:text-text-tertiary/50 transition-colors" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      "text-sm truncate",
                      task.status === "done" ? "text-text-secondary line-through" : "text-text"
                    )}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="text-xs text-text-tertiary/60 truncate mt-0.5">{task.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {task.due_date && (
                    <span className="text-tiny text-text-tertiary flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(task.due_date)}
                    </span>
                  )}
                  <Badge variant={priorityBadge[task.priority].variant} className="text-tiny px-1.5 py-0">
                    {priorityBadge[task.priority].label}
                  </Badge>
                  <Badge variant="neutral" className="capitalize text-tiny">
                    {task.status.replace("_", " ")}
                  </Badge>
                </div>

                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => handleEdit(task)}
                    className="p-1.5 rounded-lg hover:bg-border/30 text-text-tertiary hover:text-text transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="p-1.5 rounded-lg hover:bg-danger/10 text-text-tertiary hover:text-danger transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Activity + Notes ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity */}
        <section>
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-4 h-4 text-text-tertiary" />
            <h2 className="text-lg font-semibold text-text">Recent Activity</h2>
          </div>

          <div className="rounded-xl glass border border-border/20 overflow-hidden shadow-sm">
            {project.tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-text-tertiary px-6">
                <Activity className="w-8 h-8 mb-3 opacity-20" />
                <p className="text-sm font-medium text-text-secondary">No activity yet</p>
                <p className="text-xs text-text-tertiary mt-1">Activity will appear when you work on this project</p>
              </div>
            ) : (
              <div className="divide-y divide-border/10 max-h-[300px] overflow-y-auto">
                {project.tasks.slice(0, 15).map((task) => {
                  const isDone = task.status === "done"
                  return (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 px-6 py-4 hover:bg-white/[0.01] transition-colors"
                    >
                      <div className="w-7 h-7 rounded-lg bg-border/20 flex items-center justify-center shrink-0 mt-0.5">
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-text-tertiary" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-0.5">
                        <p className="text-sm text-text leading-snug">
                          {isDone ? `Completed "${task.title}"` : `Working on "${task.title}"`}
                        </p>
                        <p className="text-xs text-text-tertiary mt-0.5">
                          {isDone ? "Task completed" : "Task in progress"}
                        </p>
                      </div>
                      <span className="text-tiny text-text-tertiary whitespace-nowrap shrink-0 font-medium pt-1">
                        {formatDate(task.created_at)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* Notes */}
        <section>
          <div className="flex items-center gap-2 mb-5">
            <div className="flex gap-2">
              <GitBranch className="w-4 h-4 text-text-tertiary" />
              <FileText className="w-4 h-4 text-text-tertiary" />
            </div>
            <h2 className="text-lg font-semibold text-text">Notes & Timeline</h2>
          </div>

          {/* Timeline */}
          <div className="rounded-xl glass border border-border/20 p-6 shadow-sm mb-6">
            <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-4">Timeline</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary-light ring-2 ring-card" />
                  <div className="w-px flex-1 bg-border/30 mt-1" />
                </div>
                <div>
                  <p className="text-sm text-text">Project created</p>
                  <p className="text-xs text-text-tertiary mt-0.5">{formatDate(project.created_at)}</p>
                </div>
              </div>

              {pct === 100 && (
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-success ring-2 ring-card" />
                    <div className="w-px flex-1 bg-border/30 mt-1" />
                  </div>
                  <div>
                    <p className="text-sm text-text">All tasks completed</p>
                    <p className="text-xs text-text-tertiary mt-0.5">Project finished</p>
                  </div>
                </div>
              )}

              {project.deadline && (
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-warning ring-2 ring-card" />
                  </div>
                  <div>
                    <p className="text-sm text-text">Deadline</p>
                    <p className="text-xs text-text-tertiary mt-0.5">{formatDate(project.deadline)}</p>
                  </div>
                </div>
              )}

              {!project.deadline && project.taskCount === 0 && (
                <p className="text-xs text-text-tertiary text-center py-2">
                  Start adding tasks to build your project timeline
                </p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="rounded-xl glass border border-border/20 p-6 shadow-sm">
            <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-4">Notes</h3>
            <p className="text-sm text-text-tertiary leading-relaxed">
              {project.description
                ? project.description
                : "Add notes and documentation for this project. They will appear here for quick reference."
              }
            </p>
            {!project.description && (
              <Button variant="ghost" size="sm" className="mt-4 text-xs text-primary-light gap-1">
                <Plus className="w-3 h-3" />
                Add Note
              </Button>
            )}
          </div>
        </section>
      </div>

      <TaskDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditingTask(null)
        }}
        task={
          editingTask
            ? {
                id: editingTask.id,
                title: editingTask.title,
                description: editingTask.description || "",
                priority: editingTask.priority,
                status: editingTask.status,
                due_date: editingTask.due_date || "",
                tags: (editingTask.tags || []).join(", "),
                project_id: projectId,
              }
            : null
        }
        projects={projects}
        defaultProjectId={projectId}
      />
    </div>
  )
}
