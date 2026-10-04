"use client"

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { queryKeys } from "./keys"
import { parseDateOnly, todayDateStr, formatDateKey } from "@/lib/utils"
import { computeGoalProgress } from "@/lib/academic/types"
import type { TaskRow } from "@/lib/tasks/queries"
import type { ProjectRow, ProjectWithProgress } from "@/lib/projects/queries"
import type { ProjectMilestone } from "@/types/database"
import type { NoteRow } from "@/lib/notes/queries"
import type { HabitRow, HabitWithStreak } from "@/lib/habits/queries"
import type { FocusSession } from "@/lib/focus/queries"
import type { Notification as NotificationRow } from "@/types/database"
import type { DashboardData, ActivityItem, TaskData, ActiveSessionData, ClassScheduleData } from "@/lib/dashboard/queries"
import type { AcademicSummary } from "@/lib/academic/types"

interface NotificationsResult {
  notifications: NotificationRow[]
  unreadCount: number
  totalCount: number
  hasMore: boolean
}

const supabase = createClient()

async function getUserId() {
  const { data: { user } } = await supabase.auth.getUser()
  return user?.id || null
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

// ─── TASKS ─────────────────────────────────────────────────────────────────

export function useTasks(initialData: TaskRow[]) {
  return useQuery({
    queryKey: queryKeys.tasks,
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) throw new Error("Not authenticated")
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(100)
      if (error) throw error
      return (data || []) as unknown as TaskRow[]
    },
    initialData,
    placeholderData: keepPreviousData,
  })
}

export function useCreateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { createTask } = await import("@/components/tasks/task-actions")
      const result = await createTask(formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async (formData) => {
      await qc.cancelQueries({ queryKey: queryKeys.tasks })
      const prev = qc.getQueryData<TaskRow[]>(queryKeys.tasks)
      const optimistic: TaskRow = {
        id: crypto.randomUUID(),
        user_id: "",
        title: (formData.get("title") as string) || "",
        description: null,
        priority: (formData.get("priority") as "low" | "medium" | "high" | "urgent") || "medium",
        status: "todo",
        due_date: (formData.get("due_date") as string) || null,
        end_time: (formData.get("end_time") as string) || null,
        color: (formData.get("color") as string) || null,
        tags: [],
        position: 0,
        project_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      qc.setQueryData<TaskRow[]>(queryKeys.tasks, (old) => [optimistic, ...(old || [])])
      return { prev }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tasks })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
      qc.invalidateQueries({ queryKey: queryKeys.activity })
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.tasks, ctx.prev)
    },
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ taskId, formData }: { taskId: string; formData: FormData }) => {
      const { updateTask } = await import("@/components/tasks/task-actions")
      const result = await updateTask(taskId, formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tasks })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (taskId: string) => {
      const { deleteTask } = await import("@/components/tasks/task-actions")
      const result = await deleteTask(taskId)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async (taskId) => {
      await qc.cancelQueries({ queryKey: queryKeys.tasks })
      const prev = qc.getQueryData<TaskRow[]>(queryKeys.tasks)
      qc.setQueryData<TaskRow[]>(queryKeys.tasks, (old) => old?.filter((t) => t.id !== taskId))
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.tasks, ctx.prev)
    },
    onSuccess: () => {
      toast.success("Task deleted")
      qc.invalidateQueries({ queryKey: queryKeys.tasks })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useToggleTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ taskId, currentStatus }: { taskId: string; currentStatus: string }) => {
      const { toggleTaskStatus } = await import("@/components/tasks/task-actions")
      const result = await toggleTaskStatus(taskId, currentStatus)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async ({ taskId, currentStatus }) => {
      await qc.cancelQueries({ queryKey: queryKeys.tasks })
      const prev = qc.getQueryData<TaskRow[]>(queryKeys.tasks)
      qc.setQueryData<TaskRow[]>(queryKeys.tasks, (old) =>
        old?.map((t) =>
          t.id === taskId
            ? { ...t, status: currentStatus === "done" ? ("todo" as const) : ("done" as const) }
            : t
        )
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.tasks, ctx.prev)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tasks })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
      qc.invalidateQueries({ queryKey: queryKeys.activity })
    },
  })
}

// ─── PROJECTS ──────────────────────────────────────────────────────────────

