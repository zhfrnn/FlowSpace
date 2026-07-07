import { createServiceClient } from "@/lib/supabase/service"

function getClient() {
  return createServiceClient()
}

export async function notifyTaskCreated(userId: string, title: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Task Created",
    message: `"${title}" has been created.`,
    type: "task",
    action_url: "/tasks",
    is_read: false,
  } as never)
}

export async function notifyTaskCompleted(userId: string, title: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Task Completed",
    message: `"${title}" is done. Great work!`,
    type: "task",
    action_url: "/tasks",
    is_read: false,
  } as never)
}

export async function notifyProjectCreated(userId: string, name: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Project Created",
    message: `"${name}" project is ready.`,
    type: "project",
    action_url: "/projects",
    is_read: false,
  } as never)
}

export async function notifyProjectCompleted(userId: string, name: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Project Completed",
    message: `"${name}" is complete!`,
    type: "project",
    action_url: "/projects",
    is_read: false,
  } as never)
}

export async function notifyFocusCompleted(userId: string, minutes: number) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Focus Session Complete",
    message: `You focused for ${minutes} minutes.`,
    type: "focus",
    action_url: "/focus",
    is_read: false,
  } as never)
}

export async function notifyHabitStreak(userId: string, streak: number, habitName: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Streak Increased",
    message: `${streak}-day streak for "${habitName}"!`,
    type: "habit",
    action_url: "/habits",
    is_read: false,
  } as never)
}

export async function notifyTaskDueSoon(userId: string, title: string, daysUntilDue: number) {
  const supabase = getClient()
  const label = daysUntilDue === 0 ? "due today" : daysUntilDue < 0 ? `${Math.abs(daysUntilDue)}d overdue` : `due in ${daysUntilDue}d`
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Task Deadline Reminder",
    message: `"${title}" is ${label}`,
    type: "task",
    action_url: "/tasks",
    is_read: false,
  } as never)
}

export async function notifyHabitReminder(userId: string, habitName: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Habit Reminder",
    message: `Don't forget to "${habitName}" today`,
    type: "habit",
    action_url: "/habits",
    is_read: false,
  } as never)
}

export async function notifySystem(userId: string, title: string, message: string, actionUrl?: string) {
  const supabase = getClient()
  await supabase.from("notifications").insert({
    user_id: userId,
    title,
    message,
    type: "system",
    action_url: actionUrl || null,
    is_read: false,
  } as never)
}
