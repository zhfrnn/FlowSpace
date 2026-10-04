"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import {
  Circle,
  CheckCircle2,
  Plus,
  Clock,
  Calendar,
  MessageSquare,
  Activity,
  ListTodo,
  X,
  Trash2,
  Edit3,
  AlertCircle,
  SlidersHorizontal,

  ChevronDown,
  Flag,
  MoreHorizontal,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SearchBar } from "@/components/ui/search-bar"
import { Select } from "@/components/ui/select"
import { PageHeader } from "@/components/ui/page-header"
import { AskAiButton } from "@/components/ai/ask-ai-button"
import { StatsCard } from "@/components/ui/stats-card"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn, formatDateKey } from "@/lib/utils"
import { useTasks, useToggleTask, useDeleteTask } from "@/lib/query/hooks"
import { TaskDialog } from "@/components/tasks/task-dialog"
import type { TaskRow } from "@/lib/tasks/queries"

type FilterStatus = "all" | "todo" | "in_progress" | "done"
type FilterPriority = "all" | "low" | "medium" | "high" | "urgent"
type SortKey = "due_date" | "priority" | "title"
type TabId = "all" | "today" | "upcoming" | "overdue" | "completed"
type Bucket = "overdue" | "today" | "upcoming" | "completed" | "none"

const priorityBadge = {
  urgent: { label: "Urgent", variant: "danger" as const },
  high: { label: "High", variant: "danger" as const },
  medium: { label: "Medium", variant: "warning" as const },
  low: { label: "Low", variant: "info" as const },
}

const statusLabels: Record<string, string> = {
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done",
}

const statusIcons: Record<string, typeof Circle> = {
  todo: Circle,
  in_progress: Clock,
  done: CheckCircle2,
}

const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

interface MiniProject {
  id: string
  name: string
  color: string
}

interface TaskListProps {
  initialTasks: TaskRow[]
  projects?: MiniProject[]
}

