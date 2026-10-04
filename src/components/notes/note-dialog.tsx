"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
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
import { useCreateNote } from "@/lib/query/hooks"

interface NoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects?: { id: string; name: string; color: string }[]
}

export function NoteDialog({ open, onOpenChange, projects }: NoteDialogProps) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [projectId, setProjectId] = useState("")
  const createMutation = useCreateNote()

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      const result = await createMutation.mutateAsync(formData)
      if (result?.id) {
        onOpenChange(false)
        router.push(`/notes/${result.id}`)
      } else {
        onOpenChange(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Note</DialogTitle>
          <DialogDescription>Create a new note.</DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="Note title..." required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="content">Content (optional)</Label>
            <textarea
              id="content"
              name="content"
              placeholder="Start writing..."
              rows={4}
              className="flex w-full rounded-xl bg-card border border-border px-4 py-2.5 text-sm text-text placeholder:text-text-secondary/40 focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tags">Tags (comma separated, optional)</Label>
            <Input id="tags" name="tags" placeholder="research, network, exam..." />
          </div>

          {projects && projects.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="project_id">Project (optional)</Label>
              <Select
                value={projectId}
                onChange={setProjectId}
                name="project_id"
                options={[{ value: "", label: "No project" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]}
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
              Create Note
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
