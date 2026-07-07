"use server"

import { createServiceClient } from "@/lib/supabase/service"

type ReminderType = "deadline_overdue" | "deadline_today" | "deadline_tomorrow" | "deadline_this_week" | "habit_daily" | "habit_weekly"

async function hasBeenSent(userId: string, type: ReminderType, referenceId: string | null): Promise<boolean> {
  const supabase = createServiceClient()
  const today = new Date().toISOString().split("T")[0]

  const query = supabase
    .from("reminder_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("reminder_type", type)
    .eq("reminder_date", today)

  if (referenceId === null) {
    query.is("reference_id", null)
  } else {
    query.eq("reference_id", referenceId)
  }

  const { data } = await query.maybeSingle()

  return !!data
}

async function markSent(userId: string, type: ReminderType, referenceId: string | null) {
  const supabase = createServiceClient()
  const today = new Date().toISOString().split("T")[0]

  await supabase.from("reminder_logs").insert({
    user_id: userId,
    reminder_type: type,
    reference_id: referenceId,
    reminder_date: today,
  } as never)
}

async function createReminderNotification(
  userId: string,
  title: string,
  message: string,
  type: "task" | "habit" | "system",
  actionUrl: string,
) {
  const supabase = createServiceClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title,
    message,
    type,
    action_url: actionUrl,
    is_read: false,
  } as never)
}

