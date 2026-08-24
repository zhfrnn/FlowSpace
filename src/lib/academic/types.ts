import type { DailyReview } from "@/types/database"

export interface AcademicSummary {
  subjects: { id: string; user_id: string; name: string; description: string | null; color: string; created_at: string; updated_at: string }[]
  assignments: { id: string; user_id: string; subject_id: string | null; title: string; description: string | null; weight: number; priority: "low" | "medium" | "high" | "urgent"; status: "todo" | "in_progress" | "done"; due_date: string | null; points: number; created_at: string; updated_at: string; subject: { name: string; color: string } | null }[]
  exams: { id: string; user_id: string; subject_id: string | null; title: string; exam_date: string; score: number | null; target_score: number | null; readiness_level: "low" | "medium" | "high"; notes: string | null; created_at: string; updated_at: string }[]
  goals: { id: string; user_id: string; title: string; description: string | null; target_date: string | null; progress: number; target_minutes: number | null; subject_id: string | null; category: "study" | "utbk"; created_at: string; updated_at: string }[]
  sessions: { id: string; user_id: string; subject_id: string | null; goal_id: string | null; goal: { title: string } | null; duration_minutes: number; started_at: string; notes: string | null; is_completed: boolean; created_at: string; subject: { name: string; color: string } | null }[]
  reviews: DailyReview[]
  todayReview: DailyReview | null
  subjectCount: number
  activeAssignments: number
  upcomingExams: number
  activeGoals: number
  avgGoalProgress: number
  focusMinutesToday: number
}

export interface GoalProgressInput {
  id: string
  progress: number
  target_minutes: number | null
  subject_id: string | null
  created_at: string
}

/**
 * Auto progress for goals:
 * - subject_id set → task-based (% of that subject's done assignments)
 * - target_minutes set → time-based: if the goal has linked sessions, count only
 *   those; otherwise fall back to all completed sessions since goal creation
 * - otherwise → manual stored progress
 */
export function computeGoalProgress(
  goal: GoalProgressInput,
  sessions: { started_at: string; duration_minutes: number; is_completed: boolean; subject_id: string | null; goal_id: string | null }[],
  assignments: { subject_id: string | null; status: string }[],
): number {
  if (goal.subject_id) {
    const sub = assignments.filter((a) => a.subject_id === goal.subject_id)
    if (sub.length === 0) return 0
    return Math.round((sub.filter((a) => a.status === "done").length / sub.length) * 100)
  }
  if (goal.target_minutes && goal.target_minutes > 0) {
    const since = new Date(goal.created_at).getTime()
    const linked = sessions.filter((s) => s.goal_id === goal.id && s.is_completed && s.duration_minutes > 0)
    const minutes = linked.length > 0
      ? linked.reduce((sum, s) => sum + s.duration_minutes, 0)
      : sessions
          .filter((s) => s.is_completed && s.duration_minutes > 0 && new Date(s.started_at).getTime() >= since)
          .reduce((sum, s) => sum + s.duration_minutes, 0)
    return Math.min(100, Math.round((minutes / goal.target_minutes) * 100))
  }
  return goal.progress
}
