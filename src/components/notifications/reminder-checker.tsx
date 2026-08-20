"use client"

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/query/keys"

interface ReminderCheckerProps {
  userId: string
}

export function ReminderChecker({ userId }: ReminderCheckerProps) {
  const qc = useQueryClient()

  useEffect(() => {
    // ponytail: sessionStorage = sekali per buka aplikasi, bukan tiap navigasi
    if (typeof window === "undefined") return
    if (sessionStorage.getItem("flowspace:reminders-checked")) return
    sessionStorage.setItem("flowspace:reminders-checked", "1")

    async function check() {
      try {
        const { checkAllReminders } = await import("@/lib/reminders/actions")
        const result = await checkAllReminders(userId)
        if (result.total > 0) {
          console.log(`[ReminderChecker] Created ${result.total} notifications (${result.deadlines} deadlines, ${result.habits} habits)`)
          qc.invalidateQueries({ queryKey: queryKeys.notifications })
        }
      } catch {
        // Silently fail — reminders are non-critical
      }
    }

    const timer = setTimeout(check, 3000)
    return () => clearTimeout(timer)
  }, [userId, qc])

  return null
}