export function useProjects(initialData: ProjectWithProgress[]) {
  return useQuery({
    queryKey: queryKeys.projects,
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) throw new Error("Not authenticated")
      const { data: projects, error: projectsErr } = await supabase
        .from("projects")
        .select("*")
        .eq("user_id", uid)
        .order("updated_at", { ascending: false })
        .limit(50)
      if (projectsErr) throw projectsErr
      if (!projects || projects.length === 0) return []
      const { data: tasks, error: tasksErr } = await supabase
        .from("tasks")
        .select("project_id, status, title, due_date")
        .eq("user_id", uid)
      if (tasksErr) throw tasksErr
      const taskList = (tasks || []) as Array<{ project_id: string; status: string; title: string; due_date: string | null }>
      return (projects as ProjectRow[]).map((p) => {
        const projectTasks = taskList.filter((t) => t.project_id === p.id)
        const done = projectTasks.filter((t) => t.status === "done").length
        const progress = projectTasks.length > 0 ? Math.round((done / projectTasks.length) * 100) : 0
        const openWithDue = projectTasks
          .filter((t) => t.status !== "done" && t.due_date)
          .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
        return {
          ...p,
          taskCount: projectTasks.length,
          progress,
          nextTask: openWithDue[0]
            ? { title: openWithDue[0].title, due_date: openWithDue[0].due_date }
            : null,
        } as ProjectWithProgress
      })
    },
    initialData,
    placeholderData: keepPreviousData,
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { createProject } = await import("@/components/projects/project-actions")
      const result = await createProject(formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
      qc.invalidateQueries({ queryKey: queryKeys.activity })
    },
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ projectId, formData }: { projectId: string; formData: FormData }) => {
      const { updateProject } = await import("@/components/projects/project-actions")
      const result = await updateProject(projectId, formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (projectId: string) => {
      const { deleteProject } = await import("@/components/projects/project-actions")
      const result = await deleteProject(projectId)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async (projectId) => {
      await qc.cancelQueries({ queryKey: queryKeys.projects })
      const prev = qc.getQueryData<ProjectWithProgress[]>(queryKeys.projects)
      qc.setQueryData<ProjectWithProgress[]>(queryKeys.projects, (old) => old?.filter((p) => p.id !== projectId))
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.projects, ctx.prev)
    },
    onSuccess: () => {
      toast.success("Project deleted")
      qc.invalidateQueries({ queryKey: queryKeys.projects })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

type ProjectTask = {
  id: string
  title: string
  description?: string | null
  priority: "low" | "medium" | "high" | "urgent"
  status: string
  due_date: string | null
  tags: string[]
  created_at: string
}

export function useProject(id: string, initialData: ProjectWithProgress & { tasks: ProjectTask[] }) {
  return useQuery({
    queryKey: queryKeys.project(id),
    queryFn: async () => {
      const { data: project } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .single()

      if (!project) throw new Error("Project not found")

      const p = project as unknown as ProjectRow

      const { data: tasks } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", id)
        .order("created_at", { ascending: false })
        .limit(100)

      const taskList = (tasks || []) as unknown as TaskRow[]
      const done = taskList.filter((t) => t.status === "done").length
      const progress = taskList.length > 0 ? Math.round((done / taskList.length) * 100) : 0

      return { ...p, progress, taskCount: taskList.length, tasks: taskList }
    },
    initialData,
  })
}

// ─── PROJECT MILESTONES ─────────────────────────────────────────────────────

export function useProjectMilestones(projectId: string, initialData?: ProjectMilestone[]) {
  return useQuery({
    queryKey: queryKeys.projectMilestones(projectId),
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("project_milestones")
          .select("*")
          .eq("project_id", projectId)
          .order("position", { ascending: true })
          .limit(50)
        if (error) {
          // ponytail: table may not exist yet if migration 00026 not run
          console.warn("[milestones]", error.message)
          return [] as ProjectMilestone[]
        }
        return (data || []) as unknown as ProjectMilestone[]
      } catch (e) {
        console.warn("[milestones]", e)
        return [] as ProjectMilestone[]
      }
    },
    initialData,
  })
}

export function useCreateMilestone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ formData, projectId }: { formData: FormData; projectId: string }) => {
      const { createMilestone } = await import("@/components/projects/milestone-actions")
      const result = await createMilestone(formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.projectMilestones(vars.projectId) })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
    },
  })
}

export function useUpdateMilestone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      milestoneId,
      projectId,
      patch,
    }: {
      milestoneId: string
      projectId: string
      patch: { title?: string; status?: string; due_date?: string | null }
    }) => {
      const { updateMilestone } = await import("@/components/projects/milestone-actions")
      const result = await updateMilestone(milestoneId, patch)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.projectMilestones(vars.projectId) })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
    },
  })
}

export function useDeleteMilestone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ milestoneId, projectId }: { milestoneId: string; projectId: string }) => {
      const { deleteMilestone } = await import("@/components/projects/milestone-actions")
      const result = await deleteMilestone(milestoneId)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.projectMilestones(vars.projectId) })
      qc.invalidateQueries({ queryKey: queryKeys.projects })
    },
  })
}

