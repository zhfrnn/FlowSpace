"use client"

import { useState, useMemo, useEffect } from "react"
import { Plus, Pencil, Trash2, Calendar, Timer, Target, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { ExamDialog } from "@/components/academic/academic-dialogs"
import { cn, parseDateOnly, formatDateShort } from "@/lib/utils"
import type { Exam, Subject } from "@/types/database"

const readinessConfig = {
  high: { label: "Ready", class: "bg-green-500/10 text-green-400" },
  medium: { label: "Getting There", class: "bg-amber-500/10 text-amber-400" },
  low: { label: "Not Ready", class: "bg-red-500/10 text-red-400" },
}

interface ExamSectionProps {
  exams: Exam[]
  subjects: { id: string; name: string; color: string }[]
  loading?: boolean
  onRefresh?: () => void
}

export function ExamSection({ exams, subjects, loading, onRefresh }: ExamSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Exam | null>(null)
  const [now, setNow] = useState<number | null>(null)
  const [completingId, setCompletingId] = useState<string | null>(null)
  const [scoreInput, setScoreInput] = useState("")
  useEffect(() => { setNow(Date.now()) }, [])

  const subjectMap = useMemo(() => {
    const m = new Map<string, { name: string; color: string }>()
    subjects.forEach((s) => m.set(s.id, s))
    return m
  }, [subjects])

  const sorted = useMemo(() => {
    return [...exams].sort((a, b) => parseDateOnly(a.exam_date).getTime() - parseDateOnly(b.exam_date).getTime())
  }, [exams])

  const handleEdit = (item: Exam) => { setEditing(item); setDialogOpen(true) }
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this exam?")) return
    const { deleteExam } = await import("@/lib/academic/actions")
    const res = await deleteExam(id)
    if (res.success) onRefresh?.()
  }

  const handleComplete = async (id: string) => {
    const score = parseFloat(scoreInput)
    if (isNaN(score) || score < 0) return
    const { completeExam } = await import("@/lib/academic/actions")
    const res = await completeExam(id, score)
    if (res.success) {
      setCompletingId(null)
      setScoreInput("")
      onRefresh?.()
    }
  }

  if (loading) return <LoadingGrid />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">{exams.length} exam{exams.length !== 1 ? "s" : ""}</p>
        <Button variant="primary" size="sm" onClick={() => { setEditing(null); setDialogOpen(true) }}>
          <Plus className="w-4 h-4 mr-1" /> Exam
        </Button>
      </div>

      {exams.length === 0 ? <EmptyExams /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((exam) => {
            const subject = exam.subject_id ? subjectMap.get(exam.subject_id) : null
            const config = readinessConfig[exam.readiness_level]
            const daysLeft = now ? Math.ceil((parseDateOnly(exam.exam_date).getTime() - now) / (1000 * 60 * 60 * 24)) : 0
            const passed = daysLeft < 0
            const prepProgress = exam.target_score ? Math.min(Math.round(((exam.score || 0) / exam.target_score) * 100), 100) : 0

            return (
              <Card key={exam.id} spacing="sm" className="group relative overflow-hidden">
                <div className={cn("absolute top-0 right-0 w-1 h-16 rounded-bl-xl", passed ? "bg-red-500/30" : daysLeft <= 7 ? "bg-amber-500/30" : "bg-green-500/30")} />
                <CardBody className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text truncate">{exam.title}</p>
                      {subject && <p className="text-xs text-text-tertiary mt-0.5">{subject.name}</p>}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => handleEdit(exam)} className="p-1 rounded-sm hover:bg-border/20 text-text-tertiary hover:text-text cursor-pointer"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => handleDelete(exam.id)} className="p-1 rounded-sm hover:bg-danger/10 text-text-tertiary hover:text-danger cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-text-tertiary">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateShort(parseDateOnly(exam.exam_date).toISOString())}
                      {exam.start_time && (
                        <span className="ml-1">{exam.start_time.slice(0, 5)}{exam.end_time ? ` - ${exam.end_time.slice(0, 5)}` : ""}</span>
                      )}
                    </span>
                    <span className={cn("flex items-center gap-1 font-medium", passed ? "text-red-400" : daysLeft <= 7 ? "text-amber-400" : "text-text-tertiary")}>
                      <Timer className="w-3.5 h-3.5" /> {passed ? "Passed" : `${daysLeft} days left`}
                    </span>
                  </div>

                  {exam.notes && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-text-tertiary uppercase tracking-wide">Topics to cover</p>
                      <div className="flex flex-wrap gap-1">
                        {exam.notes.split(/[\n,]+/).map((t) => t.trim()).filter(Boolean).slice(0, 8).map((t, i) => (
                          <span
                            key={i}
                            title={t}
                            className="text-[10px] px-1.5 py-0.5 rounded-md bg-border/30 text-text-secondary max-w-[140px] truncate"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {exam.target_score && exam.target_score > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-tertiary flex items-center gap-1"><Target className="w-3 h-3" /> Target: {exam.target_score}</span>
                        <span className={cn("font-medium", prepProgress >= 80 ? "text-green-400" : prepProgress >= 50 ? "text-amber-400" : "text-red-400")}>{exam.score || 0}</span>
                      </div>
                      <Progress value={prepProgress} />
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className={cn("text-tiny font-medium px-1.5 py-0.5 rounded-md", config.class)}>{config.label}</span>
                    {passed && exam.score !== null ? (
                      <span className="text-xs font-semibold text-text">Score: {exam.score}</span>
                    ) : !passed && daysLeft >= 0 ? (
                      completingId === exam.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={scoreInput}
                            onChange={(e) => setScoreInput(e.target.value)}
                            placeholder="Score"
                            className="w-16 h-6 px-2 rounded-md bg-background border border-border text-xs text-text"
                            autoFocus
                          />
                          <Button size="sm" variant="primary" className="h-6 px-2 text-tiny" onClick={() => handleComplete(exam.id)}>
                            <Check className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-tiny" onClick={() => { setCompletingId(null); setScoreInput("") }}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setCompletingId(exam.id); setScoreInput("") }}
                          className="text-tiny text-primary-light hover:text-primary-light/80 cursor-pointer"
                        >
                          Mark completed
                        </button>
                      )
                    ) : null}
                  </div>
                </CardBody>
              </Card>
            )
          })}
        </div>
      )}

      <ExamDialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null) }} exam={editing} subjects={subjects} onSuccess={onRefresh} />
    </div>
  )
}

function EmptyExams() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
        <Calendar className="w-7 h-7 text-primary-light" />
      </div>
      <h3 className="text-base font-semibold text-text mb-1">No exams planned</h3>
      <p className="text-sm text-text-tertiary max-w-[280px]">Add your upcoming exams to track preparation progress and countdown.</p>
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
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-3 w-16" />
          </CardBody>
        </Card>
      ))}
    </div>
  )
}
