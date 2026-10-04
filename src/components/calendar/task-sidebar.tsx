"use client"

import { useState, useMemo } from "react"
import { X, Circle, CheckCircle2, Plus, Loader2, Clock, GraduationCap, FileText, BookOpen } from "lucide-react"
import { cn, formatDateKey } from "@/lib/utils"
import { useToggleTask, useCreateTask } from "@/lib/query/hooks"
import type { TaskRow } from "@/lib/tasks/queries"
import type { ExamWithSubject, AssignmentWithSubject } from "@/lib/academic/queries"

interface ClassScheduleItem {
  id: string; day_of_week: number; start_time: string; end_time: string; room: string | null
  subject: { name: string; color: string } | null
}

interface TaskSidebarProps {
  date: string
  tasks: TaskRow[]
  projects: { id: string; name: string; color: string }[]
  classSchedule: ClassScheduleItem[]
  exams: ExamWithSubject[]
  assignments: AssignmentWithSubject[]
  onClose: () => void
  mobile?: boolean
}

export function TaskSidebar({ date, tasks, projects, classSchedule, exams, assignments, onClose, mobile }: TaskSidebarProps) {
  const [newTitle, setNewTitle] = useState("")
  const toggleTask = useToggleTask()
  const createTask = useCreateTask()

  const projectMap = new Map(projects.map((p) => [p.id, p]))

  const displayedDate = new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  const todayClasses = useMemo(() => {
    const dayOfWeek = new Date(date + "T00:00:00").getDay()
    const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    return classSchedule
      .filter((c) => c.day_of_week === adjustedDay)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
  }, [classSchedule, date])

  const totalItems = todayClasses.length + tasks.length + exams.length + assignments.length

  const handleAdd = () => {
    if (!newTitle.trim() || createTask.isPending) return
    const formData = new FormData()
    formData.append("title", newTitle.trim())
    formData.append("due_date", date)
    formData.append("priority", "medium")
    createTask.mutate(formData, {
      onSuccess: () => setNewTitle(""),
    })
  }

  const overdue = date < formatDateKey()
  const isToday = date === formatDateKey()
  const nowHHMM = new Date().toTimeString().slice(0, 5)

  const scheduleLine = (() => {
    if (exams.length > 0) {
      const e = exams[0]
      return e.start_time ? `Exam today · ${e.start_time.slice(0, 5)}` : "Exam today"
    }
    if (todayClasses.length === 0) return null
    if (isToday) {
      const next = todayClasses.find((c) => c.start_time.slice(0, 5) > nowHHMM)
      return next
        ? `Next: ${next.start_time.slice(0, 5)} ${next.subject?.name || "Class"}`
        : "No more classes"
    }
    const first = todayClasses[0]
    return `First: ${first.start_time.slice(0, 5)} ${first.subject?.name || "Class"}`
  })()

  const metrics = [
    { count: todayClasses.length, label: "classes" },
    { count: tasks.length, label: "tasks" },
    { count: exams.length, label: "exams" },
    { count: assignments.length, label: "assignments" },
  ]

  return (
    <div className={cn(
      "bg-card p-4 flex flex-col gap-4",
      mobile ? "w-full" : "w-full lg:w-80 border border-border rounded-xl"
    )}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider">Selected Day</p>
          <h2 className="text-sm font-semibold text-text mt-0.5">{displayedDate}</h2>
        </div>
        <button
          onClick={onClose}
          className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-border/20 text-text-tertiary hover:text-text transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Metrics */}
      <div className="flex flex-wrap gap-1.5">
        {metrics.map((m) => (
          <span
            key={m.label}
            className="px-1.5 py-0.5 rounded-full bg-border/20 text-tiny text-text-secondary"
          >
            <span className="font-semibold text-text">{m.count}</span> {m.label}
          </span>
        ))}
        {overdue && totalItems > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-danger/10 text-tiny text-danger font-medium">
            overdue
          </span>
        )}
      </div>

      {/* Schedule line */}
      {scheduleLine && (
        <p className="flex items-center gap-1.5 text-tiny text-text-secondary -mt-2">
          <Clock className="w-3 h-3 text-text-tertiary shrink-0" />
          {scheduleLine}
        </p>
      )}

      {/* Quick add */}
      <div className="flex items-center gap-2">
        {createTask.isPending ? (
          <Loader2 className="w-4 h-4 text-primary-light animate-spin shrink-0" />
        ) : (
          <Plus className="w-4 h-4 text-text-tertiary shrink-0" />
        )}
        <input
          type="text"
          placeholder="Add task for this date..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleAdd() }}
          className="flex-1 bg-transparent text-xs text-text placeholder:text-text-tertiary/30 focus:outline-none"
        />
      </div>

      {/* Item list */}
      <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
        {/* Classes section */}
        {todayClasses.length > 0 && (
          <div>
            <p className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Classes</p>
            {todayClasses.map((c) => {
              const color = c.subject?.color || "#6366f1"
              return (
                <div
                  key={`class-${c.id}`}
                  className="flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-border/10 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-text">{c.subject?.name || "Class"}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="flex items-center gap-1 text-tiny text-text-tertiary/60">
                        <Clock className="w-3 h-3" />
                        {c.start_time.slice(0, 5)} - {c.end_time.slice(0, 5)}
                      </span>
                      {c.room && (
                        <span className="text-tiny text-text-tertiary">{c.room}</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Exams section */}
        {exams.length > 0 && (
          <div>
            <p className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Exams</p>
            {exams.map((e) => {
              const color = e.subject?.color || "#6366f1"
              return (
                <div
                  key={`exam-${e.id}`}
                  className="flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-border/10 transition-colors"
                >
                  <GraduationCap className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-text">{e.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {e.subject && (
                        <span className="text-tiny text-text-tertiary">{e.subject.name}</span>
                      )}
                      {e.start_time && (
                        <span className="flex items-center gap-1 text-tiny text-text-tertiary/60">
                          <Clock className="w-3 h-3" />
                          {e.start_time.slice(0, 5)}
                          {e.end_time && ` - ${e.end_time.slice(0, 5)}`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Assignments section */}
        {assignments.length > 0 && (
          <div>
            <p className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Assignments</p>
            {assignments.map((a) => {
              const color = a.subject?.color || "#6366f1"
              const done = a.status === "done"
              return (
                <div
                  key={`asgn-${a.id}`}
                  className={cn(
                    "flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-border/10 transition-colors",
                    done && "opacity-40"
                  )}
                >
                  <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-xs", done ? "text-text-secondary line-through" : "text-text")}>
                      {a.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {a.subject && (
                        <span className="text-tiny text-text-tertiary">{a.subject.name}</span>
                      )}
                      <span className={cn(
                        "text-tiny font-medium px-1 py-0 rounded",
                        a.priority === "urgent" || a.priority === "high"
                          ? "text-danger bg-danger/10"
                          : a.priority === "medium"
                          ? "text-warning bg-warning/10"
                          : "text-text-tertiary bg-border/20"
                      )}>
                        {a.priority}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Tasks section */}
        <div>
          {(exams.length > 0 || assignments.length > 0 || todayClasses.length > 0) ? (
            <p className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-1">Tasks</p>
          ) : null}
          {tasks.length === 0 && exams.length === 0 && assignments.length === 0 && todayClasses.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 py-8 text-center">
              <p className="text-xs text-text-tertiary">No items for this date</p>
              <p className="text-tiny text-text-tertiary/60 mt-1">Add a task above</p>
            </div>
          ) : (
            tasks.map((task) => {
              const project = task.project_id ? projectMap.get(task.project_id) : undefined
              const done = task.status === "done"
              return (
                <div
                  key={task.id}
                  className={cn(
                    "flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-border/10 transition-colors group",
                    done && "opacity-40"
                  )}
                >
                  <button
                    onClick={() => toggleTask.mutate({ taskId: task.id, currentStatus: task.status })}
                    className="mt-0.5 cursor-pointer shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary-light" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-text-tertiary/30 group-hover:text-text-tertiary/50 transition-colors" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-xs", done ? "text-text-secondary line-through" : "text-text")}>
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      {task.color && (
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: task.color }} />
                      )}
                      {task.due_date && (
                        <span className="flex items-center gap-1 text-tiny text-text-tertiary/60">
                          <Clock className="w-3 h-3" />
                          {task.due_date.length > 10
                            ? task.due_date.slice(11, 16)
                            : task.due_date}
                          {task.end_time && ` - ${task.end_time.slice(11, 16)}`}
                        </span>
                      )}
                      {project && (
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: project.color }} />
                          <span className="text-tiny text-text-tertiary">{project.name}</span>
                        </span>
                      )}
                      <span className={cn(
                        "text-tiny font-medium px-1 py-0 rounded",
                        task.priority === "urgent" || task.priority === "high"
                          ? "text-danger bg-danger/10"
                          : task.priority === "medium"
                          ? "text-warning bg-warning/10"
                          : "text-text-tertiary bg-border/20"
                      )}>
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