export function useProjectFocusSessions(projectId: string) {
  return useQuery({
    queryKey: queryKeys.projectFocus(projectId),
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("focus_sessions")
          .select("id, duration_minutes, started_at, is_completed, actual_minutes")
          .eq("project_id", projectId)
          .order("started_at", { ascending: false })
          .limit(50)
        if (error) {
          console.warn("[project-focus]", error.message)
          return [] as Array<{ id: string; duration_minutes: number; started_at: string; is_completed: boolean; actual_minutes: number | null }>
        }
        return (data || []) as Array<{ id: string; duration_minutes: number; started_at: string; is_completed: boolean; actual_minutes: number | null }>
      } catch (e) {
        console.warn("[project-focus]", e)
        return [] as Array<{ id: string; duration_minutes: number; started_at: string; is_completed: boolean; actual_minutes: number | null }>
      }
    },
  })
}

// ─── NOTES ─────────────────────────────────────────────────────────────────

export function useNotes(initialData?: NoteRow[]) {
  return useQuery({
    queryKey: [...queryKeys.notes, "list"],
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) throw new Error("Not authenticated")
      // ponytail: fetch semua note (termasuk archived) — toggle Archived di client yang filter
      const { data, error } = await supabase
        .from("notes")
        .select("*")
        .eq("user_id", uid)
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false })
      if (error) throw error
      return (data || []) as unknown as NoteRow[]
    },
    // initialData dianggap basi sejak awal → selalu refetch saat mount,
    // supaya data segar dari server tidak dikalahkan cache 5 menit
    ...(initialData ? { initialData, initialDataUpdatedAt: 0 } : {}),
    placeholderData: keepPreviousData,
    // selalu refetch saat mount — self-heal kalau cache basi (jangan tunggu 5 menit)
    staleTime: 0,
  })
}

export function useCreateNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { createNote } = await import("@/components/notes/note-actions")
      const result = await createNote(formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
    },
  })
}

export function useUpdateNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ noteId, formData }: { noteId: string; formData: FormData }) => {
      const { updateNote } = await import("@/components/notes/note-actions")
      const result = await updateNote(noteId, formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
    },
  })
}

export function useUpdateNoteContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ noteId, content }: { noteId: string; content: string }) => {
      const { updateNoteContent } = await import("@/components/notes/note-actions")
      const result = await updateNoteContent(noteId, content)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
    },
  })
}

export function useDeleteNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (noteId: string) => {
      const { deleteNote } = await import("@/components/notes/note-actions")
      const result = await deleteNote(noteId)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async (noteId) => {
      const listKey = [...queryKeys.notes, "list"]
      await qc.cancelQueries({ queryKey: listKey })
      const prev = qc.getQueryData<NoteRow[]>(listKey)
      qc.setQueryData<NoteRow[]>(listKey, (old) => old?.filter((n) => n.id !== noteId))
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData([...queryKeys.notes, "list"], ctx.prev)
    },
    onSuccess: () => {
      toast.success("Note deleted")
      qc.invalidateQueries({ queryKey: queryKeys.notes })
    },
  })
}

export function useUpdateNoteTags() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ noteId, raw }: { noteId: string; raw: string }) => {
      const { updateNoteTags } = await import("@/components/notes/note-actions")
      const result = await updateNoteTags(noteId, raw)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
    },
  })
}

export function useToggleNotePin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ noteId, pinned }: { noteId: string; pinned: boolean }) => {
      const { toggleNotePin } = await import("@/components/notes/note-actions")
      const result = await toggleNotePin(noteId, pinned)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
      toast.success(vars.pinned ? "Note pinned" : "Note unpinned")
    },
  })
}

export function useSummarizeNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (noteId: string) => {
      const { summarizeNote } = await import("@/components/notes/note-actions")
      const result = await summarizeNote(noteId)
      if (result?.error) throw new Error(result.error)
      return { noteId, summary: result.summary as string }
    },
    onSuccess: ({ noteId, summary }) => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
      qc.setQueryData<NoteRow[]>([...queryKeys.notes, "list"], (old) =>
        old?.map((n) => (n.id === noteId ? { ...n, ai_summary: summary } : n))
      )
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Summarize failed")
    },
  })
}

export function useGenerateStudyGuide() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { generateStudyGuide } = await import("@/components/notes/note-actions")
      const result = await generateStudyGuide()
      if (result?.error) throw new Error(result.error)
      return result as { success: boolean; id: string }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notes })
      toast.success("Study guide created")
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to generate study guide")
    },
  })
}

export function useAnalyzeHabits() {
  return useMutation({
    mutationFn: async () => {
      const { analyzeHabitPatterns } = await import("@/components/habits/habit-actions")
      const result = await analyzeHabitPatterns()
      if (result?.error) throw new Error(result.error)
      return result.analysis as string
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Analysis failed")
    },
  })
}

