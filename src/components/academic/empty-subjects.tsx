"use client"

import { Plus, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"

interface EmptySubjectsProps {
  onAdd: () => void
}

export function EmptySubjects({ onAdd }: EmptySubjectsProps) {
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
