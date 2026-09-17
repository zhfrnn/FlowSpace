"use client"

import { useState, useMemo, useCallback } from "react"
import Link from "next/link"
import { ArrowLeft, ListTodo, Calendar, Target, NotebookPen, FileUp, Trophy, Layers } from "lucide-react"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import { AssignmentSection } from "@/components/academic/assignment-section"
import { ExamSection } from "@/components/academic/exam-section"
import { GoalSection } from "@/components/academic/goal-section"
import { ReviewSection } from "@/components/academic/review-section"
import { MaterialsSection } from "@/components/academic/materials-section"
import { QuizSection } from "@/components/academic/quiz-section"
import { FlashcardSection } from "@/components/academic/flashcard-section"
import { createClient } from "@/lib/supabase/client"
import type { AcademicSummary } from "@/lib/academic/types"
import type { Subject } from "@/types/database"
import type { Document } from "@/lib/documents/types"
import type { Quiz } from "@/lib/quiz/types"
import type { Flashcard } from "@/lib/flashcards/types"
import type { Assignment } from "@/types/database"
import type { Exam } from "@/types/database"
import type { StudyGoal } from "@/types/database"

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
  const [activeTab, setActiveTab] = useState("assignments")
  const [liveDocuments, setLiveDocuments] = useState(initialDocuments)

  // ponytail: local state like MaterialsSection — no server refresh needed
  const [liveAssignments, setLiveAssignments] = useState(
    () => summary.assignments.filter((a) => a.subject_id === subject.id)
  )
  const [liveExams, setLiveExams] = useState<Exam[]>(
    () => summary.exams.filter((e) => e.subject_id === subject.id)
  )
  const [liveGoals, setLiveGoals] = useState<StudyGoal[]>(
    () => summary.goals.filter((g) => g.subject_id === subject.id)
  )
  const [liveSessions, setLiveSessions] = useState(summary.sessions.filter((s) => s.subject_id === subject.id))

  const refreshItems = useCallback(async () => {
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      const userId = session?.user?.id
      if (!userId) return

      const [aRes, eRes, gRes, sRes] = await Promise.allSettled([
        supabase.from("assignments").select("*, subject:subject_id(name, color)").eq("user_id", userId).eq("subject_id", subject.id).order("created_at", { ascending: false }).limit(100),
        supabase.from("exams").select("*").eq("user_id", userId).eq("subject_id", subject.id).order("exam_date", { ascending: true }).limit(100),
        supabase.from("study_goals").select("*").eq("user_id", userId).eq("subject_id", subject.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("study_sessions").select("*").eq("user_id", userId).eq("subject_id", subject.id).order("started_at", { ascending: false }).limit(200),
      ])

      setLiveAssignments((aRes.status === "fulfilled" ? aRes.value.data : []) ?? [])
      setLiveExams((eRes.status === "fulfilled" ? eRes.value.data : []) ?? [])
      setLiveGoals((gRes.status === "fulfilled" ? gRes.value.data : []) ?? [])
      setLiveSessions((sRes.status === "fulfilled" ? sRes.value.data : []) ?? [])

      const allFailed = [aRes, eRes, gRes, sRes].every((r) => r.status !== "fulfilled")
      if (allFailed) {
        console.error("[refreshItems] all queries failed:", {
          assignments: aRes.status === "rejected" ? (aRes as PromiseRejectedResult).reason : "ok",
          exams: eRes.status === "rejected" ? (eRes as PromiseRejectedResult).reason : "ok",
          goals: gRes.status === "rejected" ? (gRes as PromiseRejectedResult).reason : "ok",
          sessions: sRes.status === "rejected" ? (sRes as PromiseRejectedResult).reason : "ok",
        })
      }
    } catch (err) {
      console.error("[refreshItems] unexpected error:", err)
    }
  }, [subject.id])

  const hasDocuments = liveDocuments.some((d) => d.status === "ready")

  const effectiveTab = (!hasDocuments && (activeTab === "quiz" || activeTab === "flashcards"))
    ? "materials"
    : activeTab

  const tabs = hasDocuments ? [...baseTabs, ...extraTabs] : baseTabs

  const tabCounts = useMemo(() => ({
    assignments: liveAssignments.filter((a) => a.status !== "done").length,
    goals: liveGoals.length,
    exams: liveExams.filter((e) => new Date(e.exam_date) >= new Date()).length,
    review: undefined,
  }), [liveAssignments, liveGoals, liveExams])

  const activeTabConfig = tabs.find((t) => t.id === effectiveTab)
  const tabsWithCounts = tabs.map((t) => ({
    ...t,
    count: tabCounts[t.id as keyof typeof tabCounts],
  }))

  const completedAssignments = liveAssignments.filter((a) => a.status === "done").length
  const progress = liveAssignments.length > 0
    ? Math.round((completedAssignments / liveAssignments.length) * 100)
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
          <p className="text-lg font-semibold text-text">{liveAssignments.length}</p>
          <p className="text-xs text-text-tertiary">{completedAssignments} done</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-4 py-3">
          <p className="text-xs text-text-tertiary">Goals</p>
          <p className="text-lg font-semibold text-text">{liveGoals.length}</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-4 py-3">
          <p className="text-xs text-text-tertiary">Exams</p>
          <p className="text-lg font-semibold text-text">{liveExams.length}</p>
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
        <AssignmentSection assignments={liveAssignments} subjects={[subject]} onRefresh={refreshItems} />
      )}
      {effectiveTab === "goals" && (
        <GoalSection goals={liveGoals} subjects={[subject]} assignments={liveAssignments} onRefresh={refreshItems} />
      )}
      {effectiveTab === "exams" && (
        <ExamSection exams={liveExams} subjects={[subject]} onRefresh={refreshItems} />
      )}
      {effectiveTab === "review" && (
        <ReviewSection review={summary.todayReview} assignments={liveAssignments} sessions={liveSessions} onRefresh={refreshItems} />
      )}
      {effectiveTab === "materials" && (
        <MaterialsSection subjectId={subject.id} initialDocuments={liveDocuments} onDocumentsChange={setLiveDocuments} />
      )}
      {effectiveTab === "quiz" && hasDocuments && (
        <QuizSection subjectId={subject.id} initialQuizzes={initialQuizzes} documents={liveDocuments} />
      )}
      {effectiveTab === "flashcards" && hasDocuments && (
        <FlashcardSection subjectId={subject.id} subjectName={subject.name} initialFlashcards={initialFlashcards} documents={liveDocuments} />
      )}
    </div>
  )
}