export function useGenerateFlashcardsFromText() {
  return useMutation({
    mutationFn: async (input: { subject_id: string; text: string; count: number }) => {
      const { generateFlashcardsFromText } = await import("@/lib/flashcards/actions")
      const result = await generateFlashcardsFromText(input)
      if (result?.error) throw new Error(result.error)
      return result as { count: number; subject_id: string }
    },
  })
}

// ─── ACADEMIC ───────────────────────────────────────────────────────────────

export function useAcademicSummary(initialData: AcademicSummary) {
  return useQuery({
    queryKey: queryKeys.academic,
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) throw new Error("Not authenticated")

      const [
        subjectsRes,
        assignmentsRes,
        examsRes,
        goalsRes,
        sessionsRes,
        reviewRes,
        reviewsRes,
      ] = await Promise.all([
        supabase.from("subjects").select("*").eq("user_id", uid).order("name", { ascending: true }).limit(50),
        supabase.from("assignments").select("*, subject:subject_id(name, color)").eq("user_id", uid).order("created_at", { ascending: false }).limit(100),
        supabase.from("exams").select("*").eq("user_id", uid).order("exam_date", { ascending: true }).limit(100),
        supabase.from("study_goals").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(50),
        supabase.from("study_sessions").select("*, subject:subject_id(name, color), goal:goal_id(title)").eq("user_id", uid).order("started_at", { ascending: false }).limit(100),
        supabase.from("daily_reviews").select("*").eq("user_id", uid).eq("review_date", todayDateStr()).maybeSingle(),
        supabase.from("daily_reviews").select("*").eq("user_id", uid).order("review_date", { ascending: false }).limit(30),
      ])

      if (subjectsRes.error) { console.error("[academic] subjects error:", subjectsRes.error); throw subjectsRes.error }
      if (assignmentsRes.error) { console.error("[academic] assignments error:", assignmentsRes.error); throw assignmentsRes.error }
      if (examsRes.error) { console.error("[academic] exams error:", examsRes.error); throw examsRes.error }
      if (goalsRes.error) { console.error("[academic] goals error:", goalsRes.error); throw goalsRes.error }
      if (sessionsRes.error) { console.error("[academic] sessions error:", sessionsRes.error); throw sessionsRes.error }
      if (reviewsRes.error) { console.error("[academic] reviews error:", reviewsRes.error); throw reviewsRes.error }

      const subjects = (subjectsRes.data || []) as unknown as AcademicSummary["subjects"]
      const assignments = (assignmentsRes.data || []) as unknown as AcademicSummary["assignments"]
      const exams = (examsRes.data || []) as unknown as AcademicSummary["exams"]
      const goals = (goalsRes.data || []) as unknown as AcademicSummary["goals"]
      const sessions = (sessionsRes.data || []) as unknown as AcademicSummary["sessions"]

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const activeAssignments = assignments.filter((a) => a.status !== "done").length
      const upcomingExams = exams.filter((e) => parseDateOnly(e.exam_date) >= today).length
      const goalsWithProgress = goals.map((g) => ({ ...g, progress: computeGoalProgress(g, sessions, assignments) }))
      const avgProgress = goalsWithProgress.length > 0
        ? Math.round(goalsWithProgress.reduce((sum, g) => sum + g.progress, 0) / goalsWithProgress.length)
        : 0
      const focusMinutesToday = sessions
        .filter((s) => s.is_completed && new Date(s.started_at) >= today)
        .reduce((sum, s) => sum + s.duration_minutes, 0)

      return {
        subjects,
        assignments,
        exams,
        goals: goalsWithProgress,
        sessions,
        reviews: (reviewsRes.data || []) as AcademicSummary["reviews"],
        todayReview: (reviewRes.data as AcademicSummary["todayReview"]) || null,
        subjectCount: subjects.length,
        activeAssignments,
        upcomingExams,
        activeGoals: goals.length,
        avgGoalProgress: avgProgress,
        focusMinutesToday,
      } satisfies AcademicSummary
    },
    initialData,
    placeholderData: keepPreviousData,
  })
}

export interface ActiveStudySession {
  id: string
  started_at: string
  subject_id: string | null
  goal_id: string | null
  notes: string | null
}

export function useActiveStudySession() {
  return useQuery({
    queryKey: [...queryKeys.academic, "active-session"],
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) return null
      const { data } = await supabase
        .from("study_sessions")
        .select("id, started_at, subject_id, goal_id, notes")
        .eq("user_id", uid)
        .eq("is_completed", false)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      return (data || null) as unknown as ActiveStudySession | null
    },
  })
}

// ─── HABITS ────────────────────────────────────────────────────────────────

