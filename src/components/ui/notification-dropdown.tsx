"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Bell,
  CheckCheck,
  Trash2,
  X,
  ArrowRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
} from "@/lib/query/hooks"
import { typeConfig, timeAgo } from "@/lib/notifications/config"
import type { NotificationRow } from "@/lib/notifications/queries"

interface NotificationItemProps {
  notification: NotificationRow
  onMarkRead: (id: string) => void
  onDelete: (id: string) => void
}

function NotificationItem({ notification, onMarkRead, onDelete }: NotificationItemProps) {
  const router = useRouter()
  const config = typeConfig[notification.type] || typeConfig.system
  const Icon = config.icon

  const handleClick = () => {
    if (!notification.is_read) {
      onMarkRead(notification.id)
    }
    if (notification.action_url) {
      router.push(notification.action_url)
    }
  }

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") handleClick() }}
      className={cn(
        "w-full text-left px-5 py-4 flex items-start gap-3 transition-colors group cursor-pointer",
        notification.is_read
          ? "hover:bg-white/[0.02]"
          : "bg-white/[0.03] hover:bg-white/[0.04]"
      )}
    >
      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5", config.bg)}>
        <Icon className={cn("w-4 h-4", config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={cn(
            "text-sm leading-snug",
            notification.is_read ? "text-text-secondary" : "text-text font-medium"
          )}>
            {notification.title}
          </p>
          {!notification.is_read && (
            <span className="w-1.5 h-1.5 rounded-full bg-primary-light shrink-0 mt-1.5" />
          )}
        </div>
        <p className={cn(
          "text-xs mt-0.5 leading-relaxed",
          notification.is_read ? "text-text-tertiary" : "text-text-secondary"
        )}>
          {notification.message}
        </p>
        <div className="flex items-center gap-2 mt-1.5">
          <span suppressHydrationWarning className="text-tiny text-text-tertiary">{timeAgo(notification.created_at)}</span>
        </div>
      </div>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" onClick={(e) => e.stopPropagation()}>
        {!notification.is_read && (
          <span
            onClick={() => onMarkRead(notification.id)}
            className="p-1 rounded-md hover:bg-white/[0.06] text-text-tertiary hover:text-text transition-colors cursor-pointer inline-flex items-center justify-center"
            title="Mark as read"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onMarkRead(notification.id) }}
          >
            <CheckCheck className="w-3.5 h-3.5" />
          </span>
        )}
        <span
          onClick={() => onDelete(notification.id)}
          className="p-1 rounded-md hover:bg-danger/10 text-text-tertiary hover:text-danger transition-colors cursor-pointer inline-flex items-center justify-center"
          title="Delete"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onDelete(notification.id) }}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  )
}

interface NotificationDropdownProps {
  userId: string
  initialNotifications: NotificationRow[]
  initialUnreadCount: number
}

export function NotificationDropdown({
  userId,
  initialNotifications,
  initialUnreadCount,
}: NotificationDropdownProps) {
  const [open, setOpen] = useState(false)
  const { data: { notifications, unreadCount } } = useNotifications(userId, initialNotifications, initialUnreadCount)
  const markReadMutation = useMarkNotificationRead()
  const markAllReadMutation = useMarkAllNotificationsRead()
  const deleteMutation = useDeleteNotification()
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener("mousedown", handler)
    }
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const handleMarkRead = (id: string) => {
    markReadMutation.mutate(id)
  }

  const handleMarkAllRead = () => {
    markAllReadMutation.mutate(userId)
  }

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id)
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative flex items-center justify-center w-10 h-10 rounded-xl hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px]" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
              className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-primary-light text-tiny font-bold text-white px-1 leading-none"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.15, ease: [0.25, 0.1, 0.25, 1] as const }}
              className="absolute right-0 top-full mt-2 w-[360px] max-h-[520px] flex flex-col rounded-xl bg-card border border-border shadow-elevated z-50 max-md:fixed max-md:left-3 max-md:right-3 max-md:top-20 max-md:w-auto max-md:max-h-[calc(100dvh-6rem)]"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-text">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="text-tiny font-medium text-text-tertiary bg-white/[0.06] px-1.5 py-0.5 rounded-md tabular-nums">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="p-1 rounded-md hover:bg-white/[0.06] text-text-tertiary hover:text-text transition-colors cursor-pointer"
                      title="Mark all as read"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => setOpen(false)}
                    className="p-1 rounded-md hover:bg-white/[0.06] text-text-tertiary hover:text-text transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Recent Activity label */}
              <div className="px-5 pt-3 pb-1">
                <h4 className="text-tiny font-semibold uppercase tracking-wider text-text-tertiary">
                  Recent Activity
                </h4>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 px-5">
                    <div className="w-12 h-12 rounded-xl bg-white/[0.04] flex items-center justify-center mb-3">
                      <Bell className="w-6 h-6 text-text-tertiary/40" />
                    </div>
                    <p className="text-sm font-medium text-text-secondary">You&apos;re all caught up</p>
                    <p className="text-xs text-text-tertiary mt-1">No notifications yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {notifications.map((n) => (
                      <NotificationItem
                        key={n.id}
                        notification={n}
                        onMarkRead={handleMarkRead}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-border shrink-0">
                <button
                  onClick={() => { setOpen(false); router.push("/notifications") }}
                  className="w-full flex items-center justify-between px-5 py-2.5 text-xs font-medium text-text-tertiary hover:text-text hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  View All Activity
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
