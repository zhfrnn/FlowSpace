"use client"

import { useState, useEffect } from "react"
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
import { useCreateHabit, useUpdateHabit } from "@/lib/query/hooks"
import { HABIT_CATEGORIES } from "@/lib/habits/categories"
import { cn } from "@/lib/utils"
import { Check } from "lucide-react"

const colorOptions = [
  { value: "#22C55E", label: "Green" },
  { value: "#3B82F6", label: "Blue" },
  { value: "#F59E0B", label: "Amber" },
  { value: "#EF4444", label: "Red" },
  { value: "#8B5CF6", label: "Purple" },
  { value: "#EC4899", label: "Pink" },
  { value: "#14B8A6", label: "Teal" },
  { value: "#F97316", label: "Orange" },
]

interface HabitFormData {
  id?: string
  name: string
  description: string
  color: string
  category?: string
}

interface HabitDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  habit?: HabitFormData | null
}

export function HabitDialog({ open, onOpenChange, habit }: HabitDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [selectedColor, setSelectedColor] = useState("#22C55E")
  const [category, setCategory] = useState<string>("routine")

  useEffect(() => {
    if (open) {
      setName(habit?.name || "")
      setDescription(habit?.description || "")
      setSelectedColor(habit?.color || "#22C55E")
      setCategory(habit?.category || "routine")
      setError(null)
    }
  }, [open, habit])

  const createMutation = useCreateHabit()
  const updateMutation = useUpdateHabit()
  const isEditing = !!habit?.id

  const previewName = name.trim() || "Habit Name"
  const previewDesc = description.trim() || "Description"

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      if (isEditing && habit?.id) {
        await updateMutation.mutateAsync({ habitId: habit.id, formData })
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
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Habit" : "New Habit"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update your habit details below." : "Create a new habit to track daily."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-[1fr_200px]">
          {/* ── Form ── */}
          <form action={handleSubmit} className="space-y-4">
            <input type="hidden" name="name" value={name} />
            <input type="hidden" name="description" value={description} />
            <input type="hidden" name="color" value={selectedColor} />
            <input type="hidden" name="category" value={category} />

            <div className="space-y-1.5">
              <Label htmlFor="name">Habit Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Morning Meditation"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Description (optional)</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's this habit about?"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <div className="grid grid-cols-3 gap-2">
                {HABIT_CATEGORIES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCategory(value)}
                    className={cn(
                      "px-2 py-2 rounded-lg border text-tiny font-medium transition-all duration-150 cursor-pointer leading-tight",
                      category === value
                        ? "border-primary-light/60 bg-primary-light/10 text-text"
                        : "border-border/50 bg-transparent text-text-secondary hover:border-border-light hover:text-text"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="grid grid-cols-4 gap-2">
                {colorOptions.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSelectedColor(value)}
                    className={cn(
                      "relative w-full aspect-square rounded-xl border-2 transition-all duration-200 cursor-pointer flex items-center justify-center",
                      selectedColor === value
                        ? "border-white scale-105 ring-2 ring-white/20 shadow-glow"
                        : "border-transparent hover:scale-105 hover:border-white/20"
                    )}
                    style={{ backgroundColor: value }}
                    title={label}
                  >
                    {selectedColor === value && (
                      <Check className="w-4 h-4 text-white drop-shadow-md" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={!name.trim()}>
                {isEditing ? "Save Changes" : "Create Habit"}
              </Button>
            </div>
          </form>

          {/* ── Live Preview (Desktop) ── */}
          <div className="hidden sm:block">
            <Label>Preview</Label>
            <div className="mt-1.5 rounded-xl border border-border/50 bg-card p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-base font-bold shrink-0"
                  style={{ backgroundColor: `${selectedColor}20`, color: selectedColor }}
                >
                  {previewName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text truncate">{previewName}</p>
                  <p className="text-xs text-text-secondary truncate">{previewDesc}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {Array.from({ length: 7 }, (_, i) => (
                  <div
                    key={i}
                    className="flex-1 h-[18px] rounded-[4px] transition-colors duration-300"
                    style={{
                      backgroundColor: i < 3
                        ? selectedColor
                        : "rgba(255,255,255,0.06)",
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-text-tertiary">
                <span>Today</span>
                <span className="font-medium" style={{ color: selectedColor }}>3/7 completed</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Live Preview (Mobile) ── */}
        <div className="sm:hidden">
          <Label>Preview</Label>
          <div className="mt-1.5 rounded-xl border border-border/50 bg-card p-4 flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
              style={{ backgroundColor: `${selectedColor}20`, color: selectedColor }}
            >
              {previewName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text truncate">{previewName}</p>
              <p className="text-xs text-text-secondary truncate">{previewDesc}</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
