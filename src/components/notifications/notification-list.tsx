"use client"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ListTodo, Target, FolderKanban, Bell, CheckCheck, ArrowRight, Activity, Timer, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@/lib/query/hooks"
import { typeConfig, timeAgo } from "@/lib/notifications/config"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { NotificationRow } from "@/lib/notifications/queries"

const FILTERS = ["all", "task", "habit", "project", "focus"] as const
type Filter = (typeof FILTERS)[number]

const filterLabels: Record<Filter, string> = {
  all: "All",
  task: "Tasks",
  habit: "Habits",
  project: "Projects",
  focus: "Focus",
}

const summaryCards = [
  { key: "all", icon: Activity, label: "Total", accent: "text-primary-light", bg: "bg-primary-light/10" },
  { key: "task", icon: ListTodo, label: "Tasks", accent: "text-primary-light", bg: "bg-primary-light/10" },
  { key: "habit", icon: Target, label: "Habits", accent: "text-warning", bg: "bg-warning/10" },
  { key: "project", icon: FolderKanban, label: "Projects", accent: "text-info", bg: "bg-info/10" },
] as const

function supportingText(key: string, count: number): string {
  if (count === 0) return "No activity yet"
  const map: Record<string, string> = {
    all: "Total entries",
    task: "Task updates",
    habit: "Habit logs",
    project: "Project changes",
    focus: "Focus sessions",
  }
  return map[key] || "Recent activity"
}

function groupByTime(notifications: NotificationRow[], today: Date): [string, NotificationRow[]][] {
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const weekAgo = new Date(today)
  weekAgo.setDate(weekAgo.getDate() - 7)

  const groups: Record<string, NotificationRow[]> = {}
  for (const n of notifications) {
    const d = new Date(n.created_at)
    const date = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    let key: string
    if (date.getTime() === today.getTime()) key = "Today"
    else if (date.getTime() === yesterday.getTime()) key = "Yesterday"
    else if (date > weekAgo) key = "This Week"
    else continue

    if (!groups[key]) groups[key] = []
    groups[key].push(n)
  }
  return Object.entries(groups)
}

function countByType(notifications: NotificationRow[], type: string): number {
  if (type === "all") return notifications.length
  return notifications.filter((n) => n.type === type).length
}

interface NotificationListProps {
  userId: string
  initialNotifications: NotificationRow[]
  initialUnreadCount: number
}

