"use client"

import { useState } from "react"
import Link from "next/link"
import { Pencil, Trash2, ListTodo, Calendar, Target, Clock, ChevronRight, MoreHorizontal } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardBody } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { SubjectDialog } from "@/components/academic/academic-dialogs"
import { queryKeys } from "@/lib/query/keys"
import { cn, formatDateShort } from "@/lib/utils"
import type { Subject } from "@/types/database"

interface SubjectCardProps {
  subject: Subject
  assignmentCount: number
  doneAssignments: number
  examCount: number
  goalCount: number
  goalProgress: number
  studyMinutes: number
  overdueCount: number
  nextItem: { type: "assignment" | "exam"; title: string; date: string } | null
}

function formatStudyTime(minutes: number): string {
  if (minutes === 0) return "0m"
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h > 0 && m > 0) return `${h}h ${m}m`
  if (h > 0) return `${h}h`
  return `${m}m`
}

export function SubjectCard({
  subject, assignmentCount, doneAssignments, examCount,
  goalCount, goalProgress, studyMinutes, overdueCount, nextItem,
}: SubjectCardProps) {
  const qc = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuOpen(false)
    if (!window.confirm(`Delete "${subject.name}"? This will also remove all associated assignments, exams, and goals.`)) return
    const { deleteSubject } = await import("@/lib/academic/actions")
    const res = await deleteSubject(subject.id)
    if (res.success) qc.invalidateQueries({ queryKey: queryKeys.academic })
  }

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuOpen(false)
    setDialogOpen(true)
  }

  // Progress: use goalProgress if goals exist, otherwise assignment completion
  const progress = goalCount > 0
    ? goalProgress
    : assignmentCount > 0
      ? Math.round((doneAssignments / assignmentCount) * 100)
      : 0

  const hasActivity = assignmentCount > 0 || examCount > 0 || studyMinutes > 0

  return (
    <Link href={`/academic/${subject.id}`}>
      <Card spacing="lg" className="group relative overflow-hidden hover:border-border-light hover:shadow-md transition-all duration-200 cursor-pointer h-full">
        {/* Top color accent */}
        <div className="absolute top-0 left-0 right-0 h-1 rounded-t-xl" style={{ backgroundColor: subject.color }} />

        <CardBody className="space-y-4 pt-2">
          {/* Header: Avatar + Name + Menu */}
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-base sm:text-lg font-bold shrink-0"
                style={{ backgroundColor: `${subject.color}20`, color: subject.color }}
              >
                {subject.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-semibold text-text truncate">{subject.name}</p>
                {subject.description && (
                  <p className="text-[11px] sm:text-xs text-text-tertiary truncate mt-0.5">{subject.description}</p>
                )}
              </div>
            </div>

            {/* Menu button */}
            <div className="relative shrink-0">
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(!menuOpen) }}
                className="p-1.5 rounded-lg hover:bg-border/30 text-text-tertiary hover:text-text transition-colors cursor-pointer"
                aria-label="Subject actions"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(false) }} />
                  <div className="absolute right-0 top-full mt-1 z-50 w-40 py-1 rounded-xl bg-card border border-border shadow-lg">
                    <button
                      onClick={handleEdit}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:bg-border/30 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit Subject
                    </button>
                    <button
                      onClick={handleDelete}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete Subject
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="h-px bg-border/50" />

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <div className="text-center">
              <p className="text-base sm:text-lg font-bold text-text leading-none tabular-nums">
                {doneAssignments}<span className="text-[11px] sm:text-xs font-normal text-text-tertiary">/{assignmentCount}</span>
              </p>
              <p className="text-[10px] sm:text-[11px] text-text-tertiary mt-1">Assignments</p>
            </div>
            <div className="text-center">
              <p className="text-base sm:text-lg font-bold text-text leading-none tabular-nums">{examCount}</p>
              <p className="text-[10px] sm:text-[11px] text-text-tertiary mt-1">Exams</p>
            </div>
            <div className="text-center">
              <p className="text-base sm:text-lg font-bold text-text leading-none tabular-nums">{formatStudyTime(studyMinutes)}</p>
              <p className="text-[10px] sm:text-[11px] text-text-tertiary mt-1">Study</p>
            </div>
          </div>

          {/* Progress */}
          {assignmentCount > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-tertiary">Progress</span>
                <span className="text-text-secondary font-medium">{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}

          {/* Next Item */}
          {nextItem && (
            <div className="flex items-center justify-between text-[11px] sm:text-xs group/next gap-1">
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                <span className="text-text-tertiary shrink-0">Next</span>
                <span className="text-text-secondary truncate">
                  {nextItem.title}
                </span>
                <span className="text-text-tertiary shrink-0 hidden sm:inline">· {formatDateShort(nextItem.date)}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-text-tertiary group-hover/next:text-text-secondary transition-colors shrink-0" />
            </div>
          )}

          {/* Empty state hint */}
          {!hasActivity && (
            <p className="text-xs text-text-tertiary text-center py-1">
              No activity yet
            </p>
          )}
        </CardBody>

        <SubjectDialog
          open={dialogOpen}
          onOpenChange={(open) => { setDialogOpen(open) }}
          subject={subject}
        />
      </Card>
    </Link>
  )
}
