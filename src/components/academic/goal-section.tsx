"use client"

import { useState, useEffect } from "react"
import { Plus, Pencil, Trash2, Target, GraduationCap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { GoalDialog } from "@/components/academic/academic-dialogs"
import { cn } from "@/lib/utils"
import type { StudyGoal } from "@/types/database"

interface GoalSectionProps {
  goals: StudyGoal[]
  loading?: boolean
}

export function GoalSection({ goals, loading }: GoalSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<StudyGoal | null>(null)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()) }, [])

  const handleEdit = (g: StudyGoal) => { setEditing(g); setDialogOpen(true) }
  const handleDelete = async (id: string) => {
    const { deleteStudyGoal } = await import("@/lib/academic/actions")
    await deleteStudyGoal(id)
  }

  const handleProgressChange = async (goalId: string, progress: number) => {
    const goal = goals.find((g) => g.id === goalId)
    if (!goal) return
    const { updateStudyGoal } = await import("@/lib/academic/actions")
    const fd = new FormData()
    fd.set("title", goal.title)
    fd.set("description", goal.description || "")
    fd.set("target_date", goal.target_date || "")
    fd.set("progress", String(progress))
    fd.set("category", goal.category)
    await updateStudyGoal(goalId, fd)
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
          {goals.map((goal) => {
            const daysLeft = goal.target_date && now
              ? Math.ceil((new Date(goal.target_date).getTime() - now) / (1000 * 60 * 60 * 24))
              : null

            return (
              <Card key={goal.id} spacing="sm" className="group">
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
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => handleEdit(goal)} className="p-1 rounded-sm hover:bg-border/20 text-text-tertiary hover:text-text cursor-pointer"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => handleDelete(goal.id)} className="p-1 rounded-sm hover:bg-danger/10 text-text-tertiary hover:text-danger cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-tertiary">Progress</span>
                      <span className="font-medium text-text">{goal.progress}%</span>
                    </div>
                    <Progress value={goal.progress} />
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={goal.progress}
                      onChange={(e) => handleProgressChange(goal.id, parseInt(e.target.value))}
                      className="w-full h-1.5 rounded-full appearance-none bg-border/50 cursor-pointer accent-primary-light [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-light [&::-webkit-slider-thumb]:shadow-md"
                    />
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
          })}
        </div>
      )}

      <GoalDialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null) }} goal={editing} />
    </div>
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