export function useHabits(initialData: HabitWithStreak[]) {
  return useQuery({
    queryKey: queryKeys.habits,
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) throw new Error("Not authenticated")
      const { data: habits, error: habitsErr } = await supabase
        .from("habits")
        .select("*")
        .eq("user_id", uid)
        .limit(50)
      if (habitsErr) throw habitsErr
      if (!habits || habits.length === 0) return []

      const today = new Date()
      const thirtyDaysAgo = new Date(today)
      thirtyDaysAgo.setDate(today.getDate() - 30)

      const { data: logs, error: logsErr } = await supabase
        .from("habit_logs")
        .select("habit_id, completed_date")
        .eq("user_id", uid)
        .gte("completed_date", formatDateKey(thirtyDaysAgo))
      if (logsErr) throw logsErr

      const logList = (logs || []) as Array<{ habit_id: string; completed_date: string }>

      const logMap = new Map<string, Set<string>>()
      logList.forEach((l) => {
        if (!logMap.has(l.habit_id)) logMap.set(l.habit_id, new Set())
        logMap.get(l.habit_id)!.add(l.completed_date)
      })

      const dayOfWeek = today.getDay()
      const monday = new Date(today)
      monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7))
      const todayStr = formatDateKey(today)

      return (habits as HabitRow[]).map((h) => {
        const habitDates = logMap.get(h.id) || new Set()

        // Streak: count consecutive days backwards from today
        let streak = 0
        const checkDate = new Date(today)
        for (let i = 0; i < 365; i++) {
          const dateStr = formatDateKey(checkDate)
          if (habitDates.has(dateStr)) {
            streak++
          } else if (i > 0) break
          checkDate.setDate(checkDate.getDate() - 1)
        }

        // Weekly view: Mon-Sun
        const weeklyLogs: boolean[] = []
        for (let i = 0; i < 7; i++) {
          const d = new Date(monday)
          d.setDate(monday.getDate() + i)
          weeklyLogs.push(habitDates.has(formatDateKey(d)))
        }

        // Last 30 days
        const last30Days: boolean[] = []
        for (let i = 29; i >= 0; i--) {
          const d = new Date(today)
          d.setDate(d.getDate() - i)
          last30Days.push(habitDates.has(formatDateKey(d)))
        }

        return { ...h, weeklyLogs, streak, completedToday: habitDates.has(todayStr), last30Days } as HabitWithStreak
      })
    },
    initialData,
    placeholderData: keepPreviousData,
  })
}

export function useCreateHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { createHabit } = await import("@/components/habits/habit-actions")
      const result = await createHabit(formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.habits })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useUpdateHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ habitId, formData }: { habitId: string; formData: FormData }) => {
      const { updateHabit } = await import("@/components/habits/habit-actions")
      const result = await updateHabit(habitId, formData)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onSuccess: () => {
      toast.success("Habit updated")
      qc.invalidateQueries({ queryKey: queryKeys.habits })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useDeleteHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (habitId: string) => {
      const { deleteHabit } = await import("@/components/habits/habit-actions")
      const result = await deleteHabit(habitId)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async (habitId) => {
      await qc.cancelQueries({ queryKey: queryKeys.habits })
      const prev = qc.getQueryData<HabitWithStreak[]>(queryKeys.habits)
      qc.setQueryData<HabitWithStreak[]>(queryKeys.habits, (old) => old?.filter((h) => h.id !== habitId))
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.habits, ctx.prev)
    },
    onSuccess: () => {
      toast.success("Habit deleted")
      qc.invalidateQueries({ queryKey: queryKeys.habits })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useToggleHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ habitId, date, currentlyLogged }: { habitId: string; date: string; currentlyLogged: boolean }) => {
      const { toggleHabitLog } = await import("@/components/habits/habit-actions")
      const result = await toggleHabitLog(habitId, date, currentlyLogged)
      if (result?.error) throw new Error(result.error)
      return result
    },
    onMutate: async ({ habitId, date }) => {
      await qc.cancelQueries({ queryKey: queryKeys.habits })
      const prev = qc.getQueryData<HabitWithStreak[]>(queryKeys.habits)
      if (prev) {
        qc.setQueryData<HabitWithStreak[]>(queryKeys.habits, (old) =>
          old?.map((h) => {
            if (h.id !== habitId) return h
            const weekDates = Array.from({ length: 7 }, (_, i) => {
              const d = new Date()
              const dayOfWeek = d.getDay()
              const monday = new Date(d)
              monday.setDate(d.getDate() - ((dayOfWeek + 6) % 7))
              const day = new Date(monday)
              day.setDate(monday.getDate() + i)
              return formatDateKey(day)
            })
            const idx = weekDates.indexOf(date)
            const newLogs = [...h.weeklyLogs]
            if (idx >= 0) newLogs[idx] = !newLogs[idx]
            return { ...h, weeklyLogs: newLogs, completedToday: !h.completedToday }
          })
        )
      }
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.habits, ctx.prev)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.habits })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

// ─── FOCUS ─────────────────────────────────────────────────────────────────

