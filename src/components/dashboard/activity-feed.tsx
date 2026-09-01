"use client"

import { useState, useEffect } from "react"
import { CheckCircle2, FolderKanban, Timer, Target, Circle, Activity, BookOpen } from "lucide-react"
import { Card } from "@/components/ui/card"
import type { ActivityItem } from "@/lib/dashboard/queries"

const activityIcons: Record<string, React.ElementType> = {
  task_created: Circle,
  task_completed: CheckCircle2,
  project_created: FolderKanban,
  focus_completed: Timer,
  habit_logged: Target,
  assignment_completed: BookOpen,
}

const activityColors: Record<string, string> = {
  task_created: "text-info",
  task_completed: "text-success",
  project_created: "text-primary-light",
  focus_completed: "text-info",
  habit_logged: "text-warning",
  assignment_completed: "text-success",
}

const activityDotColors: Record<string, string> = {
  task_created: "bg-info",
  task_completed: "bg-success",
  project_created: "bg-primary-light",
  focus_completed: "bg-info",
  habit_logged: "bg-warning",
  assignment_completed: "bg-success",
}

function formatTimeAgo(timestamp: string, now: number): string {
  const then = new Date(timestamp).getTime()
  const diff = now - then
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return "Yesterday"
  return `${days}d ago`
}

interface ActivityFeedProps {
  activities: ActivityItem[]
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => { setNow(Date.now()) }, [])

  const displayActivities = activities.slice(0, 5)

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Recent Activity</h2>
        <span className="text-tiny text-text-tertiary font-medium bg-border/20 px-2 py-0.5 rounded-md">
          {activities.length} events
        </span>
      </div>

      <Card className="shadow-sm flex-1 flex flex-col">
        {displayActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-text-tertiary">
            <Activity className="w-8 h-8 mb-3 opacity-20" />
            <p className="text-sm font-medium text-text-secondary">No recent activity</p>
            <p className="text-xs text-text-tertiary mt-1">Start using FlowSpace to see your activity here</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="divide-y divide-border/30">
              {displayActivities.map((activity, i) => {
                const Icon = activityIcons[activity.type] || Circle
                const color = activityColors[activity.type] || "text-text-tertiary"
                const dotColor = activityDotColors[activity.type] || "bg-border"
                return (
                  <div
                    key={`${activity.type}-${activity.timestamp}-${i}`}
                    className="flex items-start gap-2 px-1 py-0.5 hover:bg-white/[0.015] transition-colors"
                  >
                    <div className="relative mt-0.5">
                      <div className="w-8 h-8 rounded-xl bg-border/25 flex items-center justify-center shrink-0">
                        <Icon className={`w-4 h-4 ${color}`} />
                      </div>
                      <div className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${dotColor} ring-2 ring-card`} />
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-sm text-text leading-snug">{activity.label}</p>
                      <p className="text-xs text-text-tertiary mt-0.5">{activity.description}</p>
                    </div>
                    <span className="text-tiny text-text-tertiary whitespace-nowrap shrink-0 font-medium pt-1">
                      {now ? formatTimeAgo(activity.timestamp, now) : ""}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}