function formatDueDate(dateStr: string | null, today: Date): { label: string; isOverdue: boolean } | null {
  if (!dateStr) return null
  const date = new Date(dateStr)
  const hasTime = dateStr.includes("T") && dateStr.length > 10
  const todayStart = new Date(today)
  todayStart.setHours(0, 0, 0, 0)
  const tomorrow = new Date(todayStart)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const isOverdue = date < today

  if (date.toDateString() === today.toDateString()) {
    return { label: hasTime ? `Today ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Today", isOverdue }
  }
  if (date.toDateString() === tomorrow.toDateString()) {
    return { label: hasTime ? `Tomorrow ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Tomorrow", isOverdue }
  }

  const formatted = date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  return { label: hasTime ? `${formatted} ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : formatted, isOverdue }
}

function bucketOf(t: TaskRow, today: Date): Bucket {
  if (t.status === "done") return "completed"
  if (!t.due_date) return "none"
  const d = new Date(t.due_date)
  const todayStart = new Date(today)
  todayStart.setHours(0, 0, 0, 0)
  const tomorrow = new Date(todayStart)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (d < todayStart) return "overdue"
  if (d < tomorrow) return "today"
  return "upcoming"
}

export function TaskList({ initialTasks, projects }: TaskListProps) {
  const { data } = useTasks(initialTasks)
  const tasks = data ?? initialTasks
  const toggleMutation = useToggleTask()
  const deleteMutation = useDeleteTask()
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all")
  const [priorityFilter, setPriorityFilter] = useState<FilterPriority>("all")
  const [projectFilter, setProjectFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<SortKey>("due_date")
  const [activeTab, setActiveTab] = useState<TabId>("all")
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskRow | null>(null)
  const [selectedTask, setSelectedTask] = useState<TaskRow | null>(null)
  const [today, setToday] = useState<Date | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    setToday(d)
  }, [])

  const filtered = useMemo(() => tasks.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false
    if (projectFilter !== "all" && t.project_id !== projectFilter) return false
    if (search) {
      const q = search.toLowerCase()
      const inTitle = t.title.toLowerCase().includes(q)
      const inDesc = t.description?.toLowerCase().includes(q) ?? false
      if (!inTitle && !inDesc) return false
    }
    if (activeTab !== "all" && today) {
      const b = bucketOf(t, today)
      if (activeTab === "completed" && b !== "completed") return false
      if (activeTab === "overdue" && b !== "overdue") return false
      if (activeTab === "today" && b !== "today") return false
      if (activeTab === "upcoming" && b !== "upcoming") return false
    }
    return true
  }), [tasks, statusFilter, priorityFilter, projectFilter, search, activeTab, today])

  const sortTasks = useCallback((list: TaskRow[]) => {
    return [...list].sort((a, b) => {
      if (sortBy === "priority") return (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4)
      if (sortBy === "title") return a.title.localeCompare(b.title)
      const ad = a.due_date ? new Date(a.due_date).getTime() : Infinity
      const bd = b.due_date ? new Date(b.due_date).getTime() : Infinity
      return ad - bd
    })
  }, [sortBy])

  const handleToggle = useCallback((task: TaskRow) => {
    toggleMutation.mutate({ taskId: task.id, currentStatus: task.status })
  }, [toggleMutation])

  const handleDelete = useCallback((taskId: string) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return
    deleteMutation.mutate(taskId)
    setSelectedTask((prev) => (prev?.id === taskId ? null : prev))
  }, [deleteMutation])

  const handleEdit = useCallback((task: TaskRow) => {
    setEditingTask(task)
    setDialogOpen(true)
  }, [])

  const handleCreate = useCallback(() => {
    setEditingTask(null)
    setDialogOpen(true)
  }, [])

  const handleCardClick = useCallback((task: TaskRow) => {
    setSelectedTask((prev) => (prev?.id === task.id ? null : task))
  }, [])

  const getProject = useCallback(
    (projectId: string | null) => projects?.find((p) => p.id === projectId),
    [projects]
  )

  const stats = useMemo(() => {
    let createdToday = 0
    let dueToday = 0
    let dueTodayUrgent = 0
    let highPri = 0
    let highUrgent = 0
    let overdue = 0
    for (const t of tasks) {
      if (today && t.created_at.slice(0, 10) === formatDateKey(new Date(t.created_at))) {
        const cd = new Date(t.created_at)
        if (cd >= today) createdToday++
      }
      if (t.status === "done") continue
      const b = today ? bucketOf(t, today) : "none"
      if (b === "overdue") overdue++
      if (b === "today") {
        dueToday++
        if (t.priority === "urgent") dueTodayUrgent++
      }
      if (t.priority === "high" || t.priority === "urgent") {
        highPri++
        if (t.priority === "urgent") highUrgent++
      }
    }
    return { createdToday, dueToday, dueTodayUrgent, highPri, highUrgent, overdue }
  }, [tasks, today])

  const tabCounts = useMemo(() => {
    const c = { all: tasks.length, today: 0, upcoming: 0, overdue: 0, completed: 0 }
    if (!today) return c
    for (const t of tasks) {
      const b = bucketOf(t, today)
      if (b === "today") c.today++
      else if (b === "upcoming") c.upcoming++
      else if (b === "overdue") c.overdue++
      else if (b === "completed") c.completed++
    }
    return c
  }, [tasks, today])

  const groupedTasks = useMemo(() => {
    const groups: Record<string, TaskRow[]> = { overdue: [], today: [], upcoming: [], completed: [] }
    if (!today) return groups
    for (const t of filtered) {
      const b = bucketOf(t, today)
      if (b === "none") groups.upcoming.push(t)
      else groups[b].push(t)
    }
    for (const key of Object.keys(groups)) groups[key] = sortTasks(groups[key])
    return groups
  }, [filtered, today, sortTasks])

  const sections = useMemo(() => [
    { id: "overdue", label: "Overdue", icon: AlertCircle, iconClass: "text-danger" },
    { id: "today", label: "Due Today", icon: Calendar, iconClass: "text-warning" },
    { id: "upcoming", label: "Upcoming", icon: Clock, iconClass: "text-info" },
    { id: "completed", label: "Completed Recently", icon: CheckCircle2, iconClass: "text-success" },
  ], [])

  const tabs = useMemo(() => [
    { id: "all", label: "All Tasks", count: tabCounts.all },
    { id: "today", label: "Today", count: tabCounts.today },
    { id: "upcoming", label: "Upcoming", count: tabCounts.upcoming },
    { id: "overdue", label: "Overdue", count: tabCounts.overdue },
    { id: "completed", label: "Completed", count: tabCounts.completed },
  ], [tabCounts])

  function renderDetailContent(task: TaskRow) {
    const project = getProject(task.project_id)
    const isDialogEditing = editingTask?.id === task.id

    return (
      <div className="space-y-6">
        <h2 className="text-lg font-semibold text-text leading-snug">{task.title}</h2>

        <div>
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
            Description
          </h4>
          <p className={cn(
            "text-sm leading-relaxed",
            task.description ? "text-text-secondary" : "text-text-tertiary italic"
          )}>
            {task.description || "No description provided."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Status
            </h4>
            <Badge variant="neutral" className="capitalize">
              {statusLabels[task.status]}
            </Badge>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Priority
            </h4>
            <Badge variant={priorityBadge[task.priority].variant}>
              {priorityBadge[task.priority].label}
            </Badge>
          </div>
          {project && (
            <div>
              <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Project
              </h4>
              <Badge variant="neutral" className="items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: project.color }}
                />
                {project.name}
              </Badge>
            </div>
          )}
          {task.due_date && (
            <div>
              <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Due Date
              </h4>
              <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
                <Calendar className="w-3.5 h-3.5" />
                {task.due_date.includes("T") && task.due_date.length > 10
                  ? new Date(task.due_date).toLocaleString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })
                  : new Date(task.due_date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
              </span>
            </div>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Activity className="w-3.5 h-3.5" />
            Activity
          </h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3 text-xs text-text-secondary">
              <div className="w-1.5 h-1.5 rounded-full bg-border mt-1.5 shrink-0" />
              <div>
                <span className="text-text font-medium">Task created</span>
                <span className="ml-2 text-text-tertiary">
                  {new Date(task.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
            {task.updated_at !== task.created_at && (
              <div className="flex items-start gap-3 text-xs text-text-secondary">
                <div className="w-1.5 h-1.5 rounded-full bg-border mt-1.5 shrink-0" />
                <div>
                  <span className="text-text font-medium">Task updated</span>
                  <span className="ml-2 text-text-tertiary">
                    {new Date(task.updated_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5" />
            Comments
          </h4>
          <p className="text-sm text-text-tertiary italic">No comments yet.</p>
        </div>

        <div className="flex gap-2 pt-2 border-t border-border">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => { handleEdit(task); setSelectedTask(null) }}
            className="flex-1"
          >
            Edit
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleDelete(task.id)}
            className="flex-1"
          >
            Delete
          </Button>
        </div>
        {isDialogEditing && null}
      </div>
    )
  }

  const hasNoTasks = tasks.length === 0

  function renderTaskRow(task: TaskRow) {
    const project = getProject(task.project_id)
    const dueDate = today ? formatDueDate(task.due_date, today) : null
    const isOverdueRow = today
      ? task.status !== "done" && task.due_date && new Date(task.due_date) < today
      : false

    return (
      <div
        key={task.id}
        onClick={() => handleCardClick(task)}
        className={cn(
          "group rounded-xl border bg-card max-md:p-4 p-5 transition-all duration-200 cursor-pointer",
          selectedTask?.id === task.id
            ? "border-primary-light/40 shadow-card shadow-primary-light/5"
            : "border-border hover:border-border-light hover:bg-card-hover hover:shadow-sm",
          task.status === "done" && "opacity-60"
        )}
      >
        <div className="flex items-start max-md:gap-3 gap-4">
          {/* Checkbox */}
          <button
            onClick={(e) => { e.stopPropagation(); handleToggle(task) }}
            disabled={toggleMutation.isPending && toggleMutation.variables?.taskId === task.id}
            className={cn(
              "mt-0.5 shrink-0",
              toggleMutation.isPending && toggleMutation.variables?.taskId === task.id
                ? "opacity-40 cursor-not-allowed"
                : "cursor-pointer"
            )}
          >
            {task.status === "done" ? (
              <CheckCircle2 className="w-5 h-5 text-primary-light transition-colors" />
            ) : (
              <Circle className="w-5 h-5 text-text-secondary/30 group-hover:text-text-secondary/50 transition-colors" />
            )}
          </button>

          {/* Task content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3
                  className={cn(
                    "text-card-title text-text truncate",
                    task.status === "done" && "line-through text-text-secondary"
                  )}
                >
                  {task.title}
                </h3>
                {task.description && (
                  <p className="max-md:hidden text-sm text-text-secondary/70 mt-1.5 line-clamp-2 leading-relaxed">
                    {task.description}
                  </p>
                )}
              </div>
            </div>

            {/* Metadata row */}
            <div className="flex items-center gap-2 flex-wrap max-md:mt-2 mt-3">
              {isOverdueRow && (
                <Badge variant="danger" className="text-xs">
                  Overdue
                </Badge>
              )}

              {project && (
                <Badge variant="neutral" className="items-center gap-1.5 text-xs">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: project.color }}
                  />
                  {project.name}
                </Badge>
              )}

              <Badge
                variant={priorityBadge[task.priority].variant}
                className="text-xs"
              >
                {priorityBadge[task.priority].label}
              </Badge>

              <Badge variant="neutral" className="capitalize text-xs">
                {statusLabels[task.status]}
              </Badge>

              {dueDate && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-medium",
                    dueDate.isOverdue
                      ? "text-danger"
                      : "text-text-secondary"
                  )}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {dueDate.label}
                </span>
              )}
            </div>
          </div>

          {/* Actions — overflow menu */}
          <div
            className="flex items-center shrink-0 max-md:opacity-100 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-1.5 rounded-md hover:bg-border/50 text-text-secondary hover:text-text transition-colors cursor-pointer"
                  title="More actions"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => handleEdit(task)}>
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => handleDelete(task.id)}
                  className="text-danger focus:text-danger"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-section max-md:gap-4">
      <PageHeader
        title="Tasks"
        subtitle="Manage coursework deadlines, study goals, and personal action items."
        action={
          <>
            <AskAiButton prompt="What should I prioritize today? Review my tasks and suggest an order." />
            <Button onClick={handleCreate} variant="primary" className="gap-2">
              <Plus className="w-4 h-4" />
              New Task
            </Button>
          </>
        }
      />

      {/* Statistics Cards — exactly 4 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            title: "Total Tasks",
            value: tasks.length,
            meta: stats.createdToday > 0 ? `+${stats.createdToday} created today` : undefined,
            valueColor: "text-text",
            icon: ListTodo,
            accentColor: "var(--color-primary-light)",
            iconBg: "bg-primary-light/10",
            iconColor: "text-primary-light",
            gradient: "linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)",
          },
          {
            title: "Due Today",
            value: stats.dueToday,
            meta: stats.dueTodayUrgent > 0 ? `${stats.dueTodayUrgent} urgent` : undefined,
            valueColor: stats.dueToday > 0 ? "text-warning" : "text-text",
            icon: Calendar,
            accentColor: "var(--color-warning)",
            iconBg: "bg-warning/10",
            iconColor: "text-warning",
            gradient: "linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)",
          },
          {
            title: "High Priority",
            value: stats.highPri,
            meta: stats.highUrgent > 0 ? `${stats.highUrgent} urgent` : undefined,
            valueColor: stats.highPri > 0 ? "text-warning" : "text-text",
            icon: Flag,
            accentColor: "var(--color-warning)",
            iconBg: "bg-warning/10",
            iconColor: "text-warning",
            gradient: "linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)",
          },
          {
            title: "Overdue",
            value: stats.overdue,
            meta: stats.overdue > 0 ? "Action required" : undefined,
            valueColor: stats.overdue > 0 ? "text-danger" : "text-text",
            icon: AlertCircle,
            accentColor: "var(--color-danger)",
            iconBg: "bg-danger/10",
            iconColor: "text-danger",
            gradient: "linear-gradient(135deg, var(--color-danger) 0%, #B91C1C 50%, transparent 100%)",
          },
        ].map((stat) => (
          <StatsCard
            key={stat.title}
            icon={stat.icon}
            title={stat.title}
            value={stat.value}
            meta={stat.meta}
            valueColor={stat.valueColor}
            accentColor={stat.accentColor}
            iconBg={stat.iconBg}
            iconColor={stat.iconColor}
            gradient={stat.gradient}
          />
        ))}
      </div>

      {/* Tabs */}
      {!hasNoTasks && (
        <AcademicTabs
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={(id) => setActiveTab(id as TabId)}
          layoutId="tasks-tab-indicator"
        />
      )}

      {/* Search + Sort + Filters */}
      <div className="mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex-1 min-w-full sm:min-w-0">
            <SearchBar
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tasks..."
              showShortcut={false}
              containerClassName="w-full"
            />
          </div>
          <Select
            value={sortBy}
            onChange={(v) => setSortBy(v as SortKey)}
            options={[
              { value: "due_date", label: "Due Date" },
              { value: "priority", label: "Priority" },
              { value: "title", label: "Title" },
            ]}
            className="h-10 px-3 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors shrink-0"
          />
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer shrink-0",
              filterOpen
                ? "bg-primary-light/15 text-primary-light border border-primary-light/30"
                : "bg-card text-text-secondary border border-border hover:border-border-light"
            )}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
            {(statusFilter !== "all" || priorityFilter !== "all" || projectFilter !== "all") && (
              <span className="w-4 h-4 rounded-full bg-primary-light text-white text-[10px] flex items-center justify-center font-bold">
                {[statusFilter, priorityFilter, projectFilter].filter((f) => f !== "all").length}
              </span>
            )}
            <ChevronDown className={cn("w-3 h-3 transition-transform", filterOpen && "rotate-180")} />
          </button>
        </div>

        <AnimatePresence>
          {filterOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="pt-3 flex flex-wrap items-center gap-2">
                <Select
                  value={priorityFilter}
                  onChange={(v) => setPriorityFilter(v as FilterPriority)}
                  options={[
                    { value: "all", label: "Priority" },
                    { value: "urgent", label: "Urgent" },
                    { value: "high", label: "High" },
                    { value: "medium", label: "Medium" },
                    { value: "low", label: "Low" },
                  ]}
                  className="h-9 px-3 min-w-0 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
                />
                <Select
                  value={statusFilter}
                  onChange={(v) => setStatusFilter(v as FilterStatus)}
                  options={[
                    { value: "all", label: "Status" },
                    { value: "todo", label: "Todo" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "done", label: "Done" },
                  ]}
                  className="h-9 px-3 min-w-0 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
                />
                <Select
                  value={projectFilter}
                  onChange={setProjectFilter}
                  options={[
                    { value: "all", label: "Project" },
                    ...(projects?.map((p) => ({ value: p.id, label: p.name })) ?? []),
                  ]}
                  className="h-9 px-3 min-w-0 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main layout: 70/30 on desktop */}
      <div className="flex gap-6">
        {/* Task groups */}
        <div className={cn(
          "max-md:space-y-6 space-y-8 min-w-0",
          selectedTask ? "w-full lg:w-[70%]" : "w-full"
        )}>
          {/* Empty states */}
          {hasNoTasks && (
            <div className="flex flex-col items-center justify-center py-16 text-text-secondary">
              <ListTodo className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-base font-medium">No tasks yet</p>
              <p className="text-sm mt-1 text-text-secondary/60">Create your first task to get started.</p>
              <Button onClick={handleCreate} variant="primary" className="mt-4 gap-2">
                <Plus className="w-4 h-4" />
                New Task
              </Button>
            </div>
          )}

          {!hasNoTasks && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-text-secondary">
              <AlertCircle className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-base font-medium">No tasks found</p>
              <p className="text-sm mt-1 text-text-secondary/60">Try adjusting your filters.</p>
            </div>
          )}

          {/* Grouped sections — time buckets with collapse */}
          {!hasNoTasks && filtered.length > 0 && today && (
            sections.map((section) => {
              const groupTasks = groupedTasks[section.id]
              if (!groupTasks || groupTasks.length === 0) return null
              const SectionIcon = section.icon
              const isCollapsed = collapsed[section.id]

              return (
                <div key={section.id}>
                  <button
                    onClick={() => setCollapsed((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
                    className="flex items-center gap-2.5 w-full max-md:mb-3 mb-4 cursor-pointer group/header text-left"
                  >
                    <SectionIcon className={cn("w-4 h-4 shrink-0", section.iconClass)} />
                    <h2 className="text-section-title text-text">{section.label}</h2>
                    <span className="text-xs text-text-secondary">({groupTasks.length})</span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 ml-auto text-text-tertiary transition-transform duration-200 group-hover/header:text-text-secondary",
                        isCollapsed && "-rotate-90"
                      )}
                    />
                  </button>

                  {!isCollapsed && (
                    <div className="max-md:space-y-2 space-y-4">
                      {groupTasks.map((task) => renderTaskRow(task))}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Desktop detail panel (30%) */}
        {selectedTask && (
          <aside className="hidden lg:block w-[30%] shrink-0">
            <div className="sticky top-6 rounded-xl border border-border bg-card overflow-hidden animate-fade-in">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h3 className="font-semibold text-text text-sm">Task Details</h3>
                <button
                  onClick={() => setSelectedTask(null)}
                  className="p-1 rounded-md hover:bg-border/50 text-text-secondary hover:text-text transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 max-h-[calc(100vh-12rem)] overflow-y-auto">
                {renderDetailContent(selectedTask)}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile task detail overlay */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 lg:hidden animate-fade-in">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSelectedTask(null)} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-card border-l border-border shadow-elevated overflow-y-auto animate-slide-in-right">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h3 className="font-semibold text-text text-sm">Task Details</h3>
              <button
                onClick={() => setSelectedTask(null)}
                className="p-1 rounded-md hover:bg-border/50 text-text-secondary hover:text-text transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              {renderDetailContent(selectedTask)}
            </div>
          </div>
        </div>
      )}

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
                project_id: editingTask.project_id || undefined,
              }
            : null
        }
        projects={projects}
      />
    </div>
  )
}
