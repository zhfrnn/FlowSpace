"use client"

import { useMemo } from "react"
import { GraduationCap, CalendarDays } from "lucide-react"
import { Card } from "@/components/ui/card"
import type { ExamData } from "@/lib/dashboard/queries"

interface ExamPreviewProps {
  exams: ExamData[]
}

export function ExamPreview({ exams }: ExamPreviewProps) {
  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  const upcomingExams = useMemo(() => {
    return exams
      .filter((e) => new Date(e.exam_date) >= today)
      .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime())
  }, [exams, today])

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Upcoming Exams</h2>
        {upcomingExams.length > 0 && (
          <span className="text-tiny text-text-tertiary font-medium bg-success/10 text-success px-2 py-0.5 rounded-md">
            {upcomingExams.length} exam{upcomingExams.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <Card className="overflow-hidden p-0">
        {upcomingExams.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-text-tertiary px-5">
            <GraduationCap className="w-6 h-6 mb-2 opacity-20" />
            <p className="text-sm font-medium text-text-secondary">No upcoming exams</p>
            <p className="text-xs text-text-tertiary mt-0.5">Create exams in Academic to see them here.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {upcomingExams.slice(0, 5).map((exam) => {
            const examDate = new Date(exam.exam_date)
            const daysUntil = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
            const dateStr = examDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })
            const subjectColor = exam.subject?.color || "var(--color-success)"

            return (
              <div
                key={exam.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${subjectColor}15` }}
                >
                  <GraduationCap className="w-4 h-4" style={{ color: subjectColor }} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text truncate">{exam.title}</p>
                  {exam.subject && (
                    <p className="text-tiny text-text-tertiary mt-0.5">{exam.subject.name}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-tiny text-text-tertiary flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" />
                    {dateStr}
                  </span>
                  <span className={`text-tiny font-medium px-1.5 py-0.5 rounded ${
                    daysUntil <= 3
                      ? "bg-danger/15 text-danger"
                      : daysUntil <= 7
                        ? "bg-warning/15 text-warning"
                        : "bg-success/15 text-success"
                  }`}>
                    {daysUntil === 0 ? "Today" : daysUntil === 1 ? "Tomorrow" : `${daysUntil}d`}
                  </span>
                </div>
              </div>
            )
          })}
          </div>
        )}
      </Card>
    </section>
  )
}
