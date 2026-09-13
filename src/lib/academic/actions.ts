"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { todayDateStr } from "@/lib/utils"
import {
  subjectSchema,
  assignmentSchema,
  examSchema,
  studyGoalSchema,
  studySessionSchema,
  dailyReviewSchema,
} from "@/lib/academic/schema"

function getFormValue(formData: FormData, key: string): string | null {
  const val = formData.get(key)
  return typeof val === "string" ? val.trim() || null : null
}

export async function createSubject(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const parsed = subjectSchema.safeParse({
    name: getFormValue(formData, "name"),
    description: getFormValue(formData, "description"),
    color: getFormValue(formData, "color") || "#8B5CF6",
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase.from("subjects").insert({
    user_id: user.id,
    ...parsed.data,
  } as never)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function updateSubject(subjectId: string, formData: FormData) {
  const supabase = await createActionClient()

  const parsed = subjectSchema.safeParse({
    name: getFormValue(formData, "name"),
    description: getFormValue(formData, "description"),
    color: getFormValue(formData, "color") || "#8B5CF6",
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from("subjects")
    .update(parsed.data as never)
    .eq("id", subjectId)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function deleteSubject(subjectId: string) {
  const supabase = await createActionClient()
  const { error } = await supabase
    .from("subjects")
    .delete()
    .eq("id", subjectId)
  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function createAssignment(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const parsed = assignmentSchema.safeParse({
    title: getFormValue(formData, "title"),
    description: getFormValue(formData, "description"),
    subject_id: getFormValue(formData, "subject_id"),
    weight: getFormValue(formData, "weight") || "1",
    priority: getFormValue(formData, "priority") || "medium",
    due_date: getFormValue(formData, "due_date"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase.from("assignments").insert({
    user_id: user.id,
    ...parsed.data,
  } as never)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function updateAssignment(assignmentId: string, formData: FormData) {
  const supabase = await createActionClient()

  const parsed = assignmentSchema.safeParse({
    title: getFormValue(formData, "title"),
    description: getFormValue(formData, "description"),
    subject_id: getFormValue(formData, "subject_id"),
    weight: getFormValue(formData, "weight") || "1",
    priority: getFormValue(formData, "priority") || "medium",
    status: getFormValue(formData, "status") || "todo",
    due_date: getFormValue(formData, "due_date"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from("assignments")
    .update(parsed.data as never)
    .eq("id", assignmentId)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function deleteAssignment(assignmentId: string) {
  const supabase = await createActionClient()
  const { error } = await supabase
    .from("assignments")
    .delete()
    .eq("id", assignmentId)
  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function createExam(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const parsed = examSchema.safeParse({
    title: getFormValue(formData, "title"),
    subject_id: getFormValue(formData, "subject_id"),
    exam_date: getFormValue(formData, "exam_date"),
    start_time: getFormValue(formData, "start_time") || null,
    end_time: getFormValue(formData, "end_time") || null,
    target_score: getFormValue(formData, "target_score") || "0",
    readiness_level: getFormValue(formData, "readiness_level") || "low",
    notes: getFormValue(formData, "notes"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase.from("exams").insert({
    user_id: user.id,
    ...parsed.data,
  } as never)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function updateExam(examId: string, formData: FormData) {
  const supabase = await createActionClient()

  const parsed = examSchema.safeParse({
    title: getFormValue(formData, "title"),
    subject_id: getFormValue(formData, "subject_id"),
    exam_date: getFormValue(formData, "exam_date"),
    start_time: getFormValue(formData, "start_time") || null,
    end_time: getFormValue(formData, "end_time") || null,
    score: getFormValue(formData, "score") || "0",
    target_score: getFormValue(formData, "target_score") || "0",
    readiness_level: getFormValue(formData, "readiness_level") || "low",
    notes: getFormValue(formData, "notes"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from("exams")
    .update(parsed.data as never)
    .eq("id", examId)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function deleteExam(examId: string) {
  const supabase = await createActionClient()
  const { error } = await supabase
    .from("exams")
    .delete()
    .eq("id", examId)
  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function completeExam(examId: string, score: number) {
  const supabase = await createActionClient()
  const { error } = await supabase
    .from("exams")
    .update({ score, updated_at: new Date().toISOString() } as never)
    .eq("id", examId)
  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function createStudyGoal(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const parsed = studyGoalSchema.safeParse({
    title: getFormValue(formData, "title"),
    description: getFormValue(formData, "description"),
    target_date: getFormValue(formData, "target_date"),
    target_minutes: getFormValue(formData, "target_minutes") || null,
    subject_id: getFormValue(formData, "subject_id"),
    category: getFormValue(formData, "category") || "study",
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase.from("study_goals").insert({
    user_id: user.id,
    ...parsed.data,
  } as never)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function updateStudyGoal(goalId: string, formData: FormData) {
  const supabase = await createActionClient()

  const parsed = studyGoalSchema.safeParse({
    title: getFormValue(formData, "title"),
    description: getFormValue(formData, "description"),
    target_date: getFormValue(formData, "target_date"),
    progress: parseInt(getFormValue(formData, "progress") || "0", 10),
    target_minutes: getFormValue(formData, "target_minutes") || null,
    subject_id: getFormValue(formData, "subject_id"),
    category: getFormValue(formData, "category") || "study",
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from("study_goals")
    .update(parsed.data as never)
    .eq("id", goalId)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function deleteStudyGoal(goalId: string) {
  const supabase = await createActionClient()
  const { error } = await supabase
    .from("study_goals")
    .delete()
    .eq("id", goalId)
  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function startStudySession(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const parsed = studySessionSchema.safeParse({
    subject_id: getFormValue(formData, "subject_id"),
    goal_id: getFormValue(formData, "goal_id"),
    notes: getFormValue(formData, "notes"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { data, error } = (await supabase
    .from("study_sessions")
    .insert({
      user_id: user.id,
      ...parsed.data,
    } as never)
    .select("id")
    .single()) as unknown as { data: { id: string } | null; error: { message: string } | null }

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

// ─── DAILY PLANS ──────────────────────────────────────────────────────────

export interface DailyPlanItem {
  id: string
  title: string
  type: "task" | "exam" | "assignment" | "goal"
  estimatedMinutes?: number
}

export interface ManualScheduleBlock {
  block: "Morning" | "Afternoon" | "Evening"
  items: DailyPlanItem[]
}

export interface DailyPlanData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedIds: string[]
  aiSchedule: any[] | null
  manualSchedule: ManualScheduleBlock[] | null
  completedIds: string[]
}

export async function saveDailyPlan(planDate: string, planData: DailyPlanData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const row: Record<string, unknown> = {
    user_id: user.id,
    plan_date: planDate,
    plan_data: planData,
    updated_at: new Date().toISOString(),
  }

  const { error } = await supabase
    .from("daily_plans")
    // @ts-expect-error Supabase type inference limited for upsert
    .upsert(row, { onConflict: "user_id,plan_date" })

  if (error) return { error: error.message }
  return { success: true }
}

export async function getDailyPlan(planDate: string) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from("daily_plans")
    .select("plan_data")
    .eq("user_id", user.id)
    .eq("plan_date", planDate)
    .maybeSingle()

  const row = data as { plan_data?: DailyPlanData } | null
  return row?.plan_data || null
}

export async function endStudySession(sessionId: string, formData: FormData) {
  const supabase = await createActionClient()

  const { error } = await supabase
    .from("study_sessions")
    .update({
      duration_minutes: parseInt(getFormValue(formData, "duration_minutes") || "0", 10),
      notes: getFormValue(formData, "notes"),
      is_completed: true,
    } as never)
    .eq("id", sessionId)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function deleteStudySession(sessionId: string) {
  const supabase = await createActionClient()
  const { error } = await supabase
    .from("study_sessions")
    .delete()
    .eq("id", sessionId)
  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function cleanupStaleSessions() {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { error } = await supabase
    .from("study_sessions")
    .delete()
    .eq("user_id", user.id)
    .eq("is_completed", false)
    .lt("started_at", cutoff)

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}

export async function saveDailyReview(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const parsed = dailyReviewSchema.safeParse({
    review_date: getFormValue(formData, "review_date") || todayDateStr(),
    mood_score: getFormValue(formData, "mood_score") || null,
    note: getFormValue(formData, "note"),
    tasks_completed: getFormValue(formData, "tasks_completed") || "0",
    focus_minutes: getFormValue(formData, "focus_minutes") || "0",
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from("daily_reviews")
    .upsert(
      { user_id: user.id, ...parsed.data } as never,
      { onConflict: "user_id,review_date" }
    )

  if (error) return { error: error.message }
  revalidatePath("/academic")
  return { success: true }
}
