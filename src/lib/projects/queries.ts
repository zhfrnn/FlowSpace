import "server-only"

import { createClient } from "@/lib/supabase/server"

export type ProjectRow = {
  id: string
  user_id: string
  name: string
  description: string | null
  color: string
  status: "active" | "completed" | "archived"
  deadline: string | null
  created_at: string
  updated_at: string
}

/**
 * getProjects — Ambil semua project milik user.
 */
export async function getProjects(userId: string) {
  const supabase = await createClient()

  const { data: projects } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50)

  const projectList = (projects || []) as unknown as ProjectRow[]

  // Hitung progress per project
  const projectIds = projectList.map((p) => p.id)
  const { data: taskData } = await supabase
    .from("tasks")
    .select("project_id, status, title, due_date")
    .in("project_id", projectIds.length > 0 ? projectIds : ["none"])

  type TaskLite = { project_id: string; status: string; title: string; due_date: string | null }
  const tasks = (taskData || []) as unknown as TaskLite[]
  const progressMap: Record<string, number> = {}
  const nextTaskMap: Record<string, { title: string; due_date: string | null } | null> = {}

  projectIds.forEach((id) => {
    const projectTasks = tasks.filter((t) => t.project_id === id)
    const done = projectTasks.filter((t) => t.status === "done").length
    progressMap[id] = projectTasks.length > 0
      ? Math.round((done / projectTasks.length) * 100)
      : 0
    const openWithDue = projectTasks
      .filter((t) => t.status !== "done" && t.due_date)
      .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
    nextTaskMap[id] = openWithDue[0]
      ? { title: openWithDue[0].title, due_date: openWithDue[0].due_date }
      : null
  })

  return projectList.map((p) => ({
    ...p,
    progress: progressMap[p.id] || 0,
    taskCount: tasks.filter((t) => t.project_id === p.id).length,
    nextTask: nextTaskMap[p.id] ?? null,
  }))
}

export type ProjectWithProgress = Omit<Awaited<ReturnType<typeof getProjects>>[number], "nextTask"> & {
  nextTask?: { title: string; due_date: string | null } | null
}

/**
 * getProjectById — Ambil satu project + task di dalamnya.
 */
export async function getProjectById(projectId: string) {
  const supabase = await createClient()

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single()

  if (!project) return null

  const p = project as unknown as ProjectRow

  const { data: tasks } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(100)

  const taskList = (tasks || []) as unknown as Array<{
    id: string
    title: string
    description: string | null
    priority: "low" | "medium" | "high" | "urgent"
    status: string
    due_date: string | null
    tags: string[]
    created_at: string
  }>

  const done = taskList.filter((t) => t.status === "done").length
  const progress = taskList.length > 0 ? Math.round((done / taskList.length) * 100) : 0

  return {
    ...p,
    progress,
    taskCount: taskList.length,
    tasks: taskList,
  }
}
