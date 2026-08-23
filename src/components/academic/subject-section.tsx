"use client"

import { useState } from "react"
import { Plus, Pencil, Trash2, BookOpen } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { SubjectDialog } from "@/components/academic/academic-dialogs"
import { queryKeys } from "@/lib/query/keys"
import { cn } from "@/lib/utils"
import type { Subject } from "@/types/database"

interface SubjectSectionProps {
  subjects: Subject[]
  loading?: boolean
}

export function SubjectSection({ subjects, loading }: SubjectSectionProps) {
  const qc = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null)

  const handleEdit = (subject: Subject) => {
    setEditingSubject(subject)
    setDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this subject?")) return
    const { deleteSubject } = await import("@/lib/academic/actions")
    const res = await deleteSubject(id)
    if (res.success) {
      qc.invalidateQueries({ queryKey: queryKeys.academic })
    }
  }

  if (loading) return <LoadingGrid />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">{subjects.length} subject{subjects.length !== 1 ? "s" : ""}</p>
        <Button variant="primary" size="sm" onClick={() => { setEditingSubject(null); setDialogOpen(true) }}>
          <Plus className="w-4 h-4 mr-1" /> Add Subject
        </Button>
      </div>

      {subjects.length === 0 ? (
        <EmptySubjects onAdd={() => { setEditingSubject(null); setDialogOpen(true) }} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject.id} spacing="sm" className="group relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full rounded-l-xl" style={{ backgroundColor: subject.color }} />
              <CardBody>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-base font-bold shrink-0"
                      style={{ backgroundColor: `${subject.color}20`, color: subject.color }}>
                      {subject.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text truncate">{subject.name}</p>
                      {subject.description && (
                        <p className="text-xs text-text-tertiary truncate mt-0.5">{subject.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity">
                    <button onClick={() => handleEdit(subject)}
                      className="p-1.5 rounded-lg hover:bg-border/30 text-text-tertiary hover:text-text transition-colors cursor-pointer">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(subject.id)}
                      className="p-1.5 rounded-lg hover:bg-danger/10 text-text-tertiary hover:text-danger transition-colors cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <SubjectDialog
        open={dialogOpen}
        onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditingSubject(null) }}
        subject={editingSubject}
      />
    </div>
  )
}

function EmptySubjects({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
        <BookOpen className="w-7 h-7 text-primary-light" />
      </div>
      <h3 className="text-base font-semibold text-text mb-1">No subjects yet</h3>
      <p className="text-sm text-text-tertiary max-w-[280px] mb-6">Add your courses or subjects to organize assignments, exams, and study sessions.</p>
      <Button variant="primary" onClick={onAdd}><Plus className="w-4 h-4 mr-1" /> Add Subject</Button>
    </div>
  )
}

function LoadingGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} spacing="sm">
          <CardBody>
            <div className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded-xl" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  )
}
