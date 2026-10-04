"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Menu, Plus, Sparkles } from "lucide-react"
import { GlobalSearch } from "@/components/ui/global-search"
import { NotificationDropdown } from "@/components/ui/notification-dropdown"
import type { NotificationRow } from "@/lib/notifications/queries"

interface TopBarProps {
  user: {
    id?: string
    display_name?: string | null
    avatar_url?: string | null
    email?: string | null
  }
  onMenuClick: () => void
  initialNotifications?: NotificationRow[]
  initialUnreadCount?: number
}

const quickActions = [
  { icon: Plus, label: "Create Task", href: "/tasks" },
  { icon: Sparkles, label: "Plan My Day", href: "/ai-planner" },
]

export function TopBar({ user, onMenuClick, initialNotifications, initialUnreadCount }: TopBarProps) {
  const [dateLabel, setDateLabel] = useState("")

  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
    )
  }, [])

  return (
    <header className="sticky top-0 z-20 h-16 flex items-center justify-between border-b border-border/60 bg-background/85 backdrop-blur-xl px-4 md:px-8 shrink-0 gap-3 md:gap-6">
      {/* Left — Mobile menu (CSS-gated, tampil sejak paint pertama di HP) */}
      <div className="md:hidden">
        <button
          onClick={onMenuClick}
          className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Date */}
      {dateLabel && (
        <p className="hidden lg:block text-sm text-text-secondary shrink-0 tabular-nums">
          {dateLabel}
        </p>
      )}

      {/* Center — Search (hanya md+, cegah search ganda di HP saat reload) */}
      <div className="flex-1 flex justify-center hidden md:flex">
        <div className="w-full max-w-[800px]">
          <GlobalSearch isMobile={false} />
        </div>
      </div>

      {/* Right — Actions */}
      <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
        {/* Mobile search icon — grouped with right actions */}
        <div className="md:hidden">
          <GlobalSearch isMobile={true} />
        </div>

        {quickActions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.href}
              href={action.href}
              title={action.label}
              className="hidden md:flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border/60 bg-white/[0.04] text-sm text-text-secondary hover:text-text hover:border-border-light transition-all duration-150 cursor-pointer shrink-0"
            >
              <Icon className="w-4 h-4" />
              <span className="hidden lg:inline">{action.label}</span>
            </Link>
          )
        })}

        {/* Notifications */}
        <NotificationDropdown
          userId={user.id || ""}
          initialNotifications={initialNotifications || []}
          initialUnreadCount={initialUnreadCount || 0}
        />
      </div>
    </header>
  )
}
