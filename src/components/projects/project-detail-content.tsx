"use client"

import { useState, useCallback, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft, Plus, Trash2, Edit3, Circle, CheckCircle2,
  ListTodo, Calendar, ChevronDown, Target, Link2, Flag,
  Timer, TrendingUp, Trophy, Sparkles, MessageCircle,
  FileText, Zap, TimerReset, Bot,
} from "lucide-react"
import { motion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { StatsCard } from "@/components/ui/stats-card"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import {
  useProject,
  useToggleTask,
  useDeleteTask,
  useCreateTask,
  useUpdateProject,
  useProjectMilestones,
  useProjectFocusSessions,
  useStartFocus,
  useNotes,
} from "@/lib/query/hooks"
import { useGamification } from "@/features/gamification/hooks"
import type { UserContext, ChatTask } from "@/lib/ai/chat"
import { openAiChat } from "@/lib/ai/chat-event"
import { TaskDialog } from "@/components/tasks/task-dialog"
import { ProjectDialog } from "@/components/projects/project-dialog"
import { ProjectMilestones, MilestoneSnapshot } from "@/components/projects/project-milestones"
import { XP_REWARDS } from "@/features/gamification/constants"
import type { ProjectWithProgress } from "@/lib/projects/queries"
import { cn, formatDateShort, formatDateKey } from "@/lib/utils"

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

type DetailTab = "tasks" | "milestones" | "notes" | "focus" | "ai"
type SortKey = "priority" | "due_date" | "title"

const priorityBadge = {
  urgent: { label: "Urgent", variant: "danger" as const },
  high: { label: "High", variant: "danger" as const },
  medium: { label: "Medium", variant: "warning" as const },
  low: { label: "Low", variant: "info" as const },
}

const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

const statusMeta = {
  active: { label: "Active", variant: "success" as const },
  completed: { label: "Completed", variant: "info" as const },
  archived: { label: "Archived", variant: "neutral" as const },
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr)
  d.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 86400000)
}

function formatMinutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}m`
  return m > 0 ? `${h}h ${m}m` : `${h}h`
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
  const router = useRouter()
  const toggleMutation = useToggleTask()
  const deleteMutation = useDeleteTask()
  const createMutation = useCreateTask()
  const updateProjectMutation = useUpdateProject()
  const startFocusMutation = useStartFocus()
  const { data: milestones = [] } = useProjectMilestones(projectId)
  const { data: focusSessions = [] } = useProjectFocusSessions(projectId)
  const { data: allNotes = [] } = useNotes()
  const gamification = useGamification(initialData.user_id || "")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<DetailTab>("tasks")
  const [sortBy, setSortBy] = useState<SortKey>("priority")
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [inlineTitle, setInlineTitle] = useState("")
  const [inlineDue, setInlineDue] = useState("")

  const projectNotes = useMemo(
    () => allNotes.filter((n) => n.project_id === projectId),
    [allNotes, projectId]
  )

  const doneTasks = project.tasks.filter((t) => t.status === "done").length
  const inProgressTasks = project.tasks.filter((t) => t.status === "in_progress")
  const todoTasks = project.tasks.filter((t) => t.status === "todo")
  const completedTasks = project.tasks.filter((t) => t.status === "done")
  const pct = project.progress
  const overdueCount = project.tasks.filter(
    (t) => t.status !== "done" && t.due_date && new Date(t.due_date) < new Date(new Date().toDateString())
  ).length

  const focusMinutes = focusSessions
    .filter((s) => s.is_completed)
    .reduce((sum, s) => sum + (s.actual_minutes ?? s.duration_minutes), 0)
  const focusYesterday = focusSessions
    .filter((s) => {
      if (!s.is_completed) return false
      const d = new Date(s.started_at)
      const y = new Date()
      y.setDate(y.getDate() - 1)
      return d.toDateString() === y.toDateString()
    })
    .reduce((sum, s) => sum + (s.actual_minutes ?? s.duration_minutes), 0)

  const nextMilestone =
    milestones.find((m) => m.status === "active") ||
    milestones.find((m) => m.status === "upcoming") ||
    null

  const sortTasks = useCallback((list: ProjectTask[]) => {
    return [...list].sort((a, b) => {
      if (sortBy === "priority") return (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4)
      if (sortBy === "title") return a.title.localeCompare(b.title)
      const ad = a.due_date ? new Date(a.due_date).getTime() : Infinity
      const bd = b.due_date ? new Date(b.due_date).getTime() : Infinity
      return ad - bd
    })
  }, [sortBy])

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

  const handleInlineAdd = async () => {
    if (!inlineTitle.trim()) return
    const fd = new FormData()
    fd.set("title", inlineTitle.trim())
    fd.set("project_id", projectId)
    fd.set("priority", "medium")
    fd.set("status", "todo")
    if (inlineDue) fd.set("due_date", inlineDue)
    try {
      await createMutation.mutateAsync(fd)
      setInlineTitle("")
      setInlineDue("")
    } catch {
      // toast handled by mutation
    }
  }

  const handleArchive = async () => {
    if (!window.confirm("Archive this project?")) return
    const fd = new FormData()
    fd.set("name", project.name)
    fd.set("description", project.description || "")
    fd.set("color", project.color)
    fd.set("deadline", project.deadline || "")
    fd.set("status", "archived")
    try {
      await updateProjectMutation.mutateAsync({ projectId, formData: fd })
      toastOk()
    } catch {
      // ignore
    }
  }

  const toastOk = () => {
    // minimal: sonner optional; rely on invalidate for refresh
  }

  const handleStartFocus = async () => {
    const result = await startFocusMutation.mutateAsync({
      durationMinutes: 25,
      mode: "classic",
      projectId,
    })
    if (result && "sessionId" in result) {
      router.push("/focus")
    }
  }

  const projectAiDetail = (prompt?: string) => {
    const chatTasks: ChatTask[] = project.tasks.slice(0, 20).map((t) => ({
      title: t.title,
      priority: t.priority,
      status: t.status as ChatTask["status"],
      dueInfo: t.due_date
        ? `${formatDate(t.due_date)} (${daysUntil(t.due_date)}d)`
        : "no due date",
    }))
    const context: UserContext = {
      activeTasks: project.tasks.filter((t) => t.status !== "done").length,
      habitStreak: 0,
      upcomingDeadlines: project.tasks.filter((t) => t.due_date && daysUntil(t.due_date) <= 7 && t.status !== "done").length,
      focusMinutesToday: 0,
      tasks: chatTasks,
    }
    const brief = `Project context: "${project.name}" — ${project.description || "no description"}. Progress ${pct}% (${doneTasks}/${project.taskCount} tasks). Milestones: ${milestones.map((m) => `${m.title} (${m.status})`).join("; ") || "none"}.`
    return { context, brief, ...(prompt ? { prompt } : {}) }
  }

  const tabs = [
    { id: "tasks", label: "Tasks & Deliverables" },
    { id: "milestones", label: "Milestones & Timeline" },
    { id: "notes", label: "Research Notes & Docs" },
    { id: "focus", label: "Focus Log & XP" },
    { id: "ai", label: "AI Project Assistant" },
  ]

  const toggleSection = (id: string) =>
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }))

  function renderTaskRow(task: ProjectTask) {
    const isOverdue =
      task.status !== "done" &&
      task.due_date &&
      new Date(task.due_date) < new Date(new Date().toDateString())

    return (
      <div
        key={task.id}
        className={cn(
          "group flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.015] transition-colors",
          task.status === "done" && "opacity-50"
        )}
      >
        <button
          onClick={() => handleToggle(task)}
          disabled={toggleMutation.isPending && toggleMutation.variables?.taskId === task.id}
          className={cn(
            "shrink-0 cursor-pointer",
            toggleMutation.isPending && toggleMutation.variables?.taskId === task.id
              ? "opacity-40 cursor-not-allowed"
              : ""
          )}
        >
          {task.status === "done" ? (
            <CheckCircle2 className="w-5 h-5 text-primary-light" />
          ) : task.status === "in_progress" ? (
            <Circle className="w-5 h-5 text-info" />
          ) : (
            <Circle className="w-5 h-5 text-text-tertiary/30 group-hover:text-text-tertiary/50 transition-colors" />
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

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={priorityBadge[task.priority].variant} className="text-tiny">
            {priorityBadge[task.priority].label}
          </Badge>
          {task.due_date && (
            <span
              className={cn(
                "text-tiny flex items-center gap-1",
                isOverdue ? "text-danger font-medium" : "text-text-tertiary"
              )}
            >
              <Calendar className="w-3 h-3" />
              {formatDate(task.due_date)}
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => handleEdit(task)}
            className="p-1.5 rounded-md hover:bg-border/40 text-text-tertiary hover:text-text transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDelete(task.id)}
            className="p-1.5 rounded-md hover:bg-danger/10 text-text-tertiary hover:text-danger transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )
  }

  function renderTasksTab() {
    const dist = project.taskCount > 0
      ? {
          done: Math.round((doneTasks / project.taskCount) * 100),
          ip: Math.round((inProgressTasks.length / project.taskCount) * 100),
          todo: Math.round((todoTasks.length / project.taskCount) * 100),
        }
      : { done: 0, ip: 0, todo: 0 }

    const sections = [
      { id: "ip", label: "In Progress", tasks: sortTasks(inProgressTasks), iconClass: "text-info" },
      { id: "todo", label: "Upcoming / Todo", tasks: sortTasks(todoTasks), iconClass: "text-warning" },
      { id: "done", label: "Completed Tasks", tasks: sortTasks(completedTasks), iconClass: "text-success" },
    ]

    return (
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 min-w-0 space-y-6">
          {/* Sort + inline add */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs text-text-tertiary">Sort by:</span>
            <Select
              value={sortBy}
              onChange={(v) => setSortBy(v as SortKey)}
              options={[
                { value: "priority", label: "Priority" },
                { value: "due_date", label: "Due Date" },
                { value: "title", label: "Title" },
              ]}
              className="h-9 px-3 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
            />
          </div>

          {/* Inline add task */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={inlineTitle}
              onChange={(e) => setInlineTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleInlineAdd()}
              placeholder={`Add task to this project (e.g. "Run cluster fuzzing test")`}
              className="h-10 flex-1"
            />
            <div className="flex gap-2">
              <Input
                type="date"
                value={inlineDue}
                onChange={(e) => setInlineDue(e.target.value)}
                className="h-10 w-auto"
              />
              <Button
                onClick={handleInlineAdd}
                variant="primary"
                size="sm"
                disabled={!inlineTitle.trim() || createMutation.isPending}
                className="h-10"
              >
                Save
              </Button>
            </div>
          </div>

          {/* Completion distribution */}
          {project.taskCount > 0 && (
            <div className="rounded-xl glass border border-border/20 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-text">Task Completion Distribution</h3>
                <span className="text-xs text-text-tertiary">{project.taskCount} Total Tasks</span>
              </div>
              <div className="flex h-2.5 rounded-full overflow-hidden bg-border/30">
                <div className="bg-primary-light transition-all duration-500" style={{ width: `${dist.done}%` }} />
                <div className="bg-info transition-all duration-500" style={{ width: `${dist.ip}%` }} />
                <div className="bg-warning transition-all duration-500" style={{ width: `${dist.todo}%` }} />
              </div>
              <div className="flex items-center gap-4 mt-2.5 text-tiny text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary-light" /> Done {dist.done}%
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-info" /> In Progress {dist.ip}%
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-warning" /> Todo {dist.todo}%
                </span>
              </div>
            </div>
          )}

          {/* Empty */}
          {project.tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-14 rounded-xl glass border border-border/20">
              <ListTodo className="w-8 h-8 mb-3 text-text-tertiary opacity-30" />
              <p className="text-sm font-medium text-text-secondary">No tasks in this project</p>
              <p className="text-xs text-text-tertiary mt-1">Add your first task above</p>
            </div>
          )}

          {/* Sections */}
          {sections.map((section) => {
            if (section.tasks.length === 0) return null
            const isCollapsed = collapsed[section.id]
            return (
              <div key={section.id}>
                <button
                  onClick={() => toggleSection(section.id)}
                  className="flex items-center gap-2.5 w-full mb-3 cursor-pointer group/header text-left"
                >
                  <h3 className="text-sm font-semibold text-text">{section.label}</h3>
                  <span className="text-xs text-text-tertiary">({section.tasks.length})</span>
                  {section.id === "done" && (
                    <span className="text-tiny text-text-tertiary ml-auto mr-2">Collapse All</span>
                  )}
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-text-tertiary transition-transform group-hover/header:text-text-secondary",
                      isCollapsed && "-rotate-90"
                    )}
                  />
                </button>
                {!isCollapsed && (
                  <div className="rounded-xl glass border border-border/20 overflow-hidden divide-y divide-border/10">
                    {section.tasks.map((task) => renderTaskRow(task))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Right column */}
        <aside className="w-full lg:w-[320px] shrink-0 space-y-5">
          {/* AI Copilot */}
          <div className="rounded-xl glass border border-border/20 p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-text">Flowspace Project AI Copilot</h3>
                <span className="text-tiny text-primary-light font-medium">ACTIVE MODEL</span>
              </div>
              <Sparkles className="w-4 h-4 text-primary-light" />
            </div>
            <p className="text-xs text-text-secondary leading-relaxed mb-4 italic">
              {milestones.length > 0 && nextMilestone
                ? `Next up: ${nextMilestone.title}. ${
                    pct >= 70 ? "Progress is strong, keep shipping." : "Stay on track with your open tasks."
                  }`
                : pct >= 70
                  ? "Progress is strong. Add milestones to map the remaining phases."
                  : "You have open tasks. Focus on high-priority items first."}
            </p>
            <div className="space-y-2">
              <Button
                onClick={() => openAiChat(projectAiDetail(`Suggest the next task and subtasks for project "${project.name}" based on current progress.`))}
                variant="secondary"
                size="sm"
                className="w-full justify-start text-xs gap-2"
              >
                <Zap className="w-3.5 h-3.5" /> Generate Next Task Subtasks
              </Button>
              <Button
                onClick={() => openAiChat(projectAiDetail(`Draft a short progress report for project "${project.name}".`))}
                variant="secondary"
                size="sm"
                className="w-full justify-start text-xs gap-2"
              >
                <FileText className="w-3.5 h-3.5" /> Draft Capstone Progress Report
              </Button>
              <Button
                onClick={() => openAiChat(projectAiDetail(`Plan a 2h focus block for project "${project.name}".`))}
                variant="secondary"
                size="sm"
                className="w-full justify-start text-xs gap-2"
              >
                <TimerReset className="w-3.5 h-3.5" /> Plan 2h Focus Block
              </Button>
            </div>
          </div>

          {/* Milestone snapshot */}
          <MilestoneSnapshot
            projectId={projectId}
            onViewAll={() => setActiveTab("milestones")}
          />

          {/* Connected assets */}
          <div className="rounded-xl glass border border-border/20 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Connected Academic Assets
              </h3>
              <Link
                href={`/notes?project=${projectId}`}
                className="text-tiny text-primary-light hover:underline flex items-center gap-1"
              >
                <Link2 className="w-3 h-3" /> Link
              </Link>
            </div>
            {projectNotes.length === 0 ? (
              <p className="text-xs text-text-tertiary">No linked resources yet.</p>
            ) : (
              <div className="space-y-2.5">
                {projectNotes.slice(0, 3).map((n) => (
                  <Link
                    key={n.id}
                    href={`/notes/${n.id}`}
                    className="flex items-start gap-2.5 group/link"
                  >
                    <FileText className="w-3.5 h-3.5 text-text-tertiary mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-text group-hover/link:text-primary-light transition-colors truncate">
                        {n.title}
                      </p>
                      <p className="text-tiny text-text-tertiary">
                        Markdown Document · {n.content.split(/\s+/).filter(Boolean).length} words
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    )
  }

  function renderNotesTab() {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-secondary">
            {projectNotes.length} note{projectNotes.length !== 1 ? "s" : ""} linked to this project
          </p>
          <Link href={`/notes?project=${projectId}`}>
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Note
            </Button>
          </Link>
        </div>
        {projectNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 rounded-xl glass border border-border/20">
            <FileText className="w-8 h-8 mb-3 text-text-tertiary opacity-30" />
            <p className="text-sm font-medium text-text-secondary">No research notes linked</p>
            <p className="text-xs text-text-tertiary mt-1">
              Create a note and link it to this project from the Notes page
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectNotes.map((n) => (
              <Link
                key={n.id}
                href={`/notes/${n.id}`}
                className="rounded-xl glass border border-border/20 p-5 hover:border-border/40 transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-text group-hover:text-primary-light transition-colors">
                    {n.title}
                  </h4>
                  <span className="text-tiny text-text-tertiary shrink-0">
                    {formatDateShort(n.updated_at)}
                  </span>
                </div>
                <p className="text-xs text-text-tertiary mt-2 line-clamp-2 leading-relaxed">
                  {n.content || "Empty note"}
                </p>
                <p className="text-tiny text-text-tertiary mt-3">
                  Markdown Document · {n.content.split(/\s+/).filter(Boolean).length} words
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    )
  }

  function renderFocusTab() {
    const completed = focusSessions.filter((s) => s.is_completed)
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-xl glass border border-border/20 p-4">
            <p className="text-tiny text-text-tertiary uppercase tracking-wider">Total Focus</p>
            <p className="text-xl font-bold text-text tabular-nums mt-1">{formatMinutes(focusMinutes)}</p>
          </div>
          <div className="rounded-xl glass border border-border/20 p-4">
            <p className="text-tiny text-text-tertiary uppercase tracking-wider">Sessions</p>
            <p className="text-xl font-bold text-text tabular-nums mt-1">{completed.length}</p>
          </div>
          <div className="rounded-xl glass border border-border/20 p-4">
            <p className="text-tiny text-text-tertiary uppercase tracking-wider">Total XP</p>
            <p className="text-xl font-bold text-primary-light tabular-nums mt-1">
              {gamification.data?.totalXp ?? 0}
            </p>
          </div>
        </div>

        <div className="rounded-xl glass border border-border/20 p-5">
          <h3 className="text-sm font-semibold text-text mb-4">Focus Sessions (this project)</h3>
          {focusSessions.length === 0 ? (
            <div className="flex flex-col items-center py-8">
              <Timer className="w-8 h-8 mb-2 text-text-tertiary opacity-30" />
              <p className="text-sm text-text-secondary">No focus sessions yet</p>
              <p className="text-xs text-text-tertiary mt-1">
                Use Start Focus Block on this project to track time
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {focusSessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b border-border/10 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-light/10 flex items-center justify-center">
                      <Timer className="w-4 h-4 text-primary-light" />
                    </div>
                    <div>
                      <p className="text-sm text-text">
                        {formatMinutes(s.actual_minutes ?? s.duration_minutes)}
                        {!s.is_completed && (
                          <span className="text-tiny text-warning ml-2">(in progress)</span>
                        )}
                      </p>
                      <p className="text-tiny text-text-tertiary">{formatDate(s.started_at)}</p>
                    </div>
                  </div>
                  {s.is_completed && (
                    <span className="text-tiny text-primary-light font-medium">
                      +{XP_REWARDS.FOCUS_SESSION} XP
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  function renderAiTab() {
    const prompts = [
      "What should I work on next in this project?",
      "Draft a progress summary for my advisor",
      "Suggest subtasks for the next milestone",
    ]
    return (
      <div className="rounded-xl glass border border-border/20 overflow-hidden">
        <div className="px-5 py-3 border-b border-border/20 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary-light" />
          <h3 className="text-sm font-semibold text-text">AI Project Assistant</h3>
          <span className="text-tiny text-primary-light font-medium ml-auto">ACTIVE MODEL</span>
        </div>

        <div className="p-6 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
            <Bot className="w-7 h-7 text-primary-light" />
          </div>
          <p className="text-sm font-medium text-text">Chat with AI about this project</p>
          <p className="text-xs text-text-tertiary mt-1 max-w-sm">
            Opens the FlowSpace AI chat with context on this project&apos;s tasks, milestones, and progress.
          </p>
          <Button
            onClick={() => openAiChat(projectAiDetail())}
            variant="primary"
            className="mt-5 gap-2"
          >
            <MessageCircle className="w-4 h-4" /> Open AI Chat
          </Button>

          <div className="flex flex-wrap gap-2 mt-5 justify-center">
            {prompts.map((p) => (
              <button
                key={p}
                onClick={() => openAiChat(projectAiDetail(p))}
                className="text-xs px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:border-primary-light/40 hover:text-text transition-colors cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-section-compact">
      {/* ─── Breadcrumb ──────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-sm text-text-tertiary w-fit">
        <Link href="/projects" className="hover:text-text transition-colors">
          Projects
        </Link>
        <span>/</span>
        <span className="text-primary-light font-medium truncate max-w-[280px]">
          {project.name}
        </span>
      </nav>

      {/* ─── Overview Card ───────────────────────────────────────────── */}
      <section>
        <div className="rounded-xl glass border border-border/20 p-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-3">
                <Badge variant={statusMeta[project.status].variant} className="capitalize">
                  {statusMeta[project.status].label}
                </Badge>
                {project.deadline && (
                  <Badge variant={daysUntil(project.deadline) < 0 ? "danger" : "warning"}>
                    <Calendar className="w-3 h-3 mr-1" />
                    Due {formatDateShort(project.deadline)}
                    {daysUntil(project.deadline) >= 0 && (
                      <span className="ml-1">· {daysUntil(project.deadline)} days remaining</span>
                    )}
                  </Badge>
                )}
              </div>

              <div className="flex items-start gap-3">
                <div
                  className="w-4 h-4 rounded-full shrink-0 mt-1.5 ring-2 ring-border/30"
                  style={{ backgroundColor: project.color }}
                />
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-text tracking-tight">{project.name}</h1>
                  {project.description && (
                    <p className="text-sm text-text-secondary mt-2 max-w-2xl leading-relaxed">
                      {project.description}
                    </p>
                  )}
                  <p className="text-xs text-text-tertiary mt-2">
                    Tasks: {doneTasks} of {project.taskCount} closed
                    {project.taskCount - doneTasks > 0 && (
                      <span> · {project.taskCount - doneTasks} remaining</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <Button
                onClick={handleStartFocus}
                variant="primary"
                size="sm"
                className="gap-1.5"
                disabled={startFocusMutation.isPending}
              >
                <Timer className="w-3.5 h-3.5" />
                Start Focus Block
              </Button>
              <Button
                onClick={() => setProjectDialogOpen(true)}
                variant="secondary"
                size="sm"
                className="gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Details
              </Button>
              {project.status !== "archived" && (
                <Button
                  onClick={handleArchive}
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-text-tertiary"
                >
                  Archive Project
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Statistics — 4 cards ────────────────────────────────────── */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatsCard
            icon={Target}
            title="Overall Progress"
            value={`${pct}%`}
            valueColor={pct >= 70 ? "text-success" : pct >= 40 ? "text-warning" : "text-text"}
            accentColor="var(--color-primary-light)"
            iconBg="bg-primary-light/10"
            iconColor="text-primary-light"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
          <StatsCard
            icon={ListTodo}
            title="Linked Tasks"
            value={project.taskCount}
            valueColor={overdueCount > 0 ? "text-danger" : "text-text"}
            accentColor="var(--color-info)"
            iconBg="bg-info/10"
            iconColor="text-info"
            gradient="linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)"
          />
          <StatsCard
            icon={TrendingUp}
            title="Focus Time Invested"
            value={formatMinutes(focusMinutes)}
            meta={focusYesterday > 0 ? `+${formatMinutes(focusYesterday)} yesterday` : undefined}
            accentColor="var(--color-warning)"
            iconBg="bg-warning/10"
            iconColor="text-warning"
            gradient="linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)"
          />
          <StatsCard
            icon={Flag}
            title="Next Milestone"
            value={
              nextMilestone
                ? nextMilestone.due_date
                  ? `Due in ${Math.max(0, daysUntil(nextMilestone.due_date))}d`
                  : "Scheduled"
                : "None"
            }
            meta={nextMilestone ? nextMilestone.title : undefined}
            valueColor={nextMilestone ? "text-warning" : "text-text"}
            accentColor="var(--color-danger)"
            iconBg="bg-danger/10"
            iconColor="text-danger"
            gradient="linear-gradient(135deg, var(--color-danger) 0%, #B91C1C 50%, transparent 100%)"
          />
        </div>
      </section>

      {/* ─── Tabs ────────────────────────────────────────────────────── */}
      <section>
        <AcademicTabs
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={(id) => setActiveTab(id as DetailTab)}
          layoutId="project-detail-tab"
        />
      </section>

      {/* ─── Tab content ─────────────────────────────────────────────── */}
      <section>
        {activeTab === "tasks" && renderTasksTab()}
        {activeTab === "milestones" && <ProjectMilestones projectId={projectId} />}
        {activeTab === "notes" && renderNotesTab()}
        {activeTab === "focus" && renderFocusTab()}
        {activeTab === "ai" && renderAiTab()}
      </section>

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

      <ProjectDialog
        open={projectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        project={{
          id: project.id,
          name: project.name,
          description: project.description || "",
          color: project.color,
          deadline: project.deadline || "",
          status: project.status,
        }}
      />
    </div>
  )
}