export function useFocusHistory(initialData: FocusSession[]) {
  return useQuery({
    queryKey: queryKeys.focus,
    queryFn: async () => {
      const uid = await getUserId()
      if (!uid) throw new Error("Not authenticated")
      const { data, error } = await supabase
        .from("focus_sessions")
        .select("*")
        .eq("user_id", uid)
        .order("started_at", { ascending: false })
        .limit(50)
      if (error) throw error
      return (data || []) as unknown as FocusSession[]
    },
    initialData,
    placeholderData: keepPreviousData,
  })
}

export function useStartFocus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      durationMinutes,
      mode = "classic",
      projectId,
    }: {
      durationMinutes: number
      mode?: "classic" | "pomodoro"
      projectId?: string | null
    }) => {
      const { startFocusSession } = await import("@/components/focus/focus-actions")
      return startFocusSession(durationMinutes, mode, projectId)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.focus })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useEndFocus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ sessionId, actualMinutes }: { sessionId: string; actualMinutes: number }) => {
      const { endFocusSession } = await import("@/components/focus/focus-actions")
      return endFocusSession(sessionId, actualMinutes)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.focus })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard })
      qc.invalidateQueries({ queryKey: queryKeys.activity })
    },
  })
}

// ─── DASHBOARD ─────────────────────────────────────────────────────────────

