"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { Plus, Pencil, Trash2, Target, GraduationCap } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { GoalDialog } from "@/components/academic/academic-dialogs"
import { queryKeys } from "@/lib/query/keys"
import { cn, parseDateOnly } from "@/lib/utils"
import type { StudyGoal } from "@/types/database"
import type { AcademicSummary } from "@/lib/academic/types"

interface GoalSectionProps {
  goals: StudyGoal[]
  subjects: { id: string; name: string; color: string }[]
  assignments: AcademicSummary["assignments"]
  loading?: boolean
}

export function GoalSection({ goals, subjects, assignments, loading }: GoalSectionProps) {
  const qc = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<StudyGoal | null>(null)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()) }, [])

  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.academic })

  const assignmentStats = useMemo(() => {
    const map = new Map<string, { done: number; total: number }>()
    assignments.forEach((a) => {
      if (!a.subject_id) return
      const entry = map.get(a.subject_id) || { done: 0, total: 0 }
      entry.total++
      if (a.status === "done") entry.done++
      map.set(a.subject_id, entry)
    })
    return map
  }, [assignments])

  const handleEdit = (g: StudyGoal) => { setEditing(g); setDialogOpen(true) }
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this goal?")) return
    const { deleteStudyGoal } = await import("@/lib/academic/actions")
    const res = await deleteStudyGoal(id)
    if (res.success) invalidate()
  }

  const commitProgress = async (goalId: string, progress: number) => {
    const goal = goals.find((g) => g.id === goalId)
    if (!goal || progress === goal.progress) return
    const { updateStudyGoal } = await import("@/lib/academic/actions")
    const fd = new FormData()
    fd.set("title", goal.title)
    fd.set("description", goal.description || "")
    fd.set("target_date", goal.target_date || "")
    fd.set("progress", String(progress))
    fd.set("category", goal.category)
    const res = await updateStudyGoal(goalId, fd)
    if (res.success) invalidate()
  }

  if (loading) return <LoadingGrid />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">{goals.length} goal{goals.length !== 1 ? "s" : ""}</p>
        <Button variant="primary" size="sm" onClick={() => { setEditing(null); setDialogOpen(true) }}>
          <Plus className="w-4 h-4 mr-1" /> Add Goal
        </Button>
      </div>

      {goals.length === 0 ? <EmptyGoals /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} stats={assignmentStats.get(goal.subject_id || "") || { done: 0, total: 0 }} now={now} onEdit={handleEdit} onDelete={handleDelete} onCommit={commitProgress} />
          ))}
        </div>
      )}

      <GoalDialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null) }} goal={editing} subjects={subjects} />
    </div>
  )
}

function GoalCard({ goal, stats, now, onEdit, onDelete, onCommit }: {
  goal: StudyGoal
  stats: { done: number; total: number }
  now: number | null
  onEdit: (g: StudyGoal) => void
  onDelete: (id: string) => void
  onCommit: (id: string, progress: number) => void
}) {
  const [progress, setProgress] = useState(goal.progress)
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isAuto = !!(goal.subject_id || goal.target_minutes)

  useEffect(() => setProgress(goal.progress), [goal.progress])
  useEffect(() => () => { if (commitTimer.current) clearTimeout(commitTimer.current) }, [])

  const handleSlider = (value: number) => {
    setProgress(value)
    if (commitTimer.current) clearTimeout(commitTimer.current)
    commitTimer.current = setTimeout(() => onCommit(goal.id, value), 400)
  }

  const daysLeft = goal.target_date && now
    ? Math.ceil((parseDateOnly(goal.target_date).getTime() - now) / (1000 * 60 * 60 * 24))
    : null

  return (
    <Card spacing="sm" className="group">
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0",
              goal.category === "utbk" ? "bg-purple-500/10 text-purple-400" : "bg-primary-light/10 text-primary-light")}>
              {goal.category === "utbk" ? <GraduationCap className="w-5 h-5" /> : <Target className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-text truncate">{goal.title}</p>
              {goal.description && <p className="text-xs text-text-tertiary truncate mt-0.5">{goal.description}</p>}
            </div>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0">
            <button onClick={() => onEdit(goal)} className="p-1 rounded-sm hover:bg-border/20 text-text-tertiary hover:text-text cursor-pointer"><Pencil className="w-3 h-3" /></button>
            <button onClick={() => onDelete(goal.id)} className="p-1 rounded-sm hover:bg-danger/10 text-text-tertiary hover:text-danger cursor-pointer"><Trash2 className="w-3 h-3" /></button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-text-tertiary">
              Progress
              {isAuto && (
                <span className="px-1.5 py-0.5 rounded-md bg-primary-light/10 text-primary-light text-[10px] font-medium">
                  Auto · {goal.subject_id ? "tasks" : "time"}
                </span>
              )}
            </span>
            <span className="font-medium text-text">{progress}%</span>
          </div>
          <Progress value={progress} />
          {!isAuto && (
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={(e) => handleSlider(parseInt(e.target.value))}
              className="w-full h-1.5 rounded-full appearance-none bg-border/50 cursor-pointer accent-primary-light [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-light [&::-webkit-slider-thumb]:shadow-md"
            />
          )}
          {isAuto && (
            <p className="text-[11px] text-text-tertiary">
              {goal.subject_id
                ? (stats.total === 0
                    ? "Belum ada assignments untuk subject ini. Progress dimulai setelah kamu menambahkan."
                    : `${stats.done}/${stats.total} assignments done`)
                : `From ${Math.round(goal.target_minutes! / 60)}h of study sessions`}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-text-tertiary">
          <span className={cn("px-1.5 py-0.5 rounded-md",
            goal.category === "utbk" ? "bg-purple-500/10 text-purple-400" : "bg-primary-light/10 text-primary-light")}>
            {goal.category === "utbk" ? "UTBK" : "Study"}
          </span>
          {daysLeft !== null && (
            <span className={daysLeft < 0 ? "text-red-400" : ""}>
              {daysLeft < 0 ? `${Math.abs(daysLeft)} days overdue` : `${daysLeft} days left`}
            </span>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

function EmptyGoals() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
        <Target className="w-7 h-7 text-primary-light" />
      </div>
      <h3 className="text-base font-semibold text-text mb-1">No study goals yet</h3>
      <p className="text-sm text-text-tertiary max-w-[280px]">Set big academic targets like "Lulus UTBK" or "Selesai Skripsi" and track progress.</p>
    </div>
  )
}

function LoadingGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} spacing="sm">
          <CardBody className="space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-3 w-20" />
          </CardBody>
        </Card>
      ))}
    </div>
  )
}
