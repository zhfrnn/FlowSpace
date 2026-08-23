"use client"

import { useEffect, useState } from "react"
import { Bell, X } from "lucide-react"

export function MobileNotificationBanner() {
  const [show, setShow] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    // Cek apakah sudah pernah dismiss
    if (localStorage.getItem("notif-banner-dismissed") === "true") {
      setDismissed(true)
      return
    }

    // Hanya tampilkan di mobile
    const isMobile = window.innerWidth < 768
    if (!isMobile) return

    // Cek permission status
    if (!("Notification" in window)) return
    if (Notification.permission === "granted" || Notification.permission === "denied") return

    setShow(true)
  }, [])

  const handleEnable = async () => {
    if ("Notification" in window) {
      const perm = await Notification.requestPermission()
      if (perm === "granted") {
        setShow(false)
      }
    }
  }

  const handleDismiss = () => {
    localStorage.setItem("notif-banner-dismissed", "true")
    setDismissed(true)
    setShow(false)
  }

  if (!show || dismissed) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 p-4 rounded-xl bg-card border border-border shadow-lg">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
          <Bell className="w-5 h-5 text-primary-light" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text">Enable notifications?</p>
          <p className="text-xs text-text-secondary mt-0.5">
            Get reminded about tasks and habits
          </p>
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={handleEnable}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary-light text-background hover:bg-primary-light/90 transition-colors cursor-pointer"
            >
              Enable
            </button>
            <button
              onClick={handleDismiss}
              className="px-3 py-1.5 text-xs font-medium rounded-lg text-text-secondary hover:text-text hover:bg-border/30 transition-colors cursor-pointer"
            >
              Not now
            </button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 rounded-lg hover:bg-border/30 text-text-tertiary hover:text-text transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
