"use client"

import { useRouter } from "next/navigation"
import { Target, CheckCircle2, ArrowLeftRight, ExternalLink, BellOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { useToggleTask } from "@/lib/query/hooks"
import type { TaskRow } from "@/lib/tasks/queries"
import { cn } from "@/lib/utils"

const PRIORITY_TINT: Record<string, { badge: string; label: string }> = {
  urgent: { badge: "bg-danger/10 text-danger border-danger/20", label: "Urgent" },
  high: { badge: "bg-warning/10 text-warning border-warning/20", label: "High" },
  medium: { badge: "bg-info/10 text-info border-info/20", label: "Medium" },
  low: { badge: "bg-success/10 text-success border-success/20", label: "Low" },
}

interface FocusPanelProps {
  tasks: TaskRow[]
  projects: { id: string; name: string }[]
  linkedTaskId: string | null
  onLink: (taskId: string | null) => void
  dnd: boolean
  onToggleDnd: () => void
}

export function FocusPanel({ tasks, projects, linkedTaskId, onLink, dnd, onToggleDnd }: FocusPanelProps) {
  const router = useRouter()
  const toggleTask = useToggleTask()

  const openTasks = tasks.filter((t) => t.status !== "done")
  const task = tasks.find((t) => t.id === linkedTaskId) ?? null
  const project = task?.project_id ? projects.find((p) => p.id === task.project_id) : null

  const options = [
    // ponytail: opsi "" = free focus / un-link — handler onChange sudah map "" → null
    { value: "", label: "No linked task (free focus)" },
    ...openTasks.map((t) => ({
      value: t.id,
      label: t.title.length > 48 ? `${t.title.slice(0, 48)}...` : t.title,
    })),
  ]

  const handleComplete = () => {
    if (!task || task.status === "done") return
    toggleTask.mutate(
      { taskId: task.id, currentStatus: task.status },
      {
        onSuccess: () => {
          onLink(null)
        },
      }
    )
  }

  return (
    <div className="rounded-xl glass border border-border/20 p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
            <Target className="w-3.5 h-3.5 text-primary-light" />
          </div>
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Focusing On</h3>
        </div>
        {project && (
          <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-md bg-border/30 text-text-secondary truncate max-w-[45%]">
            {project.name}
          </span>
        )}
      </div>

      {task ? (
        <div className="mb-4">
          <div className="flex items-start gap-2 mb-2">
            <p className="text-sm font-semibold text-text leading-snug flex-1 min-w-0">{task.title}</p>
            <span
              className={cn(
                "shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border",
                (PRIORITY_TINT[task.priority] || PRIORITY_TINT.medium).badge
              )}
            >
              {(PRIORITY_TINT[task.priority] || PRIORITY_TINT.medium).label}
            </span>
          </div>
          {task.description && (
            <p className="hidden sm:block text-xs text-text-secondary/70 leading-relaxed line-clamp-2 mb-2">
              {task.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-tiny text-text-tertiary">
            {task.due_date && (
              <span>Due {new Date(task.due_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
            )}
            <span>+20 XP on completion</span>
          </div>
        </div>
      ) : (
        <p className="text-xs text-text-secondary/70 leading-relaxed mb-4">
          Free focus. Link a task any time to attribute this session.
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 mb-4">
        <Button
          size="sm"
          variant="primary"
          onClick={handleComplete}
          disabled={!task || task.status === "done" || toggleTask.isPending}
          className="gap-1.5 flex-1"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {task?.status === "done" ? "Completed" : "Mark Complete"}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => router.push("/tasks")} className="gap-1.5 hidden sm:inline-flex">
          <ExternalLink className="w-3.5 h-3.5" />
          Open
        </Button>
      </div>

      {/* Switch task */}
      <div className="flex items-center gap-2">
        <ArrowLeftRight className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
        <Select
          value={linkedTaskId ?? ""}
          onChange={(v) => onLink(v === "" ? null : v)}
          options={options}
          placeholder="Switch linked task..."
          className="flex-1 min-w-0 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-xs text-text hover:bg-card transition-colors"
        />
      </div>

      {/* DND toggle */}
      <label className="flex items-center gap-2.5 mt-4 pt-4 border-t border-border/40 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={dnd}
          onChange={onToggleDnd}
          className="accent-primary-light w-3.5 h-3.5 cursor-pointer"
        />
        <BellOff className={cn("w-3.5 h-3.5", dnd ? "text-primary-light" : "text-text-tertiary")} />
        <span className="text-xs text-text-secondary">Block notifications</span>
      </label>
    </div>
  )
}
