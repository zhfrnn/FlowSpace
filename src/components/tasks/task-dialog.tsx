"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCreateTask, useUpdateTask } from "@/lib/query/hooks"

interface TaskFormData {
  id?: string
  title: string
  description: string
  priority: string
  status: string
  due_date: string
  tags: string
  project_id?: string
}

interface TaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: TaskFormData | null
  projects?: { id: string; name: string; color: string }[]
  defaultProjectId?: string
}

export function TaskDialog({ open, onOpenChange, task, projects, defaultProjectId }: TaskDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const [selectedProject, setSelectedProject] = useState(task?.project_id || defaultProjectId || "")
  const createMutation = useCreateTask()
  const updateMutation = useUpdateTask()
  const isEditing = !!task?.id

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      if (isEditing && task?.id) {
        await updateMutation.mutateAsync({ taskId: task.id, formData })
      } else {
        await createMutation.mutateAsync(formData)
      }
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Task" : "New Task"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update your task details." : "Add a new task to your list."}
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <input type="hidden" name="project_id" value={selectedProject} />

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              defaultValue={task?.title || ""}
              placeholder="What needs to be done?"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              name="description"
              defaultValue={task?.description || ""}
              placeholder="Add details..."
              rows={3}
              className="flex w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm text-text placeholder:text-text-secondary/40 focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200 resize-none"
            />
          </div>

          {/* Project */}
          {projects && projects.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="project_id">Project</Label>
              <select
                id="project_id"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="flex h-11 w-full rounded-xl bg-card border border-border px-4 text-sm text-text focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
              >
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Priority + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                name="priority"
                defaultValue={task?.priority || "medium"}
                className="flex h-11 w-full rounded-xl bg-card border border-border px-4 text-sm text-text focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                defaultValue={task?.status || "todo"}
                className="flex h-11 w-full rounded-xl bg-card border border-border px-4 text-sm text-text focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
              >
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          {/* Due Date */}
          <div className="space-y-1.5">
            <Label htmlFor="due_date">Due Date</Label>
            <Input
              id="due_date"
              name="due_date"
              type="date"
              defaultValue={task?.due_date?.split("T")[0] || ""}
            />
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label htmlFor="tags">Tags</Label>
            <Input
              id="tags"
              name="tags"
              defaultValue={task?.tags || ""}
              placeholder="work, design, urgent"
            />
            <p className="text-xs text-text-secondary">Separate tags with commas</p>
          </div>

          {error && (
            <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {isEditing ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
