import "server-only"

import { createClient } from "@/lib/supabase/server"

export type HabitRow = {
  id: string
  user_id: string
  name: string
  description: string | null
  color: string
  frequency: "daily" | "weekly"
  created_at: string
}

export type HabitLogRow = {
  id: string
  habit_id: string
  user_id: string
  completed_date: string
  created_at: string
}

export type HabitWithStreak = HabitRow & {
  streak: number
  completedToday: boolean
  weeklyLogs: boolean[] // 7 days, starting from Monday
  last30Days: boolean[] // 30 days, oldest to newest
}

/**
 * getHabits — Ambil semua habits + logs untuk streak & weekly view.
 */
export async function getHabits(userId: string) {
  const supabase = await createClient()

  const { data: habits } = await supabase
    .from("habits")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(50)

  const habitList = (habits || []) as unknown as HabitRow[]

  if (habitList.length === 0) return []

  // Ambil logs 30 hari terakhir
  const today = new Date()
  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(today.getDate() - 30)

  const { data: logs } = await supabase
    .from("habit_logs")
    .select("habit_id, completed_date")
    .eq("user_id", userId)
    .gte("completed_date", thirtyDaysAgo.toISOString().split("T")[0])
    .limit(2000)

  const logList = (logs || []) as { habit_id: string; completed_date: string }[]

  // Build map: habit_id → Set of date strings
  const logMap = new Map<string, Set<string>>()
  logList.forEach((log) => {
    if (!logMap.has(log.habit_id)) {
      logMap.set(log.habit_id, new Set())
    }
    logMap.get(log.habit_id)!.add(log.completed_date)
  })

  const todayStr = today.toISOString().split("T")[0]

  // Hitung streak dan weekly untuk setiap habit
  return habitList.map((habit) => {
    const habitDates = logMap.get(habit.id) || new Set()

    // Streak: count consecutive days backwards from today
    let streak = 0
    const checkDate = new Date(today)
    for (let i = 0; i < 365; i++) {
      const dateStr = checkDate.toISOString().split("T")[0]
      if (habitDates.has(dateStr)) {
        streak++
      } else if (i > 0) {
        break // Streak putus (allow today to be incomplete)
      }
      checkDate.setDate(checkDate.getDate() - 1)
    }

    // Weekly view: Monday to Sunday
    const dayOfWeek = today.getDay()
    const monday = new Date(today)
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7))

    const weeklyLogs: boolean[] = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      weeklyLogs.push(habitDates.has(d.toISOString().split("T")[0]))
    }

    // Last 30 days view (oldest to newest)
    const last30Days: boolean[] = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      last30Days.push(habitDates.has(d.toISOString().split("T")[0]))
    }

    return {
      ...habit,
      streak,
      completedToday: habitDates.has(todayStr),
      weeklyLogs,
      last30Days,
    }
  })
}
