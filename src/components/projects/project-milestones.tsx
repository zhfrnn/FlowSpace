"use client"

import { useState } from "react"
import {
  Plus,
  Circle,
  CheckCircle2,
  Dot,
  Calendar,
  MoreHorizontal,
  Trash2,
  Edit3,
  Flag,
} from "lucide-react"
import { motion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  useProjectMilestones,
  useCreateMilestone,
  useUpdateMilestone,
  useDeleteMilestone,
} from "@/lib/query/hooks"
import type { ProjectMilestone } from "@/types/database"
import { cn, formatDateShort } from "@/lib/utils"

const statusMeta = {
  completed: { label: "Completed", variant: "success" as const, icon: CheckCircle2, iconClass: "text-success", dotClass: "bg-success" },
  active: { label: "Active", variant: "default" as const, icon: Dot, iconClass: "text-primary-light", dotClass: "bg-primary-light" },
  upcoming: { label: "Upcoming", variant: "neutral" as const, icon: Circle, iconClass: "text-text-tertiary", dotClass: "bg-border" },
}

const CYCLE: ProjectMilestone["status"][] = ["upcoming", "active", "completed"]

interface MilestoneFormData {
  id?: string
  title: string
  due_date: string
}

export function ProjectMilestones({ projectId }: { projectId: string }) {
  const { data: milestones = [] } = useProjectMilestones(projectId)
  const createMutation = useCreateMilestone()
  const updateMutation = useUpdateMilestone()
  const deleteMutation = useDeleteMilestone()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<MilestoneFormData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activeIdx = milestones.findIndex((m) => m.status === "active")
  const phaseLabel =
    milestones.length > 0
      ? `Phase ${activeIdx >= 0 ? activeIdx + 1 : milestones.filter((m) => m.status === "completed").length} of ${milestones.length}`
      : null

  const handleCreate = () => {
    setEditing(null)
    setError(null)
    setDialogOpen(true)
  }

  const handleEdit = (m: ProjectMilestone) => {
    setEditing({ id: m.id, title: m.title, due_date: m.due_date || "" })
    setError(null)
    setDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    if (!window.confirm("Delete this milestone?")) return
    deleteMutation.mutate({ milestoneId: id, projectId })
  }

  const cycleStatus = (m: ProjectMilestone) => {
    const next = CYCLE[(CYCLE.indexOf(m.status) + 1) % CYCLE.length]
    updateMutation.mutate({
      milestoneId: m.id,
      projectId,
      patch: { status: next },
    })
  }

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      if (editing?.id) {
        await updateMutation.mutateAsync({
          milestoneId: editing.id,
          projectId,
          patch: {
            title: (formData.get("title") as string) || editing.title,
            due_date: (formData.get("due_date") as string) || null,
          },
        })
      } else {
        await createMutation.mutateAsync({ formData, projectId })
      }
      setDialogOpen(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong")
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-section-title text-text">Project Milestones & Deliverables</h2>
          {phaseLabel && (
            <p className="text-xs text-text-tertiary mt-0.5">{phaseLabel}</p>
          )}
        </div>
        <Button onClick={handleCreate} variant="primary" size="sm" className="gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          Milestone
        </Button>
      </div>

      {milestones.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 rounded-xl glass border border-border/20">
          <Flag className="w-8 h-8 mb-3 text-text-tertiary opacity-30" />
          <p className="text-sm font-medium text-text-secondary">No milestones yet</p>
          <p className="text-xs text-text-tertiary mt-1">Break your project into phases</p>
          <Button onClick={handleCreate} variant="ghost" size="sm" className="mt-4 text-primary-light gap-1">
            <Plus className="w-3.5 h-3.5" />
            Add Milestone
          </Button>
        </div>
      ) : (
        <div className="space-y-0">
          {milestones.map((m, i) => {
            const meta = statusMeta[m.status]
            const Icon = meta.icon
            const isLast = i === milestones.length - 1
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex gap-4 group"
              >
                <div className="flex flex-col items-center shrink-0">
                  <div
                    className={cn(
                      "w-3 h-3 rounded-full ring-2 ring-card mt-1.5 shrink-0",
                      meta.dotClass
                    )}
                  />
                  {!isLast && <div className="w-px flex-1 bg-border/40 min-h-[2.5rem]" />}
                </div>
                <div className={cn("flex-1 min-w-0 pb-6", isLast && "pb-0")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-sm font-medium leading-snug",
                          m.status === "completed"
                            ? "text-text-secondary line-through"
                            : "text-text"
                        )}
                      >
                        {m.title}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap mt-1.5">
                        <button
                          onClick={() => cycleStatus(m)}
                          className="cursor-pointer"
                          title="Click to change status"
                        >
                          <Badge variant={meta.variant} className="text-tiny capitalize">
                            {meta.label}
                          </Badge>
                        </button>
                        {m.due_date && (
                          <span className="text-tiny text-text-tertiary flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDateShort(m.due_date)}
                          </span>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="p-1 rounded-md hover:bg-border/40 text-text-tertiary hover:text-text transition-colors cursor-pointer opacity-0 group-hover:opacity-100 max-md:opacity-100">
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => handleEdit(m)}>
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => handleDelete(m.id)}
                          className="text-danger focus:text-danger"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Milestone" : "New Milestone"}</DialogTitle>
            <DialogDescription>
              {editing ? "Update this milestone." : "Add a phase or deliverable checkpoint."}
            </DialogDescription>
          </DialogHeader>
          <form action={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ms-title">Title</Label>
              <Input
                id="ms-title"
                name="title"
                defaultValue={editing?.title || ""}
                placeholder="e.g. Phase 3: Failure Recovery"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ms-due">Due Date</Label>
              <Input
                id="ms-due"
                name="due_date"
                type="date"
                defaultValue={editing?.due_date || ""}
              />
            </div>
            {error && (
              <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editing ? "Save Changes" : "Add Milestone"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Compact snapshot for right column ────────────────────────────────

export function MilestoneSnapshot({
  projectId,
  onViewAll,
}: {
  projectId: string
  onViewAll: () => void
}) {
  const { data: milestones = [] } = useProjectMilestones(projectId)
  const activeIdx = milestones.findIndex((m) => m.status === "active")
  const preview = milestones.slice(0, 4)

  return (
    <div className="rounded-xl glass border border-border/20 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          Project Milestones
        </h3>
        {milestones.length > 0 && (
          <span className="text-tiny text-text-tertiary">
            Phase {activeIdx >= 0 ? activeIdx + 1 : milestones.filter((m) => m.status === "completed").length} of {milestones.length}
          </span>
        )}
      </div>
      {milestones.length === 0 ? (
        <p className="text-xs text-text-tertiary">No milestones yet.</p>
      ) : (
        <div className="space-y-3">
          {preview.map((m) => (
            <div key={m.id} className="flex items-start gap-2.5">
              <span
                className={cn(
                  "w-2 h-2 rounded-full shrink-0 mt-1.5",
                  statusMeta[m.status].dotClass
                )}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "text-xs leading-snug",
                    m.status === "completed"
                      ? "text-text-tertiary line-through"
                      : m.status === "active"
                        ? "text-text font-medium"
                        : "text-text-secondary"
                  )}
                >
                  {m.title}
                </p>
                {m.due_date && (
                  <p className="text-tiny text-text-tertiary mt-0.5">
                    Due {formatDateShort(m.due_date)}
                  </p>
                )}
              </div>
            </div>
          ))}
          <button
            onClick={onViewAll}
            className="text-xs text-primary-light hover:underline cursor-pointer w-full text-left mt-1"
          >
            View all →
          </button>
        </div>
      )}
    </div>
  )
}
