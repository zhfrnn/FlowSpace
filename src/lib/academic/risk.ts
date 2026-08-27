// ponytail: calibration so 1 overdue urgent task or an exam within 3 days lands
// in "medium" alone; "high" needs combined pressure. Empty workspace = 0 (no risk).
// Tune DIV_TASKS/DIV_EXAMS/MINUTES_TARGET later.

export interface RiskAssignment {
  due_date: string | null
  priority: string
  status: string
}

export interface RiskExam {
  exam_date: string
  readiness_level: string
}

export interface RiskSession {
  started_at: string
  duration_minutes: number
  is_completed: boolean
}

const PRIORITY_MULT: Record<string, number> = { urgent: 1.5, high: 1.2, medium: 1, low: 0.8 }
const READINESS_MULT: Record<string, number> = { low: 1.3, medium: 1, high: 0.7 }

const DAY = 86_400_000
const DIV_TASKS = 2
const DIV_EXAMS = 1
const MINUTES_TARGET = 210

function daysUntil(dateStr: string, now: number): number {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? new Date(`${dateStr}T00:00:00`)
    : new Date(dateStr)
  return (d.getTime() - now) / DAY
}

export function assignmentPressure(assignments: RiskAssignment[], now: number): number {
  const total = assignments.reduce((sum, a) => {
    if (a.status === "done" || !a.due_date) return sum
    const days = daysUntil(a.due_date, now)
    const urgency = days < 0 ? 1 : days <= 3 ? 0.7 : days <= 7 ? 0.4 : 0
    if (urgency === 0) return sum
    return sum + urgency * (PRIORITY_MULT[a.priority] ?? 1)
  }, 0)
  return Math.min(1, total / DIV_TASKS)
}

export function examPressure(exams: RiskExam[], now: number): number {
  const total = exams.reduce((sum, e) => {
    const days = daysUntil(e.exam_date, now)
    const urgency = days <= 3 ? 1 : days <= 7 ? 0.7 : days <= 14 ? 0.4 : 0
    if (urgency === 0) return sum
    return sum + urgency * (READINESS_MULT[e.readiness_level] ?? 1)
  }, 0)
  return Math.min(1, total / DIV_EXAMS)
}

export function momentumGap(sessions: RiskSession[], now: number): number {
  const weekStart = now - 7 * DAY
  const studied = sessions
    .filter((s) => s.is_completed && s.duration_minutes > 0 && new Date(s.started_at).getTime() >= weekStart)
    .reduce((sum, s) => sum + s.duration_minutes, 0)
  return 1 - Math.min(1, studied / MINUTES_TARGET)
}

export function computeRiskScore(
  assignments: RiskAssignment[],
  exams: RiskExam[],
  sessions: RiskSession[],
  now: Date = new Date(),
): number {
  const t = now.getTime()
  const a = assignmentPressure(assignments, t)
  const e = examPressure(exams, t)
  const m = momentumGap(sessions, t)

  const hasHistory = sessions.some(
    (s) => s.is_completed && s.duration_minutes > 0 && new Date(s.started_at).getTime() >= t - 30 * DAY
  )
  // nothing to be at risk about: no active pressure and no study history
  if (a === 0 && e === 0 && !hasHistory) return 0

  return Math.round(100 * (0.4 * a + 0.35 * e + 0.25 * m))
}

export function riskLevel(score: number): "low" | "medium" | "high" {
  if (score < 33) return "low"
  if (score < 66) return "medium"
  return "high"
}
