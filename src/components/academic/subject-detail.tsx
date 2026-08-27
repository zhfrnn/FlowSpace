"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { ArrowLeft, ListTodo, Calendar, Target, NotebookPen } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import { AssignmentSection } from "@/components/academic/assignment-section"
import { ExamSection } from "@/components/academic/exam-section"
import { GoalSection } from "@/components/academic/goal-section"
import { ReviewSection } from "@/components/academic/review-section"
import { useAcademicSummary } from "@/lib/query/hooks"
import type { AcademicSummary } from "@/lib/academic/types"
import type { Subject } from "@/types/database"

const tabs = [
  { id: "assignments", label: "Assignments", icon: ListTodo, description: "Homework, projects, and coursework for this subject." },
  { id: "goals", label: "Goals", icon: Target, description: "Study goals and targets for this subject." },
  { id: "exams", label: "Exams", icon: Calendar, description: "Upcoming exams and test results." },
  { id: "review", label: "Daily Review", icon: NotebookPen, description: "Your daily reflection and progress." },
]

interface SubjectDetailProps {
  subject: Subject
  summary: AcademicSummary
}

export function SubjectDetail({ subject, summary }: SubjectDetailProps) {
  const { data: liveSummary } = useAcademicSummary(summary)
  const [activeTab, setActiveTab] = useState("assignments")

  const subjectAssignments = useMemo(
    () => liveSummary.assignments.filter((a) => a.subject_id === subject.id),
    [liveSummary.assignments, subject.id]
  )

  const subjectExams = useMemo(
    () => liveSummary.exams.filter((e) => e.subject_id === subject.id),
    [liveSummary.exams, subject.id]
  )

  const subjectGoals = useMemo(
    () => liveSummary.goals.filter((g) => g.subject_id === subject.id),
    [liveSummary.goals, subject.id]
  )

  const tabCounts = useMemo(() => ({
    assignments: subjectAssignments.filter((a) => a.status !== "done").length,
    goals: subjectGoals.length,
    exams: subjectExams.filter((e) => new Date(e.exam_date) >= new Date()).length,
    review: undefined,
  }), [subjectAssignments, subjectGoals, subjectExams])

  const activeTabConfig = tabs.find((t) => t.id === activeTab)
  const tabsWithCounts = tabs.map((t) => ({
    ...t,
    count: tabCounts[t.id as keyof typeof tabCounts],
  }))

  const completedAssignments = subjectAssignments.filter((a) => a.status === "done").length
  const progress = subjectAssignments.length > 0
    ? Math.round((completedAssignments / subjectAssignments.length) * 100)
    : 0

  return (
    <div className="page-section space-y-6">
      {/* Back button */}
      <Link
        href="/academic"
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Academic
      </Link>

      {/* Header */}
      <div className="flex items-start gap-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0"
          style={{ backgroundColor: `${subject.color}20`, color: subject.color }}
        >
          {subject.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-xl font-semibold text-text">{subject.name}</h1>
          {subject.description && (
            <p className="text-sm text-text-secondary mt-0.5">{subject.description}</p>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg bg-card border border-border px-4 py-3">
          <p className="text-xs text-text-tertiary">Assignments</p>
          <p className="text-lg font-semibold text-text">{subjectAssignments.length}</p>
          <p className="text-xs text-text-tertiary">{completedAssignments} done</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-4 py-3">
          <p className="text-xs text-text-tertiary">Goals</p>
          <p className="text-lg font-semibold text-text">{subjectGoals.length}</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-4 py-3">
          <p className="text-xs text-text-tertiary">Exams</p>
          <p className="text-lg font-semibold text-text">{subjectExams.length}</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-4 py-3">
          <p className="text-xs text-text-tertiary">Progress</p>
          <p className="text-lg font-semibold text-text">{progress}%</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="space-y-2">
        <AcademicTabs
          tabs={tabsWithCounts}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
        {activeTabConfig && (
          <p className="text-sm text-text-tertiary px-1">{activeTabConfig.description}</p>
        )}
      </div>

      {/* Tab content */}
      {activeTab === "assignments" && (
        <AssignmentSection assignments={subjectAssignments} subjects={[subject]} />
      )}
      {activeTab === "goals" && (
        <GoalSection goals={subjectGoals} subjects={[subject]} assignments={subjectAssignments} />
      )}
      {activeTab === "exams" && (
        <ExamSection exams={subjectExams} subjects={[subject]} />
      )}
      {activeTab === "review" && (
        <ReviewSection review={liveSummary.todayReview} assignments={subjectAssignments} sessions={liveSummary.sessions} />
      )}
    </div>
  )
}