export async function fetchDashboardData(): Promise<DashboardData> {
  const uid = await getUserId()
  if (!uid) throw new Error("Not authenticated")
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = formatDateKey(today)
  const weekLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
  // Calendar week: Monday = start of week (mirrors server getDashboardData)
  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  weekStart.setHours(0, 0, 0, 0)
  const weekStartIso = weekStart.toISOString()
  const prevWeekStart = new Date(weekStart)
  prevWeekStart.setDate(weekStart.getDate() - 7)
  const prevWeekStartIso = prevWeekStart.toISOString()
  const todayDow = today.getDay() === 0 ? 6 : today.getDay() - 1

  const [
    { count: activeTasks },
    { data: projectsRaw },
    { data: tasksRaw },
    { data: habitsRaw },
    { data: habitLogsRaw },
    { data: focusRaw },
    { count: deadlinesCount },
    { data: focusSessionsRaw },
    { data: focusWeekRaw },
    { data: assignmentsRaw },
    { data: examsRaw },
    { count: flashcardDueCount },
    { data: activeSessionRaw },
    { data: classScheduleRaw },
    { count: urgentTasks },
    { count: completedTodayCount },
    { data: focusWeekDetailRaw },
    { data: focusPrevWeekRaw },
  ] = await Promise.all([
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", uid).neq("status", "done"),
    supabase.from("projects").select("id, name, color, status, deadline, created_at").eq("user_id", uid).eq("status", "active").order("updated_at", { ascending: false }).limit(6),
    supabase.from("tasks").select("id, title, priority, status, due_date, end_time, color, tags, project_id, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(20),
    supabase.from("habits").select("id, name, color, frequency").eq("user_id", uid),
    supabase.from("habit_logs").select("habit_id, completed_date, created_at").eq("user_id", uid).gte("completed_date", formatDateKey(new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000))).order("completed_date", { ascending: false }).limit(5000),
    supabase.from("focus_sessions").select("duration_minutes").eq("user_id", uid).eq("is_completed", true).gte("started_at", todayStr),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", uid).neq("status", "done").gte("due_date", todayStr).lte("due_date", weekLater),
    supabase.from("focus_sessions").select("id, duration_minutes, started_at").eq("user_id", uid).eq("is_completed", true).order("started_at", { ascending: false }).limit(5),
    supabase.from("focus_sessions").select("duration_minutes").eq("user_id", uid).eq("is_completed", true).gte("started_at", weekStartIso),
    supabase.from("assignments").select("id, title, due_date, status, subject:subject_id(name, color)").eq("user_id", uid).neq("status", "done").order("due_date", { ascending: true }).limit(20),
    supabase.from("exams").select("id, title, exam_date, subject:subject_id(name, color)").eq("user_id", uid).order("exam_date", { ascending: true }).limit(20),
    supabase.from("flashcards").select("id", { count: "exact", head: true }).eq("user_id", uid).lte("next_review", todayStr),
    supabase.from("focus_sessions").select("id, duration_minutes, started_at").eq("user_id", uid).eq("is_completed", false).order("started_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("class_schedule").select("id, day_of_week, start_time, end_time, room, subject:subject_id(name, color)").eq("user_id", uid),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", uid).neq("status", "done").in("priority", ["urgent", "high"]),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("status", "done").gte("updated_at", today.toISOString()),
    supabase.from("focus_sessions").select("id, duration_minutes, started_at").eq("user_id", uid).eq("is_completed", true).gte("started_at", weekStartIso).order("started_at", { ascending: false }).limit(500),
    supabase.from("focus_sessions").select("duration_minutes").eq("user_id", uid).eq("is_completed", true).gte("started_at", prevWeekStartIso).lt("started_at", weekStartIso),
  ] as const)

  const focusSessionsToday = (focusRaw || []) as Array<{ duration_minutes: number }>
  const focusMinutes = focusSessionsToday.reduce((sum, s) => sum + s.duration_minutes, 0)

  const focusWeekSessions = (focusWeekRaw || []) as Array<{ duration_minutes: number }>
  const focusMinutesWeek = focusWeekSessions.reduce((sum, s) => sum + s.duration_minutes, 0)

  const habitLogs = (habitLogsRaw || []) as Array<{ habit_id: string; completed_date: string; created_at: string }>
  const uniqueDates = new Set(habitLogs.map((l) => l.completed_date))
  let habitStreak = 0
  const checkDate = new Date(today)
  for (let i = 0; i < 30; i++) {
    const dateStr = formatDateKey(checkDate)
    if (uniqueDates.has(dateStr)) habitStreak++
    else if (i > 0) break
    checkDate.setDate(checkDate.getDate() - 1)
  }
  const personalBestStreak = longestStreakRun(uniqueDates)

  const activeSession = (activeSessionRaw ?? null) as ActiveSessionData | null
  const classScheduleAll = (classScheduleRaw ?? []) as ClassScheduleData[]
  const classSchedule = classScheduleAll
    .filter((c) => c.day_of_week === todayDow)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))

  const focusWeekDetail = (focusWeekDetailRaw ?? []) as Array<{ id: string; duration_minutes: number; started_at: string }>
  const focusPrevRows = (focusPrevWeekRaw || []) as Array<{ duration_minutes: number }>
  const focusPrevWeekMinutes = focusPrevRows.reduce((sum, r) => sum + r.duration_minutes, 0)

  const tasks = (tasksRaw || []) as Array<{ id: string; title: string; priority: string; status: string; due_date: string | null; end_time: string | null; color: string | null; tags: string[]; project_id: string | null; created_at: string }>

  const projects = ((projectsRaw || []) as Array<{ id: string; name: string; color: string; status: string; deadline: string | null; created_at: string }>).map((p) => {
    const projectTasks = tasks.filter((t) => t.project_id === p.id)
    const done = projectTasks.filter((t) => t.status === "done").length
    const progress = projectTasks.length > 0 ? Math.round((done / projectTasks.length) * 100) : 0
    return { ...p, progress }
  })

  const todayTasks = tasks.filter((t) => t.due_date && new Date(t.due_date).toDateString() === today.toDateString() && t.status !== "done")
  const upcomingTasks = tasks.filter((t) => t.due_date && new Date(t.due_date) > today && t.status !== "done")
  const completedTasks = tasks.filter((t) => t.status === "done").slice(0, 5)

  const habits = (habitsRaw || []) as Array<{ id: string; name: string; color: string; frequency: string }>
  const focusSessions = (focusSessionsRaw || []) as Array<{ id: string; duration_minutes: number; started_at: string }>

  const assignments = (assignmentsRaw || []) as Array<{ id: string; title: string; due_date: string | null; status: string; subject: { name: string; color: string } | null }>
  const upcomingAssignmentDeadlines = assignments.filter((a) => {
    if (!a.due_date) return false
    const d = new Date(a.due_date)
    return d >= today && d <= new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
  }).length

  const exams = (examsRaw || []) as Array<{ id: string; title: string; exam_date: string; subject: { name: string; color: string } | null }>
  const upcomingExams = exams.filter((e) => {
    const d = new Date(e.exam_date)
    return d >= today
  }).length

  const recentActivity: Array<{ type: string; label: string; description: string; timestamp: string }> = []

  tasks.slice(0, 5).forEach((t) => {
    recentActivity.push({
      type: t.status === "done" ? "task_completed" : "task_created",
      label: t.status === "done" ? `Completed "${t.title}"` : `Created "${t.title}"`,
      description: "Task",
      timestamp: t.created_at,
    })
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

  recentActivity.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  return {
    userId: uid,
    activeTasks: activeTasks ?? 0,
    focusMinutesToday: focusMinutes ?? 0,
    focusMinutesWeek: focusMinutesWeek ?? 0,
    habitStreak,
    upcomingDeadlines: deadlinesCount ?? 0,
    todayTasks,
    upcomingTasks,
    completedTasks,
    allTasks: tasks,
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
    flashcardDueCount: flashcardDueCount ?? 0,
    activeSession,
    classSchedule,
    urgentTasks: urgentTasks ?? 0,
    tasksCompletedToday: completedTodayCount ?? 0,
    focusWeekDetail,
    focusPrevWeekMinutes,
    personalBestStreak,
  } as DashboardData
}

export function useDashboard(initialData: DashboardData) {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: fetchDashboardData,
    initialData,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  })
}

