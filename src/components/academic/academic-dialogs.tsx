"use client"

import { useState, useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { queryKeys } from "@/lib/query/keys"
import { cn } from "@/lib/utils"
import { Check } from "lucide-react"
import type { Subject, Assignment, Exam, StudyGoal } from "@/types/database"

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

const priorityOptions = [
  { value: "low", label: "Low", class: "bg-blue-500/10 text-blue-400" },
  { value: "medium", label: "Medium", class: "bg-amber-500/10 text-amber-400" },
  { value: "high", label: "High", class: "bg-orange-500/10 text-orange-400" },
  { value: "urgent", label: "Urgent", class: "bg-red-500/10 text-red-400" },
]

const readinessOptions = [
  { value: "low", label: "Not Ready", class: "bg-red-500/10 text-red-400" },
  { value: "medium", label: "Getting There", class: "bg-amber-500/10 text-amber-400" },
  { value: "high", label: "Ready", class: "bg-green-500/10 text-green-400" },
]

// ── Subject Dialog ────────────────────────────────────────────────────────

interface SubjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject?: Subject | null
}

export function SubjectDialog({ open, onOpenChange, subject }: SubjectDialogProps) {
  const qc = useQueryClient()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [color, setColor] = useState("#8B5CF6")
  const [error, setError] = useState<string | null>(null)
  const isEditing = !!subject?.id

  useEffect(() => {
    if (open) {
      setName(subject?.name || "")
      setDescription(subject?.description || "")
      setColor(subject?.color || "#8B5CF6")
      setError(null)
    }
  }, [open, subject])

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      const { createSubject, updateSubject } = await import("@/lib/academic/actions")
      if (isEditing && subject?.id) {
        const res = await updateSubject(subject.id, formData)
        if (res.error) { setError(res.error); return }
      } else {
        const res = await createSubject(formData)
        if (res.error) { setError(res.error); return }
      }
      qc.invalidateQueries({ queryKey: queryKeys.academic })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Subject" : "New Subject"}</DialogTitle>
          <DialogDescription>{isEditing ? "Update subject details." : "Add a new subject or course."}</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <input type="hidden" name="name" value={name} />
          <input type="hidden" name="description" value={description} />
          <input type="hidden" name="color" value={color} />

          <div className="space-y-1.5">
            <Label htmlFor="subj-name">Subject Name</Label>
            <Input id="subj-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Calculus" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subj-desc">Description (optional)</Label>
            <Input id="subj-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Course description" />
          </div>
          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="grid grid-cols-4 gap-2">
              {colorOptions.map(({ value, label }) => (
                <button key={value} type="button" onClick={() => setColor(value)}
                  className={cn("relative aspect-square rounded-xl border-2 transition-all cursor-pointer flex items-center justify-center", color === value ? "border-white scale-105 ring-2 ring-white/20" : "border-transparent hover:scale-105")}
                  style={{ backgroundColor: value }} title={label}>
                  {color === value && <Check className="w-4 h-4 text-white drop-shadow-md" />}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!name.trim()}>{isEditing ? "Save" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Assignment Dialog ─────────────────────────────────────────────────────

interface AssignmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment?: Assignment | null
  subjects: { id: string; name: string; color: string }[]
}

export function AssignmentDialog({ open, onOpenChange, assignment, subjects }: AssignmentDialogProps) {
  const qc = useQueryClient()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [subjectId, setSubjectId] = useState("")
  const [weight, setWeight] = useState("1")
  const [priority, setPriority] = useState("medium")
  const [dueDate, setDueDate] = useState("")
  const [error, setError] = useState<string | null>(null)
  const isEditing = !!assignment?.id

  useEffect(() => {
    if (open) {
      setTitle(assignment?.title || "")
      setDescription(assignment?.description || "")
      setSubjectId(assignment?.subject_id || "")
      setWeight(String(assignment?.weight || 1))
      setPriority(assignment?.priority || "medium")
      setDueDate(assignment?.due_date ? assignment.due_date.slice(0, 16) : "")
      setError(null)
    }
  }, [open, assignment])

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      const { createAssignment, updateAssignment } = await import("@/lib/academic/actions")
      if (isEditing && assignment?.id) {
        const res = await updateAssignment(assignment.id, formData)
        if (res.error) { setError(res.error); return }
      } else {
        const res = await createAssignment(formData)
        if (res.error) { setError(res.error); return }
      }
      qc.invalidateQueries({ queryKey: queryKeys.academic })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Assignment" : "New Assignment"}</DialogTitle>
          <DialogDescription>{isEditing ? "Update assignment details." : "Add a new assignment or task."}</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="description" value={description} />
          <input type="hidden" name="subject_id" value={subjectId} />
          <input type="hidden" name="weight" value={weight} />
          <input type="hidden" name="priority" value={priority} />
          <input type="hidden" name="due_date" value={dueDate} />

          <div className="space-y-1.5">
            <Label htmlFor="assign-title">Title</Label>
            <Input id="assign-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Midterm Paper" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="assign-desc">Description (optional)</Label>
            <Input id="assign-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details about this assignment" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="assign-subject">Subject</Label>
              <Select
                value={subjectId}
                onChange={setSubjectId}
                options={[{ value: "", label: "No subject" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]}
                className="w-full h-10 rounded-xl bg-card border border-border px-3 text-sm text-text outline-none focus:border-primary-light/50 transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assign-weight">Weight</Label>
              <Input id="assign-weight" type="number" min="1" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <div className="flex gap-1">
                {priorityOptions.map((opt) => (
                  <button key={opt.value} type="button" onClick={() => setPriority(opt.value)}
                    className={cn("flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer", priority === opt.value ? opt.class + " ring-1 ring-white/10" : "text-text-tertiary hover:text-text-secondary bg-border/20")}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assign-due">Due Date</Label>
              <Input id="assign-due" type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!title.trim()}>{isEditing ? "Save" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Exam Dialog ──────────────────────────────────────────────────────────

interface ExamDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exam?: Exam | null
  subjects: { id: string; name: string; color: string }[]
}

export function ExamDialog({ open, onOpenChange, exam, subjects }: ExamDialogProps) {
  const qc = useQueryClient()
  const [title, setTitle] = useState("")
  const [subjectId, setSubjectId] = useState("")
  const [examDate, setExamDate] = useState("")
  const [targetScore, setTargetScore] = useState("")
  const [score, setScore] = useState("")
  const [readiness, setReadiness] = useState("low")
  const [notes, setNotes] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [error, setError] = useState<string | null>(null)
  const isEditing = !!exam?.id

  useEffect(() => {
    if (open) {
      setTitle(exam?.title || "")
      setSubjectId(exam?.subject_id || "")
      setExamDate(exam?.exam_date ? exam.exam_date.split(/[T ]/)[0] : "")
      setTargetScore(exam?.target_score?.toString() || "")
      setScore(exam?.score?.toString() || "")
      setReadiness(exam?.readiness_level || "low")
      setNotes(exam?.notes || "")
      setStartTime(exam?.start_time ? exam.start_time.slice(0, 5) : "")
      setEndTime(exam?.end_time ? exam.end_time.slice(0, 5) : "")
      setError(null)
    }
  }, [open, exam])

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      const { createExam, updateExam } = await import("@/lib/academic/actions")
      if (isEditing && exam?.id) {
        const res = await updateExam(exam.id, formData)
        if (res.error) { setError(res.error); return }
      } else {
        const res = await createExam(formData)
        if (res.error) { setError(res.error); return }
      }
      qc.invalidateQueries({ queryKey: queryKeys.academic })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Exam" : "New Exam"}</DialogTitle>
          <DialogDescription>{isEditing ? "Update exam details." : "Add an upcoming exam."}</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="subject_id" value={subjectId} />
          <input type="hidden" name="exam_date" value={examDate} />
          <input type="hidden" name="score" value={score} />
          <input type="hidden" name="target_score" value={targetScore} />
          <input type="hidden" name="readiness_level" value={readiness} />
          <input type="hidden" name="notes" value={notes} />
          <input type="hidden" name="start_time" value={startTime} />
          <input type="hidden" name="end_time" value={endTime} />

          <div className="space-y-1.5">
            <Label htmlFor="exam-title">Exam Title</Label>
            <Input id="exam-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. UTBK Saintek" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exam-subject">Subject</Label>
              <Select
                value={subjectId}
                onChange={setSubjectId}
                options={[{ value: "", label: "General" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]}
                className="w-full h-10 rounded-xl bg-card border border-border px-3 text-sm text-text outline-none focus:border-primary-light/50 transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exam-date">Exam Date</Label>
              <Input id="exam-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exam-start-time">Start Time (optional)</Label>
              <Input id="exam-start-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exam-end-time">End Time (optional)</Label>
              <Input id="exam-end-time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exam-target">Target Score</Label>
              <Input id="exam-target" type="number" min="0" max="1000" value={targetScore} onChange={(e) => setTargetScore(e.target.value)} placeholder="e.g. 600" />
            </div>
            <div className="space-y-1.5">
              <Label>Readiness</Label>
              <div className="flex gap-1">
                {readinessOptions.map((opt) => (
                  <button key={opt.value} type="button" onClick={() => setReadiness(opt.value)}
                    className={cn("flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer", readiness === opt.value ? opt.class + " ring-1 ring-white/10" : "text-text-tertiary hover:text-text-secondary bg-border/20")}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {isEditing && (
            <div className="space-y-1.5">
              <Label htmlFor="exam-score">Score</Label>
              <Input id="exam-score" type="number" min="0" max="1000" value={score} onChange={(e) => setScore(e.target.value)} placeholder="e.g. 650" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="exam-notes">Notes (optional)</Label>
            <Input id="exam-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Study notes, topics to cover..." />
          </div>
          {error && <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!title.trim() || !examDate}>{isEditing ? "Save" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Study Goal Dialog ────────────────────────────────────────────────────

type GoalProgressMode = "manual" | "time" | "tasks"

const progressModeOptions: { value: GoalProgressMode; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "time", label: "Study time" },
  { value: "tasks", label: "Subject" },
]

interface GoalDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  goal?: StudyGoal | null
  subjects: { id: string; name: string; color: string }[]
}

export function GoalDialog({ open, onOpenChange, goal, subjects }: GoalDialogProps) {
  const qc = useQueryClient()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [targetDate, setTargetDate] = useState("")
  const [category, setCategory] = useState<"study" | "utbk">("study")
  const [progressMode, setProgressMode] = useState<GoalProgressMode>("manual")
  const [targetHours, setTargetHours] = useState("")
  const [subjectId, setSubjectId] = useState("")
  const [error, setError] = useState<string | null>(null)
  const isEditing = !!goal?.id

  useEffect(() => {
    if (open) {
      setTitle(goal?.title || "")
      setDescription(goal?.description || "")
      setTargetDate(goal?.target_date ? goal.target_date.slice(0, 16) : "")
      setCategory(goal?.category || "study")
      setProgressMode(goal?.subject_id ? "tasks" : goal?.target_minutes ? "time" : "manual")
      setTargetHours(goal?.target_minutes ? String(goal.target_minutes / 60) : "")
      setSubjectId(goal?.subject_id || "")
      setError(null)
    }
  }, [open, goal])

  async function handleSubmit(formData: FormData) {
    setError(null)
    try {
      const { createStudyGoal, updateStudyGoal } = await import("@/lib/academic/actions")
      if (isEditing && goal?.id) {
        const res = await updateStudyGoal(goal.id, formData)
        if (res.error) { setError(res.error); return }
      } else {
        const res = await createStudyGoal(formData)
        if (res.error) { setError(res.error); return }
      }
      qc.invalidateQueries({ queryKey: queryKeys.academic })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Study Goal" : "New Study Goal"}</DialogTitle>
          <DialogDescription>{isEditing ? "Update your study goal." : "Set a new academic target."}</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="description" value={description} />
          <input type="hidden" name="target_date" value={targetDate} />
          <input type="hidden" name="category" value={category} />
          <input type="hidden" name="target_minutes" value={progressMode === "time" ? String(Math.round(parseFloat(targetHours || "0") * 60)) : ""} />
          <input type="hidden" name="subject_id" value={progressMode === "tasks" ? subjectId : ""} />

          <div className="space-y-1.5">
            <Label htmlFor="goal-title">Goal Title</Label>
            <Input id="goal-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lulus UTBK 2027" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-desc">Description (optional)</Label>
            <Input id="goal-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's this goal about?" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="goal-date">Target Date</Label>
              <Input id="goal-date" type="datetime-local" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <div className="flex gap-1">
                {[{ value: "study", label: "Study" }, { value: "utbk", label: "UTBK" }].map((opt) => (
                  <button key={opt.value} type="button" onClick={() => setCategory(opt.value as "study" | "utbk")}
                    className={cn("flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer", category === opt.value ? "bg-primary-light/10 text-primary-light ring-1 ring-primary-light/20" : "text-text-tertiary hover:text-text-secondary bg-border/20")}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Progress tracking</Label>
            <div className="flex gap-1">
              {progressModeOptions.map((opt) => (
                <button key={opt.value} type="button" onClick={() => setProgressMode(opt.value)}
                  className={cn("flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer", progressMode === opt.value ? "bg-primary-light/10 text-primary-light ring-1 ring-primary-light/20" : "text-text-tertiary hover:text-text-secondary bg-border/20")}>
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-text-tertiary">
              {progressMode === "manual" && "You drag the slider to update progress."}
              {progressMode === "time" && "Progress updates automatically from your study sessions."}
              {progressMode === "tasks" && "Progress updates automatically when this subject's assignments are done."}
            </p>
          </div>

          {progressMode === "time" && (
            <div className="space-y-1.5">
              <Label htmlFor="goal-hours">Target study time (hours)</Label>
              <Input id="goal-hours" type="number" min="1" step="0.5" value={targetHours} onChange={(e) => setTargetHours(e.target.value)} placeholder="e.g. 30" required />
            </div>
          )}

          {progressMode === "tasks" && (
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select
                value={subjectId}
                onChange={setSubjectId}
                options={subjects.map((s) => ({ value: s.id, label: s.name }))}
                className="w-full h-10 rounded-xl bg-card border border-border px-3 text-sm text-text outline-none focus:border-primary-light/50 transition-colors"
              />
            </div>
          )}

          {error && <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!title.trim() || (progressMode === "tasks" && !subjectId)}>{isEditing ? "Save" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
