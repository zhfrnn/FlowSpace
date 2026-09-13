"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { ArrowLeft, ListTodo, Calendar, Target, NotebookPen, FileUp, Trophy, Layers, Sparkles } from "lucide-react"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import { AssignmentSection } from "@/components/academic/assignment-section"
import { ExamSection } from "@/components/academic/exam-section"
import { GoalSection } from "@/components/academic/goal-section"
import { ReviewSection } from "@/components/academic/review-section"
import { MaterialsSection } from "@/components/academic/materials-section"
import { QuizSection } from "@/components/academic/quiz-section"
import { FlashcardSection } from "@/components/academic/flashcard-section"
import { useAcademicSummary } from "@/lib/query/hooks"
import type { AcademicSummary } from "@/lib/academic/types"
import type { Subject } from "@/types/database"
import type { Document } from "@/lib/documents/types"
import type { Quiz } from "@/lib/quiz/types"
import type { Flashcard } from "@/lib/flashcards/types"

const baseTabs = [
  { id: "assignments", label: "Assignments", icon: ListTodo, description: "Homework, projects, and coursework for this subject." },
  { id: "goals", label: "Goals", icon: Target, description: "Study goals and targets for this subject." },
  { id: "exams", label: "Exams", icon: Calendar, description: "Upcoming exams and test results." },
  { id: "review", label: "Daily Review", icon: NotebookPen, description: "Your daily reflection and progress." },
  { id: "materials", label: "Materials", icon: FileUp, description: "Upload and manage study materials for this subject." },
]

const extraTabs = [
  { id: "quiz", label: "Quiz", icon: Trophy, description: "Generate and take quizzes from your study materials." },
  { id: "flashcards", label: "Flashcards", icon: Layers, description: "Study with spaced repetition flashcards." },
]

interface SubjectDetailProps {
  subject: Subject
  summary: AcademicSummary
  initialDocuments?: Document[]
  initialQuizzes?: Quiz[]
  initialFlashcards?: Flashcard[]
}

export function SubjectDetail({
  subject,
  summary,
  initialDocuments = [],
  initialQuizzes = [],
  initialFlashcards = [],
}: SubjectDetailProps) {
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

  const hasDocuments = initialDocuments.some((d) => d.status === "ready")

  // If no documents and on quiz/flashcards tab, switch to materials
  const effectiveTab = (!hasDocuments && (activeTab === "quiz" || activeTab === "flashcards"))
    ? "materials"
    : activeTab

  const tabs = hasDocuments ? [...baseTabs, ...extraTabs] : baseTabs

  const tabCounts = useMemo(() => ({
    assignments: subjectAssignments.filter((a) => a.status !== "done").length,
    goals: subjectGoals.length,
    exams: subjectExams.filter((e) => new Date(e.exam_date) >= new Date()).length,
    review: undefined,
  }), [subjectAssignments, subjectGoals, subjectExams])

  const activeTabConfig = tabs.find((t) => t.id === effectiveTab)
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
          activeTab={effectiveTab}
          onTabChange={setActiveTab}
        />
        {activeTabConfig && (
          <p className="text-sm text-text-tertiary px-1">{activeTabConfig.description}</p>
        )}
      </div>

      {/* Tab content */}
      {effectiveTab === "assignments" && (
        <AssignmentSection assignments={subjectAssignments} subjects={[subject]} />
      )}
      {effectiveTab === "goals" && (
        <GoalSection goals={subjectGoals} subjects={[subject]} assignments={subjectAssignments} />
      )}
      {effectiveTab === "exams" && (
        <ExamSection exams={subjectExams} subjects={[subject]} />
      )}
      {effectiveTab === "review" && (
        <ReviewSection review={liveSummary.todayReview} assignments={subjectAssignments} sessions={liveSummary.sessions} />
      )}
      {effectiveTab === "materials" && (
        <MaterialsSection subjectId={subject.id} initialDocuments={initialDocuments} />
      )}
      {effectiveTab === "quiz" && hasDocuments && (
        <QuizSection subjectId={subject.id} initialQuizzes={initialQuizzes} documents={initialDocuments} />
      )}
      {effectiveTab === "flashcards" && hasDocuments && (
        <FlashcardSection subjectId={subject.id} subjectName={subject.name} initialFlashcards={initialFlashcards} documents={initialDocuments} />
      )}
    </div>
  )
}