// ─── ACTIVITY ──────────────────────────────────────────────────────────────

export function useActivity(initialData: DashboardData["recentActivity"]) {
  return useQuery({
    queryKey: queryKeys.activity,
    queryFn: async () => {
      const data = await fetchDashboardData()
      return data.recentActivity
    },
    initialData,
    refetchOnWindowFocus: false,
  })
}

// ─── NOTIFICATIONS ─────────────────────────────────────────────────────────

export function useNotifications(userId: string, initialNotifications: NotificationRow[], initialUnreadCount: number) {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: async () => {
      const { data: notifications } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(0, 19)
      const list = (notifications || []) as unknown as NotificationRow[]
      const { count: total } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
      const { count: unread } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false)
      return {
        notifications: list,
        unreadCount: unread || 0,
        totalCount: total || 0,
        hasMore: list.length >= 20,
      } as NotificationsResult
    },
    initialData: {
      notifications: initialNotifications,
      unreadCount: initialUnreadCount,
      totalCount: initialNotifications.length,
      hasMore: false,
    } as NotificationsResult,
  })

  // Real-time subscription for new notifications
  // ponytail: unique instanceId so duplicate mounts don't conflict on the same channel name
  const instanceId = useRef(`notifications:${userId}:${crypto.randomUUID().slice(0, 8)}`).current
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(instanceId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const newNotif = payload.new as NotificationRow
          if (!newNotif) return

          qc.setQueryData<NotificationsResult>(queryKeys.notifications, (old) => {
            if (!old) return old
            const exists = old.notifications.some((n) => n.id === newNotif.id)
            if (exists) return old
            return {
              ...old,
              notifications: [newNotif, ...old.notifications].slice(0, 20),
              unreadCount: old.unreadCount + (newNotif.is_read ? 0 : 1),
              totalCount: old.totalCount + 1,
            }
          })
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as NotificationRow
          if (!updated) return

          qc.setQueryData<NotificationsResult>(queryKeys.notifications, (old) => {
            if (!old) return old
            return {
              ...old,
              notifications: old.notifications.map((n) =>
                n.id === updated.id ? { ...n, ...updated } : n
              ),
              unreadCount: old.notifications.reduce((count, n) => {
                const actual = n.id === updated.id ? updated : n
                return count + (actual.is_read ? 0 : 1)
              }, 0),
            }
          })
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const deletedId = (payload.old as NotificationRow)?.id
          if (!deletedId) return

          qc.setQueryData<NotificationsResult>(queryKeys.notifications, (old) => {
            if (!old) return old
            const deleted = old.notifications.find((n) => n.id === deletedId)
            return {
              ...old,
              notifications: old.notifications.filter((n) => n.id !== deletedId),
              unreadCount: old.unreadCount - (deleted && !deleted.is_read ? 1 : 0),
              totalCount: Math.max(0, old.totalCount - 1),
            }
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, qc])

  return query
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { markAsRead } = await import("@/lib/notifications/actions")
      return markAsRead(notificationId)
    },
    onMutate: async (notificationId) => {
      await qc.cancelQueries({ queryKey: queryKeys.notifications })
      const prev = qc.getQueryData<NotificationsResult>(queryKeys.notifications)
      if (prev) {
        qc.setQueryData<NotificationsResult>(queryKeys.notifications, {
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.id === notificationId ? { ...n, is_read: true } : n
          ),
          unreadCount: Math.max(0, prev.unreadCount - (prev.notifications.find((n) => n.id === notificationId)?.is_read ? 0 : 1)),
        })
      }
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.notifications, ctx.prev)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      const { markAllAsRead } = await import("@/lib/notifications/actions")
      return markAllAsRead(userId)
    },
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: queryKeys.notifications })
      const prev = qc.getQueryData<NotificationsResult>(queryKeys.notifications)
      if (prev) {
        qc.setQueryData<NotificationsResult>(queryKeys.notifications, {
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
          unreadCount: 0,
        })
      }
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.notifications, ctx.prev)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications })
    },
  })
}

export function useDeleteNotification() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { deleteNotification } = await import("@/lib/notifications/actions")
      return deleteNotification(notificationId)
    },
    onMutate: async (notificationId) => {
      await qc.cancelQueries({ queryKey: queryKeys.notifications })
      const prev = qc.getQueryData<NotificationsResult>(queryKeys.notifications)
      if (prev) {
        const deleted = prev.notifications.find((n) => n.id === notificationId)
        qc.setQueryData<NotificationsResult>(queryKeys.notifications, {
          ...prev,
          notifications: prev.notifications.filter((n) => n.id !== notificationId),
          unreadCount: prev.unreadCount - (deleted && !deleted.is_read ? 1 : 0),
          totalCount: Math.max(0, prev.totalCount - 1),
        })
      }
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.notifications, ctx.prev)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications })
    },
  })
}
