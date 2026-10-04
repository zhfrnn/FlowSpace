"use client"

import { useState, useMemo, useEffect } from "react"
import { Plus, BookOpen, Clock, BarChart3, Eye, EyeOff, ShieldAlert, CalendarClock, Target } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { StatsCard } from "@/components/ui/stats-card"
import { AskAiButton } from "@/components/ai/ask-ai-button"
import { Button } from "@/components/ui/button"
import { computeRiskScore, riskLevel } from "@/lib/academic/risk"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import { SubjectCard } from "@/components/academic/subject-card"
import { SubjectDialog } from "@/components/academic/academic-dialogs"
import { SessionSection } from "@/components/academic/session-section"
import { AnalyticsSection } from "@/components/academic/analytics-section"
import { EmptySubjects } from "@/components/academic/empty-subjects"
import { useAcademicSummary } from "@/lib/query/hooks"
import type { AcademicSummary } from "@/lib/academic/types"

const tabs = [
  { id: "subjects", label: "Subjects", icon: BookOpen, description: "Your courses. Add subjects first, then attach assignments, exams, and sessions." },
  { id: "sessions", label: "Study Sessions", icon: Clock, description: "Focus timer for your study sessions. Attach to any subject." },
  { id: "analytics", label: "Analytics", icon: BarChart3, description: "The big picture: completion rate, study time, and per-subject breakdown." },
]

interface AcademicPageProps {
  initialData: AcademicSummary
}

