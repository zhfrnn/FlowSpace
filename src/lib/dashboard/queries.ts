import "server-only"

import { createClient } from "@/lib/supabase/server"
import { formatDateKey } from "@/lib/utils"

export type TaskData = {
  id: string
  title: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "todo" | "in_progress" | "done"
  due_date: string | null
  end_time: string | null
  color: string | null
  tags: string[]
  project_id: string | null
  created_at?: string
}

export type ProjectData = {
  id: string
  name: string
  color: string
  status: string
  deadline: string | null
  created_at: string
  progress: number
  taskCount: number
  completedCount: number
}

export type HabitData = {
  id: string
  name: string
  color: string
  frequency: string
}

export type ActivityItem = {
  type: "task_created" | "task_completed" | "project_created" | "focus_completed" | "habit_logged" | "assignment_completed"
  label: string
  description: string
  timestamp: string
}

export type ExamData = {
  id: string
  title: string
  exam_date: string
  subject: { name: string; color: string } | null
}

export type AssignmentData = {
  id: string
  title: string
  due_date: string | null
  status: string
  subject: { name: string; color: string } | null
}

export type ActiveSessionData = {
  id: string
  duration_minutes: number
  started_at: string
}

export type ClassScheduleData = {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  room: string | null
  subject: { name: string; color: string } | null
}

function longestStreakRun(dates: Set<string>): number {
  const arr = [...dates].sort()
  let best = 0
  let run = 0
  let prev = ""
  for (const d of arr) {
    if (prev) {
      const p = new Date(prev + "T00:00:00")
      p.setDate(p.getDate() + 1)
      run = formatDateKey(p) === d ? run + 1 : 1
    } else {
      run = 1
    }
    if (run > best) best = run
    prev = d
  }
  return best
}

