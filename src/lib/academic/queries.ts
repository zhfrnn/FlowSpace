import "server-only"

import { createClient } from "@/lib/supabase/server"
import { parseDateOnly, todayDateStr } from "@/lib/utils"
import { computeGoalProgress } from "@/lib/academic/types"
import type { AcademicSummary } from "@/lib/academic/types"
import type { Subject, Assignment, Exam, StudyGoal, StudySession, DailyReview } from "@/types/database"

export type SubjectRow = Subject
export type AssignmentRow = Assignment
export type ExamRow = Exam
export type StudyGoalRow = StudyGoal
export type StudySessionRow = StudySession

export type AssignmentWithSubject = AssignmentRow & { subject: Pick<SubjectRow, "name" | "color"> | null }
export type ExamWithSubject = ExamRow & { subject: Pick<SubjectRow, "name" | "color"> | null }
export type StudySessionWithSubject = StudySessionRow & { subject: Pick<SubjectRow, "name" | "color"> | null; goal: { title: string } | null }

export async function getSubjects(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("subjects")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true })
    .limit(50)
  return (data || []) as unknown as SubjectRow[]
}

export async function getAssignments(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("assignments")
    .select("*, subject:subject_id(name, color)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100)
  return (data || []) as unknown as AssignmentWithSubject[]
}

export async function getExams(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("exams")
    .select("*, subject:subject_id(name, color)")
    .eq("user_id", userId)
    .order("exam_date", { ascending: true })
    .limit(100)
  return (data || []) as unknown as ExamWithSubject[]
}

export async function getStudyGoals(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("study_goals")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50)
  return (data || []) as unknown as StudyGoalRow[]
}

export async function getStudySessions(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("study_sessions")
    .select("*, subject:subject_id(name, color), goal:goal_id(title)")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(100)
  return (data || []) as unknown as StudySessionWithSubject[]
}

export async function getAcademicSummary(userId: string): Promise<AcademicSummary> {
  const supabase = await createClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [subjects, assignments, exams, goals, sessions, reviewRes, reviewsRes] = await Promise.all([
    getSubjects(userId),
    getAssignments(userId),
    supabase.from("exams").select("*").eq("user_id", userId).order("exam_date", { ascending: true }).limit(100).then((r) => (r.data || []) as unknown as ExamRow[]),
    getStudyGoals(userId),
    getStudySessions(userId),
    supabase.from("daily_reviews").select("*").eq("user_id", userId).eq("review_date", todayDateStr()).maybeSingle(),
    supabase.from("daily_reviews").select("*").eq("user_id", userId).order("review_date", { ascending: false }).limit(30),
  ])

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
    reviews: (reviewsRes.data || []) as unknown as DailyReview[],
    todayReview: (reviewRes.data as AcademicSummary["todayReview"]) || null,
    subjectCount: subjects.length,
    activeAssignments,
    upcomingExams,
    activeGoals: goals.length,
    avgGoalProgress: avgProgress,
    focusMinutesToday,
  }
}
