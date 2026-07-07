import "server-only"

import { createClient } from "@/lib/supabase/server"
import type { Subject, Assignment, Exam, StudyGoal, StudySession } from "@/types/database"

export type SubjectRow = Subject
export type AssignmentRow = Assignment
export type ExamRow = Exam
export type StudyGoalRow = StudyGoal
export type StudySessionRow = StudySession

export type AssignmentWithSubject = AssignmentRow & { subject: Pick<SubjectRow, "name" | "color"> | null }
export type ExamWithSubject = ExamRow & { subject: Pick<SubjectRow, "name" | "color"> | null }
export type StudySessionWithSubject = StudySessionRow & { subject: Pick<SubjectRow, "name" | "color"> | null }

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
    .select("*, subject:subject_id(name, color)")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(100)
  return (data || []) as unknown as StudySessionWithSubject[]
}

export async function getAcademicSummary(userId: string) {
  const supabase = await createClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = today.toISOString()

  const weekLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()

  const [subjects, assignments, exams, goals, sessions] = await Promise.all([
    getSubjects(userId),
    getAssignments(userId),
    supabase.from("exams").select("*").eq("user_id", userId).order("exam_date", { ascending: true }).limit(100).then((r) => (r.data || []) as unknown as ExamRow[]),
    getStudyGoals(userId),
    getStudySessions(userId),
  ])

  const activeAssignments = assignments.filter((a) => a.status !== "done").length
  const upcomingExams = exams.filter((e) => new Date(e.exam_date) >= today).length
  const avgProgress = goals.length > 0
    ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
    : 0

  return {
    subjects,
    assignments,
    exams,
    goals,
    sessions,
    subjectCount: subjects.length,
    activeAssignments,
    upcomingExams,
    activeGoals: goals.length,
    avgGoalProgress: avgProgress,
    focusMinutesToday: 0,
  }
}

export type AcademicSummary = Awaited<ReturnType<typeof getAcademicSummary>>
