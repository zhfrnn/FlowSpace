"use client"

import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/query/keys"

interface ReminderCheckerProps {
  userId: string
}

export function ReminderChecker({ userId }: ReminderCheckerProps) {
  const qc = useQueryClient()
  const checked = useRef(false)

  useEffect(() => {
    if (checked.current) return
    checked.current = true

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
