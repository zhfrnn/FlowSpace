"use client"

import dynamic from "next/dynamic"
import { useState, useEffect } from "react"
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
      <div className="flex items-center justify-between mb-3">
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
      <div className="flex items-center justify-between mb-3">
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
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  const { data: dashboard } = useDashboard(initialData)
  const userId = initialData.userId
  const { data: gamification } = useGamification(userId)

  const allCalendarTasks = [...dashboard.todayTasks, ...dashboard.upcomingTasks]

  return (
    <div className="page-section max-md:gap-4">
      <HeroSection displayName={displayName} />

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-12">
          <PremiumStats
            activeTasks={dashboard.activeTasks}
            focusMinutesToday={dashboard.focusMinutesToday}
            habitStreak={dashboard.habitStreak}
            upcomingDeadlines={dashboard.upcomingDeadlines}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TaskOverview
            todayTasks={dashboard.todayTasks}
            upcomingTasks={dashboard.upcomingTasks}
            completedTasks={dashboard.completedTasks}
          />
        </div>
        <div className="lg:col-span-5">
          {mounted && gamification ? (
            <GamificationPanel
              totalXp={gamification.totalXp}
              currentLevel={gamification.currentLevel}
              achievements={gamification.achievements}
            />
          ) : (
            <div className="animate-pulse flex-1">
              <Card spacing="md" className="h-full">
                <div className="h-5 w-24 bg-border rounded-md mb-4" />
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <div className="h-3 w-8 bg-border rounded-sm" />
                    <div className="h-3 w-16 bg-border rounded-sm" />
                  </div>
                  <div className="h-2 rounded-full bg-border" />
                  <div className="h-3 w-48 bg-border rounded-sm" />
                </div>
                <div className="mt-5 space-y-2">
                  <div className="h-3 w-20 bg-border rounded-sm" />
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-xl bg-border/30">
                      <div className="w-3 h-3 rounded-full bg-border" />
                      <div className="flex-1 space-y-1">
                        <div className="h-3 w-3/4 bg-border rounded-sm" />
                        <div className="h-2.5 w-1/2 bg-border rounded-sm" />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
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

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CalendarWidget tasks={allCalendarTasks} />
        </div>
        <div className="lg:col-span-5">
          <HabitStreaks
            habits={dashboard.habits}
            habitLogs={dashboard.habitLogs}
            habitStreak={dashboard.habitStreak}
          />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProjectShowcase projects={dashboard.projects} />
        </div>
        <div className="lg:col-span-5">
          <ActivityFeed activities={dashboard.recentActivity} />
        </div>
      </div>

      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-12">
          <AIPanel />
        </div>
      </div>
    </div>
  )
}
