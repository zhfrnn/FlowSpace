"use client"

import { useDashboard } from "@/lib/query/hooks"
import { HeroSection } from "@/components/dashboard/hero-section"
import { PremiumStats } from "@/components/dashboard/premium-stats"
import { TaskOverview } from "@/components/dashboard/task-overview"
import { ProjectShowcase } from "@/components/dashboard/project-showcase"
import { HabitStreaks } from "@/components/dashboard/habit-streaks"
import { WeeklyChart } from "@/components/dashboard/weekly-chart"
import { FocusWidget } from "@/components/dashboard/focus-widget"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { AIPanel } from "@/components/dashboard/ai-panel"
import { TodayAgenda } from "@/components/dashboard/today-agenda"
import type { DashboardData } from "@/lib/dashboard/queries"

export function DashboardShell({ initialData, displayName }: { initialData: DashboardData; displayName: string | null }) {
  const { data } = useDashboard(initialData)
  const dashboard = data ?? initialData

  return (
    <div className="page-section max-md:gap-1">
      <HeroSection
        displayName={displayName}
        activeSession={dashboard.activeSession}
        classSchedule={dashboard.classSchedule}
        todayTaskCount={dashboard.todayTasks.length}
      />

      {/* KPI row */}
      <div className="panel-grid lg:grid-cols-12">
        <div className="lg:col-span-12">
          <PremiumStats
            activeTasks={dashboard.activeTasks}
            urgentTasks={dashboard.urgentTasks}
            tasksCompletedToday={dashboard.tasksCompletedToday}
            focusMinutesToday={dashboard.focusMinutesToday}
            focusMinutesWeek={dashboard.focusMinutesWeek}
            focusPrevWeekMinutes={dashboard.focusPrevWeekMinutes}
            habitStreak={dashboard.habitStreak}
            personalBestStreak={dashboard.personalBestStreak}
            userId={dashboard.userId}
          />
        </div>
      </div>

      {/* Body: main 8 + rail 4 */}
      <div className="panel-grid lg:grid-cols-12">
        {/* MAIN */}
        <div className="lg:col-span-8 min-w-0 flex flex-col gap-4">
          <div className="panel-grid sm:grid-cols-2">
            <WeeklyChart focusWeekDetail={dashboard.focusWeekDetail} />
            <FocusWidget
              activeSession={dashboard.activeSession}
              focusMinutesToday={dashboard.focusMinutesToday}
            />
          </div>

          <TaskOverview
            todayTasks={dashboard.todayTasks}
            upcomingTasks={dashboard.upcomingTasks}
            completedTasks={dashboard.completedTasks}
            assignments={dashboard.assignments}
            allTasks={dashboard.allTasks}
          />

          <ProjectShowcase projects={dashboard.projects} />
        </div>

        {/* RAIL */}
        <aside className="lg:col-span-4 min-w-0 flex flex-col gap-4">
          <HabitStreaks
            habits={dashboard.habits}
            habitLogs={dashboard.habitLogs}
            habitStreak={dashboard.habitStreak}
          />
          <AIPanel />
          <TodayAgenda
            classSchedule={dashboard.classSchedule}
            todayTasks={dashboard.todayTasks}
            activeSession={dashboard.activeSession}
          />
          <ActivityFeed activities={dashboard.recentActivity} />
        </aside>
      </div>
    </div>
  )
}
