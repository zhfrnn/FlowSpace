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
import { GamificationPanel } from "@/features/gamification/components/gamification-panel"
import { useGamification } from "@/features/gamification/hooks"
import type { DashboardData } from "@/lib/dashboard/queries"

const CalendarWidget = dynamic(
  () => import("@/components/dashboard/calendar-widget").then((m) => ({ default: m.CalendarWidget })),
  { loading: () => <CalendarSkeleton /> }
)

const ActivityFeed = dynamic(
  () => import("@/components/dashboard/activity-feed").then((m) => ({ default: m.ActivityFeed })),
  { loading: () => <ActivityFeedSkeleton /> }
)

const AIPanel = dynamic(
  () => import("@/components/dashboard/ai-panel").then((m) => ({ default: m.AIPanel })),
  { loading: () => <AIPanelSkeleton /> }
)

function CalendarSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-text">Calendar</h2>
      </div>
      <Card className="p-3 shadow-sm animate-pulse">
        <div className="h-3 w-20 bg-border rounded-sm mb-2" />
        <div className="grid grid-cols-7 gap-0.5 mb-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-4 bg-border rounded-sm" />
          ))}
        </div>
        <div className="mt-2 pt-2 border-t border-border/50 space-y-1">
          <div className="h-2 w-24 bg-border rounded-sm" />
          <div className="h-2 w-20 bg-border rounded-sm" />
        </div>
      </Card>
    </section>
  )
}

function ActivityFeedSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-text">Recent Activity</h2>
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
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-text">Command Center</h2>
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

export function DashboardShell({ initialData }: { initialData: DashboardData }) {
  const { data: dashboard } = useDashboard(initialData)
  const userId = initialData.userId
  const { data: gamification } = useGamification(userId)

  const allCalendarTasks = [...dashboard.todayTasks, ...dashboard.upcomingTasks]

  return (
    <div className="page-section max-md:gap-4">
      <HeroSection displayName={null} />

      <div className="panel-grid lg:grid-cols-12 items-start">
        <div className="lg:col-span-8">
          <PremiumStats
            activeTasks={dashboard.activeTasks}
            focusMinutesToday={dashboard.focusMinutesToday}
            habitStreak={dashboard.habitStreak}
            upcomingDeadlines={dashboard.upcomingDeadlines}
          />
        </div>
        <div className="lg:col-span-4">
          {gamification && (
            <GamificationPanel
              totalXp={gamification.totalXp}
              currentLevel={gamification.currentLevel}
              achievements={gamification.achievements}
            />
          )}
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12 items-start">
        <div className="lg:col-span-4">
          <WeeklyChart focusSessions={dashboard.focusSessions} />
        </div>
        <div className="lg:col-span-8">
          <InsightsSection
            completedTasks={dashboard.completedTasks}
            focusSessions={dashboard.focusSessions}
            upcomingDeadlines={dashboard.upcomingDeadlines}
            habitStreak={dashboard.habitStreak}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 xl:col-span-8">
          <TaskOverview
            todayTasks={dashboard.todayTasks}
            upcomingTasks={dashboard.upcomingTasks}
            completedTasks={dashboard.completedTasks}
          />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <CalendarWidget tasks={allCalendarTasks} />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 xl:col-span-8">
          <ProjectShowcase projects={dashboard.projects} />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <HabitStreaks
            habits={dashboard.habits}
            habitLogs={dashboard.habitLogs}
            habitStreak={dashboard.habitStreak}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 xl:col-span-8">
          <ActivityFeed activities={dashboard.recentActivity} />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <AIPanel />
        </div>
      </div>
    </div>
  )
}
