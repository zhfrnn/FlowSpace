"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import logo from "@/assets/flowspace-logo.png"

interface DesktopNotifierProps {
  userId: string
  enabled: boolean
}

export function DesktopNotifier({ userId, enabled }: DesktopNotifierProps) {
  const subscribed = useRef(false)
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>("default")

  useEffect(() => {
    if (!enabled || subscribed.current) return

    if (!("Notification" in window)) return

    setPermissionStatus(Notification.permission)

    if (Notification.permission === "default") {
      Notification.requestPermission().then((perm) => {
        setPermissionStatus(perm)
      })
    }

    if (Notification.permission !== "granted") return

    subscribed.current = true

    const supabase = createClient()

    const channel = supabase
      .channel("desktop-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const notif = payload.new as { title: string; message: string; type: string }
          if (Notification.permission === "granted") {
            new Notification(notif.title, {
              body: notif.message,
              icon: logo.src,
              tag: `flowspace-${notif.type}`,
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, enabled])

  // iOS standalone: show instruction banner
  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent)
  const isStandalone = typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches

  if (isIOS && isStandalone && permissionStatus !== "granted") {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 p-3 rounded-xl bg-card border border-border shadow-lg">
        <p className="text-xs text-text-secondary text-center">
          Enable notifications in <span className="font-medium text-text">Settings &gt; FlowSpace &gt; Notifications</span>
        </p>
      </div>
    )
  }

  return null
}