export async function checkTaskDeadlines(userId: string) {
  const supabase = createServiceClient()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = today.toISOString().split("T")[0]

  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().split("T")[0]

  const nextWeek = new Date(today)
  nextWeek.setDate(today.getDate() + 7)
  const nextWeekStr = nextWeek.toISOString()

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, title, due_date, project_id")
    .eq("user_id", userId)
    .neq("status", "done")
    .not("due_date", "is", null)
    .order("due_date", { ascending: true })

  const taskList = (tasks || []) as Array<{ id: string; title: string; due_date: string; project_id: string | null }>

  const notifications: Array<{ title: string; message: string; actionUrl: string }> = []
  const logs: Array<{ type: ReminderType; refId: string | null }> = []

  for (const task of taskList) {
    const taskDate = new Date(task.due_date)
    const taskDateStr = task.due_date.split("T")[0]

    // Overdue
    if (taskDate < today) {
      const type: ReminderType = "deadline_overdue"
      if (!(await hasBeenSent(userId, type, task.id))) {
        const daysOverdue = Math.floor((today.getTime() - taskDate.getTime()) / (1000 * 60 * 60 * 24))
        notifications.push({
          title: "Overdue Task",
          message: `"${task.title}" is ${daysOverdue}d overdue`,
          actionUrl: "/tasks",
        })
        logs.push({ type, refId: task.id })
      }
      continue
    }

    // Due today
    if (taskDateStr === todayStr) {
      const type: ReminderType = "deadline_today"
      if (!(await hasBeenSent(userId, type, task.id))) {
        notifications.push({
          title: "Due Today",
          message: `"${task.title}" is due today`,
          actionUrl: "/tasks",
        })
        logs.push({ type, refId: task.id })
      }
      continue
    }

    // Due tomorrow
    if (taskDateStr === tomorrowStr) {
      const type: ReminderType = "deadline_tomorrow"
      if (!(await hasBeenSent(userId, type, task.id))) {
        notifications.push({
          title: "Due Tomorrow",
          message: `"${task.title}" is due tomorrow`,
          actionUrl: "/tasks",
        })
        logs.push({ type, refId: task.id })
      }
      continue
    }

    // Due this week
    if (task.due_date <= nextWeekStr) {
      const type: ReminderType = "deadline_this_week"
      if (!(await hasBeenSent(userId, type, task.id))) {
        const diffDays = Math.ceil((taskDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        notifications.push({
          title: "Upcoming Deadline",
          message: `"${task.title}" is due in ${diffDays}d`,
          actionUrl: "/tasks",
        })
        logs.push({ type, refId: task.id })
      }
    }
  }

  // Batch insert notifications + logs
  if (notifications.length > 0) {
    const supabaseN = createServiceClient()
    await supabaseN.from("notifications").insert(
      notifications.map((n) => ({
        user_id: userId,
        title: n.title,
        message: n.message,
        action_url: n.actionUrl,
        type: "task",
        is_read: false,
      })) as never
    )
  }

  if (logs.length > 0) {
    const todayDate = todayStr
    const supabaseL = createServiceClient()
    await supabaseL.from("reminder_logs").insert(
      logs.map((l) => ({
        user_id: userId,
        reminder_type: l.type,
        reference_id: l.refId,
        reminder_date: todayDate,
      })) as never
    )
  }

  return { notificationsCreated: notifications.length }
}

export async function checkHabitReminders(userId: string) {
  const supabase = createServiceClient()
  const today = new Date()
  const todayStr = today.toISOString().split("T")[0]

  const { data: habits } = await supabase
    .from("habits")
    .select("id, name, frequency")
    .eq("user_id", userId)
    .limit(50)

  const habitList = (habits || []) as Array<{ id: string; name: string; frequency: "daily" | "weekly" }>

  const dailyHabits = habitList.filter((h) => h.frequency === "daily")
  const weeklyHabits = habitList.filter((h) => h.frequency === "weekly")

  const notifications: Array<{ title: string; message: string; actionUrl: string }> = []
  const logs: Array<{ type: ReminderType; refId: string | null }> = []

  // Check daily habits
  if (dailyHabits.length > 0) {
    const habitIds = dailyHabits.map((h) => h.id)

    const { data: todayLogs } = await supabase
      .from("habit_logs")
      .select("habit_id")
      .eq("user_id", userId)
      .eq("completed_date", todayStr)
      .in("habit_id", habitIds)

    const loggedToday = new Set((todayLogs || []).map((l: { habit_id: string }) => l.habit_id))

    for (const habit of dailyHabits) {
      if (!loggedToday.has(habit.id)) {
        const type: ReminderType = "habit_daily"
        if (!(await hasBeenSent(userId, type, habit.id))) {
          notifications.push({
            title: "Habit Reminder",
            message: `Don't forget to "${habit.name}" today`,
            actionUrl: "/habits",
          })
          logs.push({ type, refId: habit.id })
        }
      }
    }
  }

  // Check weekly habits
  if (weeklyHabits.length > 0) {
    const weekAgo = new Date(today)
    weekAgo.setDate(today.getDate() - 7)
    const weekAgoStr = weekAgo.toISOString().split("T")[0]

    const habitIds = weeklyHabits.map((h) => h.id)

    const { data: weekLogs } = await supabase
      .from("habit_logs")
      .select("habit_id")
      .eq("user_id", userId)
      .in("habit_id", habitIds)
      .gte("completed_date", weekAgoStr)

    const loggedThisWeek = new Set((weekLogs || []).map((l: { habit_id: string }) => l.habit_id))

    for (const habit of weeklyHabits) {
      if (!loggedThisWeek.has(habit.id)) {
        const type: ReminderType = "habit_weekly"
        if (!(await hasBeenSent(userId, type, habit.id))) {
          notifications.push({
            title: "Weekly Habit Reminder",
            message: `Don't forget to "${habit.name}" this week`,
            actionUrl: "/habits",
          })
          logs.push({ type, refId: habit.id })
        }
      }
    }
  }

  // Batch insert
  if (notifications.length > 0) {
    const supabaseN = createServiceClient()
    await supabaseN.from("notifications").insert(
      notifications.map((n) => ({
        user_id: userId,
        title: n.title,
        message: n.message,
        action_url: n.actionUrl,
        type: "habit",
        is_read: false,
      })) as never
    )
  }

  if (logs.length > 0) {
    const supabaseL = createServiceClient()
    await supabaseL.from("reminder_logs").insert(
      logs.map((l) => ({
        user_id: userId,
        reminder_type: l.type,
        reference_id: l.refId,
        reminder_date: todayStr,
      })) as never
    )
  }

  return { notificationsCreated: notifications.length }
}

export async function checkAllReminders(userId: string) {
  const [deadlineResult, habitResult] = await Promise.all([
    checkTaskDeadlines(userId),
    checkHabitReminders(userId),
  ])

  return {
    total: deadlineResult.notificationsCreated + habitResult.notificationsCreated,
    deadlines: deadlineResult.notificationsCreated,
    habits: habitResult.notificationsCreated,
  }
}
