"use client"

import { useState, useEffect } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { TopBar } from "@/components/layout/topbar"
import { ReminderChecker } from "@/components/notifications/reminder-checker"
import { DesktopNotifier } from "@/components/notifications/desktop-notifier"
import { MobileNotificationBanner } from "@/components/notifications/mobile-notification-banner"
import { PageContainer } from "@/components/ui/page-container"
import { GlobalChatPopup } from "@/components/ai/global-chat"

import type { NotificationRow } from "@/lib/notifications/queries"

interface MainLayoutProps {
  children: React.ReactNode
  user: {
    id?: string
    display_name?: string | null
    avatar_url?: string | null
    email?: string | null
  }
  initialNotifications?: NotificationRow[]
  initialUnreadCount?: number
  desktopNotificationsEnabled?: boolean
}

export function MainLayout({ children, user, initialNotifications, initialUnreadCount, desktopNotificationsEnabled }: MainLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isTablet, setIsTablet] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth
      setIsMobile(w < 768)
      setIsTablet(w >= 768 && w < 1024)
      if (w >= 1024) setSidebarCollapsed(false)
      if (w >= 768 && w < 1024) setSidebarCollapsed(true)
    }
    check()
    window.addEventListener("resize", check)
    return () => window.removeEventListener("resize", check)
  }, [])

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {user.id && (
        <>
          <ReminderChecker userId={user.id} />
          <DesktopNotifier userId={user.id} enabled={!!desktopNotificationsEnabled} />
          <MobileNotificationBanner />
        </>
      )}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((prev) => !prev)}
        isMobile={isMobile}
        isTablet={isTablet}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        user={user}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <TopBar
            user={user}
            onMenuClick={() => setMobileOpen(true)}
            initialNotifications={initialNotifications}
            initialUnreadCount={initialUnreadCount}
          />
          <PageContainer>
            {children}
          </PageContainer>
        </main>
      </div>
      <GlobalChatPopup />
    </div>
  )
}