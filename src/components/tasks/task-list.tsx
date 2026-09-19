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
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SearchBar } from "@/components/ui/search-bar"
import { Select } from "@/components/ui/select"
import { PageHeader } from "@/components/ui/page-header"
import { StatsCard } from "@/components/ui/stats-card"
import { cn, formatDateKey } from "@/lib/utils"
import { useTasks, useToggleTask, useDeleteTask } from "@/lib/query/hooks"
import { TaskDialog } from "@/components/tasks/task-dialog"
import type { TaskRow } from "@/lib/tasks/queries"

type FilterStatus = "all" | "todo" | "in_progress" | "done"
type FilterPriority = "all" | "low" | "medium" | "high" | "urgent"
type FilterDueDate = "all" | "today" | "overdue"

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

export function TaskList({ initialTasks, projects }: TaskListProps) {
  const { data } = useTasks(initialTasks)
  const tasks = data ?? initialTasks
  const toggleMutation = useToggleTask()
  const deleteMutation = useDeleteTask()
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all")
  const [priorityFilter, setPriorityFilter] = useState<FilterPriority>("all")
  const [projectFilter, setProjectFilter] = useState<string>("all")
  const [dueDateFilter, setDueDateFilter] = useState<FilterDueDate>("all")
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskRow | null>(null)
  const [selectedTask, setSelectedTask] = useState<TaskRow | null>(null)
  const [today, setToday] = useState<Date | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    setToday(d)
  }, [])

  const todayStr = today ? formatDateKey(today) : ""

  const filtered = useMemo(() => tasks.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false
    if (projectFilter !== "all" && t.project_id !== projectFilter) return false
    if (dueDateFilter === "today") {
      if (!todayStr || !t.due_date || t.due_date.split("T")[0] !== todayStr) return false
    }
    if (dueDateFilter === "overdue") {
      if (!today || !t.due_date || new Date(t.due_date) >= today) return false
    }
    if (search) {
      const q = search.toLowerCase()
      const inTitle = t.title.toLowerCase().includes(q)
      const inDesc = t.description?.toLowerCase().includes(q) ?? false
      if (!inTitle && !inDesc) return false
    }
    return true
  }), [tasks, statusFilter, priorityFilter, projectFilter, dueDateFilter, search, today, todayStr])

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

  const taskCounts = useMemo(() => {
    return tasks.reduce(
      (acc, t) => {
        acc.all++
        acc[t.status]++
        return acc
      },
      { all: 0, todo: 0, in_progress: 0, done: 0 }
    )
  }, [tasks])

  const getProject = useCallback(
    (projectId: string | null) => projects?.find((p) => p.id === projectId),
    [projects]
  )

  const groupedTasks = useMemo(() => {
    const groups: Record<string, TaskRow[]> = { todo: [], in_progress: [], done: [] }
    filtered.forEach((t) => {
      if (groups[t.status]) groups[t.status].push(t)
    })
    return groups
  }, [filtered])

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
      </div>
    )
  }

  const hasNoTasks = tasks.length === 0

  return (
    <div className="page-section max-md:gap-4">
      <PageHeader
        title="Tasks"
        subtitle={`${taskCounts.all} task${taskCounts.all !== 1 ? "s" : ""}`}
        action={
          <Button onClick={handleCreate} variant="primary" className="gap-2">
            <Plus className="w-4 h-4" />
            New Task
          </Button>
        }
      />

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { title: "Total Tasks", value: taskCounts.all, valueColor: "text-text", icon: ListTodo, accentColor: "var(--color-primary-light)", iconBg: "bg-primary-light/10", iconColor: "text-primary-light", gradient: "linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)" },
          { title: "Todo", value: taskCounts.todo, valueColor: "text-info", icon: Circle, accentColor: "var(--color-info)", iconBg: "bg-info/10", iconColor: "text-info", gradient: "linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)" },
          { title: "In Progress", value: taskCounts.in_progress, valueColor: "text-warning", icon: Clock, accentColor: "var(--color-warning)", iconBg: "bg-warning/10", iconColor: "text-warning", gradient: "linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)" },
          { title: "Completed", value: taskCounts.done, valueColor: "text-success", icon: CheckCircle2, accentColor: "var(--color-primary-light)", iconBg: "bg-success/10", iconColor: "text-success", gradient: "linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)" },
        ].map((stat) => (
          <StatsCard
            key={stat.title}
            icon={stat.icon}
            title={stat.title}
            value={stat.value}
            valueColor={stat.valueColor}
            accentColor={stat.accentColor}
            iconBg={stat.iconBg}
            iconColor={stat.iconColor}
            gradient={stat.gradient}
          />
        ))}
      </div>

      {/* Filters */}
      <div className="mb-4">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tasks..."
              showShortcut={false}
              containerClassName="w-full"
            />
          </div>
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
            {(statusFilter !== "all" || priorityFilter !== "all" || projectFilter !== "all" || dueDateFilter !== "all") && (
              <span className="w-4 h-4 rounded-full bg-primary-light text-white text-[10px] flex items-center justify-center font-bold">
                {[statusFilter, priorityFilter, projectFilter, dueDateFilter].filter((f) => f !== "all").length}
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
              <div className="pt-3 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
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
                    value={projectFilter}
                    onChange={setProjectFilter}
                    options={[
                      { value: "all", label: "Project" },
                      ...(projects?.map((p) => ({ value: p.id, label: p.name })) ?? []),
                    ]}
                    className="h-9 px-3 min-w-0 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
                  />
                  <Select
                    value={dueDateFilter}
                    onChange={(v) => setDueDateFilter(v as FilterDueDate)}
                    options={[
                      { value: "all", label: "Due Date" },
                      { value: "today", label: "Today" },
                      { value: "overdue", label: "Overdue" },
                    ]}
                    className="h-9 px-3 min-w-0 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
                  />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {(["all", "todo", "in_progress", "done"] as FilterStatus[]).map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150 cursor-pointer select-none",
                        statusFilter === status
                          ? "bg-primary-light/15 text-primary-light border border-primary-light/30 shadow-sm"
                          : "bg-card text-text-secondary border border-border hover:border-border-light hover:text-text"
                      )}
                    >
                      {status === "all" ? "All" : statusLabels[status]}
                      <span className="ml-1.5 text-xs opacity-60">({taskCounts[status]})</span>
                    </button>
                  ))}
                </div>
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

          {/* Grouped sections */}
          {!hasNoTasks && filtered.length > 0 && (
            (["todo", "in_progress", "done"] as const).map((status) => {
              const groupTasks = groupedTasks[status]
              const StatusIcon = statusIcons[status]
              if (groupTasks.length === 0) return null

              return (
                <div key={status}>
                  <div className="flex items-center gap-2.5 max-md:mb-3 mb-4">
                    <StatusIcon className="w-4 h-4 text-text-secondary" />
                    <h2 className="text-section-title text-text">{statusLabels[status]}</h2>
                    <span className="text-xs text-text-secondary">({groupTasks.length})</span>
                  </div>

                  <div className="max-md:space-y-2 space-y-4">
                    {groupTasks.map((task) => {
                      const project = getProject(task.project_id)
                      const dueDate = today ? formatDueDate(task.due_date, today) : null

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
                              <div className="flex items-center gap-3 flex-wrap max-md:mt-2 mt-3">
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

                            {/* Actions */}
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0">
                              <button
                                onClick={(e) => { e.stopPropagation(); handleEdit(task) }}
                                className="p-1.5 rounded-md hover:bg-border/50 text-text-secondary hover:text-text transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDelete(task.id) }}
                                className="p-1.5 rounded-md hover:bg-danger/10 text-text-secondary hover:text-danger transition-colors cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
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