export function AcademicPage({ initialData }: AcademicPageProps) {
 const { data: summary, refetch } = useAcademicSummary(initialData)
  const [activeTab, setActiveTab] = useState("subjects")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [showDescription, setShowDescription] = useState(true)
  const handleDialogClose = () => { setDialogOpen(false); refetch() }

  const toggleDescription = () => {
    const next = !showDescription
    setShowDescription(next)
    localStorage.setItem("academic-hide-description", String(!next))
  }

  const effectiveShowDescription = mounted ? showDescription : true

  // Compute per-subject stats
  const subjectStats = useMemo(() => {
    const now = new Date()
    const stats = new Map<string, {
      assignmentCount: number; doneAssignments: number; examCount: number;
      goalCount: number; goalProgress: number; studyMinutes: number;
      overdueCount: number; nextItem: { type: "assignment" | "exam"; title: string; date: string } | null
    }>()

    for (const subject of summary.subjects) {
      const subAssignments = summary.assignments.filter((a) => a.subject_id === subject.id)
      const subExams = summary.exams.filter((e) => e.subject_id === subject.id)
      const subjectGoals = summary.goals.filter((g) => g.subject_id === subject.id)
      const subSessions = summary.sessions.filter((s) => s.subject_id === subject.id && s.is_completed)

      const goalCount = subjectGoals.length
      const goalProgress = goalCount > 0
        ? Math.round(subjectGoals.reduce((sum, g) => sum + g.progress, 0) / goalCount)
        : 0

      const doneAssignments = subAssignments.filter((a) => a.status === "done").length
      const studyMinutes = subSessions.reduce((sum, s) => sum + s.duration_minutes, 0)
      const overdueCount = subAssignments.filter(
        (a) => a.status !== "done" && a.due_date && new Date(a.due_date) < now
      ).length

      // Find next item: overdue first, then upcoming assignment, then upcoming exam
      const overdueAssignments = subAssignments
        .filter((a) => a.status !== "done" && a.due_date && new Date(a.due_date) < now)
        .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())

      const upcomingAssignments = subAssignments
        .filter((a) => a.status !== "done" && a.due_date && new Date(a.due_date) >= now)
        .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())

      const upcomingExams = subExams
        .filter((e) => new Date(e.exam_date) >= now)
        .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime())

      let nextItem: { type: "assignment" | "exam"; title: string; date: string } | null = null
      if (overdueAssignments.length > 0) {
        const a = overdueAssignments[0]
        nextItem = { type: "assignment", title: a.title, date: a.due_date! }
      } else if (upcomingAssignments.length > 0) {
        const a = upcomingAssignments[0]
        nextItem = { type: "assignment", title: a.title, date: a.due_date! }
      } else if (upcomingExams.length > 0) {
        const e = upcomingExams[0]
        nextItem = { type: "exam", title: e.title, date: e.exam_date }
      }

      stats.set(subject.id, {
        assignmentCount: subAssignments.length,
        doneAssignments,
        examCount: subExams.length,
        goalCount,
        goalProgress,
        studyMinutes,
        overdueCount,
        nextItem,
      })
    }
    return stats
  }, [summary])

  const headerStats = useMemo(() => {
    const now = new Date()
    const risk = computeRiskScore(summary.assignments, summary.exams, summary.sessions, now)
    const pending = summary.assignments.filter((a) => a.status !== "done").length
    const nextExam = summary.exams
      .filter((e) => new Date(e.exam_date) >= now)
      .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime())[0]
    const daysToExam = nextExam
      ? Math.ceil((new Date(nextExam.exam_date).getTime() - now.getTime()) / 86_400_000)
      : null
    const avgProgress = summary.goals.length > 0
      ? Math.round(summary.goals.reduce((sum, g) => sum + g.progress, 0) / summary.goals.length)
      : 0
    return { risk, pending, daysToExam, nextExamTitle: nextExam?.title ?? null, avgProgress }
  }, [summary])

  const riskTone = riskLevel(headerStats.risk)
  const riskAccent = riskTone === "high" ? "var(--color-danger)" : riskTone === "medium" ? "var(--color-warning)" : "var(--color-success)"
  const riskValueColor = riskTone === "high" ? "text-danger" : riskTone === "medium" ? "text-warning" : "text-success"
  const riskMeta = riskTone === "high" ? "High risk" : riskTone === "medium" ? "Medium risk" : "Low risk"

  const activeTabConfig = tabs.find((t) => t.id === activeTab)
  const tabsWithCounts = tabs.map((t) => ({
    ...t,
    count: t.id === "subjects" ? summary.subjectCount : undefined,
  }))

  return (
    <div className="page-section space-y-6">
      <PageHeader
        title="Academic"
        subtitle={effectiveShowDescription ? "Manage subjects, assignments, exams, study goals and sessions" : undefined}
        action={
          <div className="flex items-center gap-2">
            <AskAiButton prompt="Review my subjects, assignments, and exams. What should I tackle first?" />
            <button
              onClick={toggleDescription}
              className="p-2 rounded-lg hover:bg-border/30 text-text-tertiary hover:text-text transition-colors cursor-pointer"
              title={effectiveShowDescription ? "Hide description" : "Show description"}
            >
              {effectiveShowDescription ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <Button onClick={() => setDialogOpen(true)} variant="primary" className="gap-2">
              <Plus className="w-4 h-4" />
              New Subject
            </Button>
          </div>
        }
      />

      {/* Header stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        {[
          {
            icon: ShieldAlert,
            title: "Study Risk Score",
            value: headerStats.risk,
            meta: riskMeta,
            valueColor: riskValueColor,
            accentColor: riskAccent,
            iconBg: "bg-border/20",
            iconColor: "text-text-secondary",
            gradient: `linear-gradient(135deg, ${riskAccent}, transparent)`,
          },
          {
            icon: BookOpen,
            title: "Active Subjects",
            value: summary.subjectCount,
            meta: headerStats.pending > 0 ? `${headerStats.pending} pending` : undefined,
            valueColor: "text-text",
            accentColor: "var(--color-primary)",
            iconBg: "bg-primary-light/10",
            iconColor: "text-primary-light",
            gradient: "linear-gradient(135deg, var(--color-primary), transparent)",
          },
          {
            icon: CalendarClock,
            title: "Exam Pressure",
            value: headerStats.daysToExam !== null ? `${headerStats.daysToExam}d` : "-",
            meta: headerStats.nextExamTitle ?? "No upcoming exams",
            valueColor: headerStats.daysToExam !== null && headerStats.daysToExam <= 7 ? "text-warning" : "text-text",
            accentColor: "var(--color-warning)",
            iconBg: "bg-warning/10",
            iconColor: "text-warning",
            gradient: "linear-gradient(135deg, var(--color-warning), transparent)",
          },
          {
            icon: Target,
            title: "Goal Progress",
            value: `${headerStats.avgProgress}%`,
            meta: summary.goals.length > 0 ? `${summary.goals.length} active` : "No goals yet",
            valueColor: "text-text",
            accentColor: "var(--color-primary-light)",
            iconBg: "bg-primary-light/10",
            iconColor: "text-primary-light",
            gradient: "linear-gradient(135deg, var(--color-primary-light), transparent)",
          },
        ].map((stat) => (
          <StatsCard key={stat.title} {...stat} />
        ))}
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
      {activeTab === "subjects" && (
        summary.subjects.length === 0 ? (
          <EmptySubjects onAdd={() => setDialogOpen(true)} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.subjects.map((subject) => {
              const stats = subjectStats.get(subject.id)
              return (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  assignmentCount={stats?.assignmentCount ?? 0}
                  doneAssignments={stats?.doneAssignments ?? 0}
                  examCount={stats?.examCount ?? 0}
                  goalCount={stats?.goalCount ?? 0}
                  goalProgress={stats?.goalProgress ?? 0}
                  studyMinutes={stats?.studyMinutes ?? 0}
                  overdueCount={stats?.overdueCount ?? 0}
                  nextItem={stats?.nextItem ?? null}
                />
              )
            })}
          </div>
        )
      )}

      {activeTab === "sessions" && (
        <SessionSection sessions={summary.sessions} subjects={summary.subjects} goals={summary.goals} />
      )}

      {activeTab === "analytics" && (
        <AnalyticsSection
          subjects={summary.subjects}
          assignments={summary.assignments}
          exams={summary.exams}
          goals={summary.goals}
          sessions={summary.sessions}
          reviews={summary.reviews}
        />
      )}

      <SubjectDialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) handleDialogClose() }} />
    </div>
  )
}