export function NotificationList({
  userId,
  initialNotifications,
  initialUnreadCount,
}: NotificationListProps) {
  const [filter, setFilter] = useState<Filter>("all")
  const [today, setToday] = useState<Date | null>(null)
  const { data: { notifications, unreadCount } } = useNotifications(userId, initialNotifications, initialUnreadCount)
  const markReadMutation = useMarkNotificationRead()
  const markAllReadMutation = useMarkAllNotificationsRead()
  const router = useRouter()

  useEffect(() => {
    const now = new Date()
    setToday(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
  }, [])

  const filtered = useMemo(() => {
    if (filter === "all") return notifications
    return notifications.filter((n) => n.type === filter)
  }, [notifications, filter])

  const grouped = useMemo(() => today ? groupByTime(filtered, today) : [], [filtered, today])

  const handleClick = (n: NotificationRow) => {
    if (!n.is_read) {
      markReadMutation.mutate(n.id)
    }
    if (n.action_url) {
      router.push(n.action_url)
    }
  }

  const typeBadge: Record<string, string> = {
    task: "bg-primary-light/10 text-primary-light border-primary-light/20",
    habit: "bg-warning/10 text-warning border-warning/20",
    project: "bg-info/10 text-info border-info/20",
    focus: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    system: "bg-text-tertiary/10 text-text-tertiary border-border",
    ai: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  }

  return (
    <div className="page-section">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text tracking-tight">Activity</h1>
          <p className="text-sm text-text-tertiary mt-0.5">
            Track actions across your workspace.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => markAllReadMutation.mutate(userId)}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((card) => {
          const count = countByType(notifications, card.key)
          const Icon = card.icon
          return (
            <div
              key={card.key}
              className="rounded-xl bg-card border border-border px-4 py-4 hover:border-border-light transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", card.bg)}>
                  <Icon className={cn("w-4 h-4", card.accent)} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-text-tertiary font-medium">{card.label}</p>
                  <p className="text-lg font-semibold text-text tabular-nums mt-0.5">{count}</p>
                </div>
              </div>
              <p className="text-[11px] text-text-tertiary/60 mt-2 pt-2 border-t border-border/50">
                {supportingText(card.key, count)}
              </p>
            </div>
          )
        })}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {FILTERS.map((f) => {
          const count = countByType(notifications, f)
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer",
                filter === f
                  ? "bg-primary-light text-white shadow-sm"
                  : "text-text-tertiary hover:text-text hover:bg-border/30"
              )}
            >
              {filterLabels[f]}
              {count > 0 && (
                <span className={cn(
                  "text-[11px] tabular-nums leading-none",
                  filter === f
                    ? "text-white/80"
                    : "text-text-tertiary/60"
                )}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
        {filter !== "all" && (
          <button
            onClick={() => setFilter("all")}
            className="text-xs text-text-tertiary hover:text-text ml-1 cursor-pointer transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex flex-col">
        {grouped.length === 0 ? (
          <div className="flex flex-col items-center pt-12 pb-16">
            <div className="relative mb-8">
              <div className="w-32 h-32 rounded-full bg-primary-light/5 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-primary-light/10 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-primary-light/15 flex items-center justify-center">
                    <Activity className="w-7 h-7 text-primary-light" />
                  </div>
                </div>
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-primary-light/20" />
              <div className="absolute -bottom-1 -left-2 w-2 h-2 rounded-full bg-primary-light/15" />
              <div className="absolute top-1/2 -right-4 w-1.5 h-1.5 rounded-full bg-primary-light/25" />
              <div className="absolute top-1/3 -left-3 w-2 h-2 rounded-full bg-info/20" />
            </div>
            <h3 className="text-base font-semibold text-text mb-1.5">No activity yet</h3>
            <p className="text-sm text-text-tertiary max-w-xs text-center leading-relaxed mb-6">
              Your actions from tasks, habits, projects, and focus sessions will appear here as you use FlowSpace.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/tasks">
                <Button size="sm" variant="primary">
                  <Plus className="w-3.5 h-3.5" />
                  Create Task
                </Button>
              </Link>
              <Link href="/habits">
                <Button size="sm" variant="secondary">
                  <Plus className="w-3.5 h-3.5" />
                  Create Habit
                </Button>
              </Link>
              <Link href="/projects">
                <Button size="sm" variant="secondary">
                  <Plus className="w-3.5 h-3.5" />
                  Create Project
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {grouped.map(([label, items]) => (
              <div key={label} className="space-y-1">
                <div className="flex items-center gap-3 px-1 mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary/70">
                    {label}
                  </h3>
                  <div className="flex-1 h-px bg-border/50" />
                  <span className="text-[11px] text-text-tertiary/50 tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {items.map((n, idx) => {
                    const config = typeConfig[n.type] || typeConfig.system
                    const Icon = config.icon
                    return (
                      <button
                        key={n.id}
                        onClick={() => handleClick(n)}
                        className="w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-white/[0.02] transition-colors group"
                      >
                        <div className="relative mt-0.5">
                          <div className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                            config.bg
                          )}>
                            <Icon className={cn("w-3.5 h-3.5", config.color)} />
                          </div>
                          {idx < items.length - 1 && (
                            <div className="absolute top-7 left-1/2 -translate-x-1/2 w-px h-[calc(100%+4px)] bg-border/40" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className={cn(
                              "text-sm leading-snug",
                              n.is_read ? "text-text-secondary" : "text-text font-medium"
                            )}>
                              {n.title}
                            </p>
                            <span suppressHydrationWarning className="text-[11px] text-text-tertiary/50 whitespace-nowrap shrink-0 pt-0.5 tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                              {timeAgo(n.created_at)}
                            </span>
                          </div>
                          <p className="text-xs text-text-tertiary mt-0.5 leading-relaxed line-clamp-1">
                            {n.message}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className={cn(
                              "text-[10px] font-medium px-1.5 py-0.5 rounded-full border",
                              typeBadge[n.type] || typeBadge.system
                            )}>
                              {filterLabels[n.type as Filter] || n.type}
                            </span>
                            {!n.is_read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-primary-light" />
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
