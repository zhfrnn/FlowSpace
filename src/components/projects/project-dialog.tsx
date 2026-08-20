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
import { Select } from "@/components/ui/select"
import { useCreateProject, useUpdateProject } from "@/lib/query/hooks"

const colorOptions = [
  "#22C55E", "#3B82F6", "#F59E0B", "#EF4444",
  "#8B5CF6", "#EC4899", "#14B8A6", "#F97316",
]

interface ProjectFormData {
  id?: string
  name: string
  description: string
  color: string
  deadline: string
  status?: string
}

interface ProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project?: ProjectFormData | null
}

export function ProjectDialog({ open, onOpenChange, project }: ProjectDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const [selectedColor, setSelectedColor] = useState(project?.color || "#22C55E")
  const [status, setStatus] = useState(project?.status || "active")
  const createMutation = useCreateProject()
  const updateMutation = useUpdateProject()
  const isEditing = !!project?.id

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      if (isEditing && project?.id) {
        await updateMutation.mutateAsync({ projectId: project.id, formData })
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
          <DialogTitle>{isEditing ? "Edit Project" : "New Project"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update your project details." : "Create a new project to organize your tasks."}
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Project Name</Label>
            <Input
              id="name"
              name="name"
              defaultValue={project?.name || ""}
              placeholder="e.g. Website Redesign"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              name="description"
              defaultValue={project?.description || ""}
              placeholder="What is this project about?"
              rows={3}
              className="flex w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm text-text placeholder:text-text-secondary/40 focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Color</Label>
            <input type="hidden" name="color" value={selectedColor} />
            <div className="flex items-center gap-2">
              {colorOptions.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-lg border-2 transition-all duration-200 cursor-pointer ${
                    selectedColor === color ? "border-white scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deadline">Deadline</Label>
            <Input
              id="deadline"
              name="deadline"
              type="date"
              defaultValue={project?.deadline?.split("T")[0] || ""}
            />
          </div>

          {isEditing && (
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select
                value={status}
                onChange={setStatus}
                name="status"
                options={[
                  { value: "active", label: "Active" },
                  { value: "completed", label: "Completed" },
                  { value: "archived", label: "Archived" },
                ]}
                className="flex h-11 w-full rounded-xl bg-card border border-border px-4 text-sm text-text focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {isEditing ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
