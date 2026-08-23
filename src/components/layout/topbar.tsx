"use client"

import Link from "next/link"
import { useTransition } from "react"
import { ChevronDown, Menu } from "lucide-react"
import { Avatar } from "@/components/ui/avatar"
import { GlobalSearch } from "@/components/ui/global-search"
import { NotificationDropdown } from "@/components/ui/notification-dropdown"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { signOut } from "@/lib/auth/actions"
import { cn } from "@/lib/utils"
import { useGamification } from "@/features/gamification/hooks"
import { LevelBadge } from "@/features/gamification/components/level-badge"
import type { NotificationRow } from "@/lib/notifications/queries"

interface TopBarProps {
  user: {
    id?: string
    display_name?: string | null
    avatar_url?: string | null
    email?: string | null
  }
  isMobile: boolean
  onMenuClick: () => void
  initialNotifications?: NotificationRow[]
  initialUnreadCount?: number
}

export function TopBar({ user, isMobile, onMenuClick, initialNotifications, initialUnreadCount }: TopBarProps) {
  const initials = (user.display_name || user.email || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  const { data: gamification } = useGamification(user.id ?? "")
  const [isPending, startTransition] = useTransition()

  const handleSignOut = () => {
    startTransition(async () => {
      await signOut()
    })
  }

  return (
    <header className="sticky top-0 z-20 h-16 flex items-center justify-between border-b border-border/60 bg-background/85 backdrop-blur-xl px-8 shrink-0 gap-6">
      {/* Left — Mobile menu */}
      {isMobile && (
        <button
          onClick={onMenuClick}
          className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}

      {/* Center — Search */}
      <div className={cn(
        "flex-1 flex justify-center",
        isMobile ? "hidden md:flex" : "flex"
      )}>
        <div className="w-full max-w-[800px]">
          <GlobalSearch isMobile={false} />
        </div>
      </div>

      {/* Mobile search icon */}
      <div className="md:hidden">
        <GlobalSearch isMobile={true} />
      </div>

      {/* Right — Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {gamification && (
          <LevelBadge
            level={gamification.currentLevel}
            currentXp={gamification.levelInfo.current}
            nextLevelXp={gamification.levelInfo.next}
            size="sm"
          />
        )}

        {/* Notifications */}
        <NotificationDropdown
          userId={user.id || ""}
          initialNotifications={initialNotifications || []}
          initialUnreadCount={initialUnreadCount || 0}
        />

        {/* Divider */}
        <div className="w-px h-5 bg-border mx-1" />

        {/* Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 pl-1 pr-0.5 py-1 rounded-xl hover:bg-border/20 transition-colors cursor-pointer">
              <Avatar
                src={user.avatar_url || undefined}
                fallback={initials}
                className="w-8 h-8"
              />
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-text leading-tight">
                  {user.display_name || "User"}
                </p>
                <p className="text-tiny text-text-tertiary leading-tight">
                  {user.email || ""}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-text-tertiary hidden md:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mt-2 rounded-xl border-border/80 shadow-elevated z-50">
            <div className="px-3 py-2 font-normal">
              <p className="text-sm font-medium text-text">{user.display_name || "User"}</p>
              <p className="text-xs text-text-secondary mt-0.5">{user.email || ""}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings" className="w-full text-sm">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              disabled={isPending}
              className="w-full text-sm text-danger cursor-pointer"
            >
              {isPending ? "Signing out..." : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}