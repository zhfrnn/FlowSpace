"use client"

import { useState, useMemo } from "react"
import { BookOpen, ListTodo, Calendar, Target, Clock, BarChart3, NotebookPen, ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import { SubjectSection } from "@/components/academic/subject-section"
import { AssignmentSection } from "@/components/academic/assignment-section"
import { ExamSection } from "@/components/academic/exam-section"
import { GoalSection } from "@/components/academic/goal-section"
import { SessionSection } from "@/components/academic/session-section"
import { ReviewSection } from "@/components/academic/review-section"
import { AnalyticsSection } from "@/components/academic/analytics-section"
import { useAcademicSummary } from "@/lib/query/hooks"
import type { AcademicSummary } from "@/lib/academic/types"

const tabs = [
  { id: "subjects", label: "Subjects", icon: BookOpen, description: "Your courses. Add subjects first, assignments, exams, and sessions attach to them." },
  { id: "assignments", label: "Assignments", icon: ListTodo, description: "Homework, projects, and coursework. Move items to Done to build your completion rate." },
  { id: "exams", label: "Exams", icon: Calendar, description: "Upcoming exams with countdown and target score. Enter your result after it's over." },
  { id: "goals", label: "Goals", icon: Target, description: "Big milestones, e.g. \"Lulus UTBK\". Drag the slider as you make progress, this is your roadmap." },
  { id: "sessions", label: "Study Sessions", icon: Clock, description: "Focus timer. Every completed session feeds your study time stats." },
  { id: "review", label: "Daily Review", icon: NotebookPen, description: "A 2-minute reflection at the end of the day. One journal entry per day." },
  { id: "analytics", label: "Analytics", icon: BarChart3, description: "The big picture: completion rate, study time, and per-subject breakdown." },
]

const howItWorks = [
  { icon: BookOpen, label: "Subjects", text: "structure" },
  { icon: ListTodo, label: "Assignments & Exams", text: "deadlines" },
  { icon: Clock, label: "Sessions", text: "effort" },
  { icon: Target, label: "Goals", text: "direction" },
  { icon: NotebookPen, label: "Review", text: "reflection" },
  { icon: BarChart3, label: "Analytics", text: "insight" },
]

interface AcademicPageProps {
  initialData: AcademicSummary
}

export function AcademicPage({ initialData }: AcademicPageProps) {
  const { data: summary } = useAcademicSummary(initialData)
  const [activeTab, setActiveTab] = useState("subjects")

  const tabCounts = useMemo(() => ({
    subjects: summary.subjectCount,
    assignments: summary.activeAssignments,
    exams: summary.upcomingExams,
    goals: summary.activeGoals,
    sessions: undefined,
    review: undefined,
    analytics: undefined,
  }), [summary])

  const activeTabConfig = tabs.find((t) => t.id === activeTab)
  const tabsWithCounts = tabs.map((t) => ({
    ...t,
    count: tabCounts[t.id as keyof typeof tabCounts],
  }))

  return (
    <div className="page-section space-y-6">
      <PageHeader
        title="Academic"
        subtitle="Manage subjects, assignments, exams, study goals and sessions"
      />

      <div className="flex items-center flex-wrap gap-x-2 gap-y-1.5 bg-border/10 rounded-lg px-3 py-2 text-xs">
        {howItWorks.map((step, i) => (
          <div key={step.label} className="flex items-center gap-1">
            {i > 0 && <ArrowRight className="w-3 h-3 text-text-tertiary mx-1" />}
            <step.icon className="w-3 h-3 text-primary-light" />
            <span className="font-medium text-text-secondary">{step.label}</span>
            <span className="text-text-tertiary">({step.text})</span>
          </div>
        ))}
      </div>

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

      {activeTab === "subjects" && <SubjectSection subjects={summary.subjects} loading={false} />}
      {activeTab === "assignments" && <AssignmentSection assignments={summary.assignments} subjects={summary.subjects} />}
      {activeTab === "exams" && <ExamSection exams={summary.exams} subjects={summary.subjects} />}
      {activeTab === "goals" && <GoalSection goals={summary.goals} subjects={summary.subjects} assignments={summary.assignments} />}
      {activeTab === "sessions" && <SessionSection sessions={summary.sessions} subjects={summary.subjects} goals={summary.goals} />}
      {activeTab === "review" && <ReviewSection review={summary.todayReview} assignments={summary.assignments} sessions={summary.sessions} />}
      {activeTab === "analytics" && <AnalyticsSection subjects={summary.subjects} assignments={summary.assignments} exams={summary.exams} goals={summary.goals} sessions={summary.sessions} reviews={summary.reviews} />}
    </div>
  )
}
