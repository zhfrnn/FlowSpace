"use client"

import dynamic from "next/dynamic"
import { useDashboard } from "@/lib/query/hooks"
import { Card } from "@/components/ui/card"
import { HeroSection } from "@/components/dashboard/hero-section"
import { PremiumStats } from "@/components/dashboard/premium-stats"
import { TaskOverview } from "@/components/dashboard/task-overview"
import { ProjectShowcase } from "@/components/dashboard/project-showcase"
import { HabitStreaks } from "@/components/dashboard/habit-streaks"
import { WeeklyChart } from "@/components/dashboard/weekly-chart"
import { InsightsSection } from "@/components/dashboard/insights-section"
import { ExamPreview } from "@/components/dashboard/exam-preview"
import type { DashboardData, TaskData } from "@/lib/dashboard/queries"
import { parseDateOnly } from "@/lib/utils"

// ponytail: relative due labels keep tokens low and make the model reason in "days", not ISO strings
function dueInfoFor(due_date: string | null): string {
  if (!due_date) return "no due date"
  const d = /^\d{4}-\d{2}-\d{2}$/.test(due_date) ? parseDateOnly(due_date) : new Date(due_date)
  const days = Math.ceil((d.getTime() - Date.now()) / 86_400_000)
  if (days < 0) return "overdue"
  if (days === 0) return "today"
  if (days === 1) return "tomorrow"
  return `due in ${days} days`
}

function buildChatTasks(allTasks: TaskData[]) {
  const due = (t: TaskData) => (t.due_date ? (/^\d{4}-\d{2}-\d{2}$/.test(t.due_date) ? parseDateOnly(t.due_date).getTime() : new Date(t.due_date).getTime()) : Number.MAX_SAFE_INTEGER)
  return allTasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => due(a) - due(b))
    .slice(0, 15)
    .map((t) => ({ title: t.title, priority: t.priority, status: t.status, dueInfo: dueInfoFor(t.due_date) }))
}

const CalendarWidget = dynamic(
  () => import("@/components/dashboard/calendar-widget").then((m) => ({ default: m.CalendarWidget }))
)

const ActivityFeed = dynamic(
  () => import("@/components/dashboard/activity-feed").then((m) => ({ default: m.ActivityFeed }))
)

const AIPanel = dynamic(
  () => import("@/components/dashboard/ai-panel").then((m) => ({ default: m.AIPanel }))
)

function ActivityFeedSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Recent Activity</h2>
      </div>
      <Card className="shadow-sm animate-pulse space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-border shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-3/4 bg-border rounded-sm" />
              <div className="h-2.5 w-1/4 bg-border rounded-sm" />
            </div>
            <div className="h-2.5 w-10 bg-border rounded-sm" />
          </div>
        ))}
      </Card>
    </section>
  )
}

function AIPanelSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Command Center</h2>
      </div>
      <Card className="shadow-sm animate-pulse space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-border rounded-xl" />
          ))}
        </div>
        <div className="h-10 bg-border rounded-lg" />
      </Card>
    </section>
  )
}

export function DashboardShell({ initialData, displayName }: { initialData: DashboardData; displayName: string | null }) {
  const { data: dashboard } = useDashboard(initialData)

  return (
    <div className="page-section max-md:gap-1">
      <HeroSection displayName={displayName} />

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-12">
          <PremiumStats
            activeTasks={dashboard.activeTasks}
            focusMinutesToday={dashboard.focusMinutesToday}
            focusMinutesWeek={dashboard.focusMinutesWeek}
            habitStreak={dashboard.habitStreak}
            upcomingDeadlines={dashboard.upcomingDeadlines}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-6 min-w-0">
          <TaskOverview
            todayTasks={dashboard.todayTasks}
            upcomingTasks={dashboard.upcomingTasks}
            completedTasks={dashboard.completedTasks}
            assignments={dashboard.assignments}
          />
        </div>
        <div className="lg:col-span-6 min-w-0">
          <CalendarWidget
            todayTasks={dashboard.todayTasks}
            upcomingTasks={dashboard.upcomingTasks}
            projects={dashboard.projects}
            exams={dashboard.exams}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-6 min-w-0">
          <ProjectShowcase projects={dashboard.projects} />
        </div>
        <div className="lg:col-span-6 min-w-0">
          <HabitStreaks
            habits={dashboard.habits}
            habitLogs={dashboard.habitLogs}
            habitStreak={dashboard.habitStreak}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-4 min-w-0">
          <WeeklyChart focusSessions={dashboard.focusSessions} />
        </div>
        <div className="lg:col-span-4 min-w-0">
          <ExamPreview exams={dashboard.exams} />
        </div>
        <div className="lg:col-span-4 min-w-0">
          <InsightsSection
            completedTasks={dashboard.completedTasks}
            focusSessions={dashboard.focusSessions}
            upcomingDeadlines={dashboard.upcomingDeadlines}
            habitStreak={dashboard.habitStreak}
            activeAssignments={dashboard.activeAssignments}
            upcomingExams={dashboard.upcomingExams}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-6 min-w-0">
          <ActivityFeed activities={dashboard.recentActivity} />
        </div>
        <div className="lg:col-span-6 min-w-0">
          <AIPanel
            context={{
              activeTasks: dashboard.activeTasks,
              habitStreak: dashboard.habitStreak,
              upcomingDeadlines: dashboard.upcomingDeadlines,
              focusMinutesToday: dashboard.focusMinutesToday,
              tasks: buildChatTasks(dashboard.allTasks),
              exams: dashboard.exams.map((e) => ({
                title: e.title,
                subject: e.subject?.name ?? "Unknown",
                examDate: e.exam_date,
                daysAway: Math.ceil((new Date(e.exam_date).getTime() - Date.now()) / 86400000),
              })),
              assignments: dashboard.assignments.map((a) => ({
                title: a.title,
                subject: a.subject?.name ?? "Unknown",
                dueDate: a.due_date,
                priority: "medium" as const,
              })),
              subjects: [...new Set(dashboard.assignments.map((a) => a.subject?.name).filter(Boolean))].map((name) => ({ name: name! })),
              flashcardDueCount: dashboard.flashcardDueCount,
            }}
          />
        </div>
      </div>
    </div>
  )
}
