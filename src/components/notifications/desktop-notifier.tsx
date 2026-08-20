"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import logo from "@/assets/flowspace-logo.png"

interface DesktopNotifierProps {
  userId: string
  enabled: boolean
}

export function DesktopNotifier({ userId, enabled }: DesktopNotifierProps) {
  const subscribed = useRef(false)

  useEffect(() => {
    if (!enabled || subscribed.current) return

    if (!("Notification" in window)) return

    if (Notification.permission === "default") {
      Notification.requestPermission()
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

  return null
}