export async function getDashboardData(userId: string) {
  const supabase = await createClient()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = formatDateKey(today)
  const weekLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
  // Calendar week: Monday = start of week
  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  weekStart.setHours(0, 0, 0, 0)
  const weekStartIso = weekStart.toISOString()
  const prevWeekStart = new Date(weekStart)
  prevWeekStart.setDate(weekStart.getDate() - 7)
  const prevWeekStartIso = prevWeekStart.toISOString()
  // class_schedule: 0=Monday … 6=Sunday (same conversion as calendar/generate-plan)
  const todayDow = today.getDay() === 0 ? 6 : today.getDay() - 1

  const [
    activeTasksResult,
    projectsResult,
    tasksResult,
    habitsResult,
    habitLogsResult,
    focusResult,
    deadlinesResult,
    focusSessionsResult,
    focusWeekResult,
    assignmentsResult,
    examsResult,
    flashcardDueCountResult,
    activeSessionResult,
    classScheduleResult,
    urgentTasksResult,
    completedTodayResult,
    focusWeekDetailResult,
    focusPrevWeekResult,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .neq("status", "done"),

    supabase
      .from("projects")
      .select("id, name, color, status, deadline, created_at")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(6),

    supabase
      .from("tasks")
      .select("id, title, priority, status, due_date, end_time, tags, project_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),

    supabase
      .from("habits")
      .select("id, name, color, frequency")
      .eq("user_id", userId),

    supabase
      .from("habit_logs")
      .select("habit_id, completed_date, created_at")
      .eq("user_id", userId)
      .gte("completed_date", formatDateKey(new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000)))
      .order("completed_date", { ascending: false })
      .limit(5000),

    supabase
      .from("focus_sessions")
      .select("duration_minutes")
      .eq("user_id", userId)
      .eq("is_completed", true)
      .gte("started_at", todayStr),

    supabase
      .from("tasks")
      .select("id, title, due_date, priority", { count: "exact", head: true })
      .eq("user_id", userId)
      .neq("status", "done")
      .gte("due_date", todayStr)
      .lte("due_date", weekLater),

    supabase
      .from("focus_sessions")
      .select("id, duration_minutes, started_at")
      .eq("user_id", userId)
      .eq("is_completed", true)
      .order("started_at", { ascending: false })
      .limit(5),

    supabase
      .from("focus_sessions")
      .select("duration_minutes")
      .eq("user_id", userId)
      .eq("is_completed", true)
      .gte("started_at", weekStartIso),

    supabase
      .from("assignments")
      .select("id, title, due_date, status, subject:subject_id(name, color)")
      .eq("user_id", userId)
      .neq("status", "done")
      .order("due_date", { ascending: true })
      .limit(20),

    supabase
      .from("exams")
      .select("id, title, exam_date, subject:subject_id(name, color)")
      .eq("user_id", userId)
      .order("exam_date", { ascending: true })
      .limit(20),

    supabase
      .from("flashcards")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .lte("next_review", todayStr),

    supabase
      .from("focus_sessions")
      .select("id, duration_minutes, started_at")
      .eq("user_id", userId)
      .eq("is_completed", false)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),

    supabase
      .from("class_schedule")
      .select("id, day_of_week, start_time, end_time, room, subject:subject_id(name, color)")
      .eq("user_id", userId),

    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .neq("status", "done")
      .in("priority", ["urgent", "high"]),

    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "done")
      .gte("updated_at", today.toISOString()),

    supabase
      .from("focus_sessions")
      .select("id, duration_minutes, started_at")
      .eq("user_id", userId)
      .eq("is_completed", true)
      .gte("started_at", weekStartIso)
      .order("started_at", { ascending: false })
      .limit(500),

    supabase
      .from("focus_sessions")
      .select("duration_minutes")
      .eq("user_id", userId)
      .eq("is_completed", true)
      .gte("started_at", prevWeekStartIso)
      .lt("started_at", weekStartIso),
  ])

  const focusRows = (focusResult.data || []) as { duration_minutes: number }[]
  const focusMinutesToday = focusRows.reduce((sum, r) => sum + r.duration_minutes, 0)

  const focusWeekRows = (focusWeekResult.data || []) as { duration_minutes: number }[]
  const focusMinutesWeek = focusWeekRows.reduce((sum, r) => sum + r.duration_minutes, 0)

  const habitLogs = (habitLogsResult.data || []) as { habit_id: string; completed_date: string; created_at: string }[]
  const uniqueDates = new Set<string>()
  habitLogs.forEach((log) => uniqueDates.add(log.completed_date))

  let habitStreak = 0
  const checkDate = new Date(today)
  for (let i = 0; i < 30; i++) {
    const dateStr = formatDateKey(checkDate)
    if (uniqueDates.has(dateStr)) {
      habitStreak++
    } else if (i > 0) {
      break
    }
    checkDate.setDate(checkDate.getDate() - 1)
  }
  const personalBestStreak = longestStreakRun(uniqueDates)

  const activeSession = (activeSessionResult.data ?? null) as ActiveSessionData | null

  const classScheduleAll = (classScheduleResult.data ?? []) as ClassScheduleData[]
  const classSchedule = classScheduleAll
    .filter((c) => c.day_of_week === todayDow)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))

  const urgentTasks = urgentTasksResult.count ?? 0
  const tasksCompletedToday = completedTodayResult.count ?? 0

  const focusWeekDetail = (focusWeekDetailResult.data ?? []) as Array<{
    id: string; duration_minutes: number; started_at: string
  }>

  const focusPrevRows = (focusPrevWeekResult.data || []) as { duration_minutes: number }[]
  const focusPrevWeekMinutes = focusPrevRows.reduce((sum, r) => sum + r.duration_minutes, 0)

  const projectsRaw = (projectsResult.data || []) as Array<{
    id: string; name: string; color: string; status: string; deadline: string | null; created_at: string
  }>

  const projectProgress: Record<string, number> = {}
  const projectTaskCounts: Record<string, number> = {}
  const projectCompletedCounts: Record<string, number> = {}

  if (projectsRaw.length > 0) {
    const projectIds = projectsRaw.map((p) => p.id)
    const { data: taskCounts } = await supabase
      .from("tasks")
      .select("project_id, status")
      .in("project_id", projectIds)

    const taskData = (taskCounts || []) as Array<{ project_id: string; status: "todo" | "in_progress" | "done" }>

    if (taskData) {
      projectIds.forEach((id) => {
        const projectTasks = taskData.filter((t) => t.project_id === id)
        const done = projectTasks.filter((t) => t.status === "done").length
        projectProgress[id] = projectTasks.length > 0 ? Math.round((done / projectTasks.length) * 100) : 0
        projectTaskCounts[id] = projectTasks.length
        projectCompletedCounts[id] = done
      })
    }
  }

  const allTasks = (tasksResult.data || []) as TaskData[]
  const todayTasks = allTasks.filter((t) => {
    if (!t.due_date) return false
    const d = new Date(t.due_date)
    return d.toDateString() === today.toDateString() && t.status !== "done"
  })
  const upcomingTasks = allTasks.filter((t) => {
    if (!t.due_date) return false
    const d = new Date(t.due_date)
    return d > today && t.status !== "done"
  })
  const completedTasks = allTasks.filter((t) => t.status === "done").slice(0, 5)

  const projects = projectsRaw.map((p) => ({
    ...p,
    progress: projectProgress[p.id] || 0,
    taskCount: projectTaskCounts[p.id] || 0,
    completedCount: projectCompletedCounts[p.id] || 0,
  }))

  const habits = (habitsResult.data || []) as HabitData[]

  const focusSessions = (focusSessionsResult.data || []) as Array<{
    id: string; duration_minutes: number; started_at: string
  }>

  const assignments = (assignmentsResult.data || []) as unknown as AssignmentData[]
  const upcomingAssignmentDeadlines = assignments.filter((a) => {
    if (!a.due_date) return false
    const d = new Date(a.due_date)
    return d >= today && d <= new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
  }).length

  const exams = (examsResult.data || []) as unknown as ExamData[]
  const upcomingExams = exams.filter((e) => {
    const d = new Date(e.exam_date)
    return d >= today
  }).length

  const recentActivity: ActivityItem[] = []

  allTasks.slice(0, 5).forEach((t) => {
    if (t.status === "done") {
      recentActivity.push({
        type: "task_completed",
        label: `Completed "${t.title}"`,
        description: "Task",
        timestamp: t.created_at || todayStr,
      })
    } else {
      recentActivity.push({
        type: "task_created",
        label: `Created "${t.title}"`,
        description: "Task",
        timestamp: t.created_at || todayStr,
      })
    }
  })

  projects.slice(0, 3).forEach((p) => {
    recentActivity.push({
      type: "project_created",
      label: `Worked on "${p.name}"`,
      description: "Project",
      timestamp: p.created_at,
    })
  })

  focusSessions.slice(0, 3).forEach((s) => {
    recentActivity.push({
      type: "focus_completed",
      label: `Completed ${s.duration_minutes}min focus session`,
      description: "Focus",
      timestamp: s.started_at,
    })
  })

  habitLogs.slice(0, 3).forEach((l) => {
    recentActivity.push({
      type: "habit_logged",
      label: "Logged a habit",
      description: "Habit",
      timestamp: l.created_at,
    })
  })

  assignments.filter((a) => a.status === "done").slice(0, 3).forEach((a) => {
    recentActivity.push({
      type: "assignment_completed",
      label: `Completed "${a.title}"`,
      description: a.subject ? `Assignment · ${a.subject.name}` : "Assignment",
      timestamp: todayStr,
    })
  })

  recentActivity.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  return {
    userId,
    activeTasks: activeTasksResult.count ?? 0,
    focusMinutesToday,
    focusMinutesWeek,
    habitStreak,
    upcomingDeadlines: deadlinesResult.count ?? 0,
    todayTasks,
    upcomingTasks,
    completedTasks,
    allTasks,
    projects,
    habits,
    habitLogs,
    recentActivity: recentActivity.slice(0, 10),
    focusSessions,
    activeAssignments: assignments.length,
    upcomingAssignments: upcomingAssignmentDeadlines,
    upcomingExams,
    exams,
    assignments,
    flashcardDueCount: flashcardDueCountResult.count ?? 0,
    activeSession,
    classSchedule,
    urgentTasks,
    tasksCompletedToday,
    focusWeekDetail,
    focusPrevWeekMinutes,
    personalBestStreak,
  }
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>
