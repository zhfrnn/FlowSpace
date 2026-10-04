import type { UserContext, ChatTask } from "@/lib/ai/chat"
import type { DashboardData, TaskData } from "@/lib/dashboard/queries"
import { parseDateOnly } from "@/lib/utils"

// ponytail: relative due labels keep tokens low and make the model reason in "days", not ISO strings
export function dueInfoFor(due_date: string | null): string {
  if (!due_date) return "no due date"
  const d = /^\d{4}-\d{2}-\d{2}$/.test(due_date) ? parseDateOnly(due_date) : new Date(due_date)
  const days = Math.ceil((d.getTime() - Date.now()) / 86_400_000)
  if (days < 0) return "overdue"
  if (days === 0) return "today"
  if (days === 1) return "tomorrow"
  return `due in ${days} days`
}

export function buildChatTasks(allTasks: TaskData[]): ChatTask[] {
  const due = (t: TaskData) => (t.due_date ? (/^\d{4}-\d{2}-\d{2}$/.test(t.due_date) ? parseDateOnly(t.due_date).getTime() : new Date(t.due_date).getTime()) : Number.MAX_SAFE_INTEGER)
  return allTasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => due(a) - due(b))
    .slice(0, 15)
    .map((t) => ({ title: t.title, priority: t.priority, status: t.status, dueInfo: dueInfoFor(t.due_date) }))
}

export function buildWorkspaceContext(data: DashboardData): UserContext {
  return {
    activeTasks: data.activeTasks,
    habitStreak: data.habitStreak,
    upcomingDeadlines: data.upcomingDeadlines,
    focusMinutesToday: data.focusMinutesToday,
    tasks: buildChatTasks(data.allTasks),
    exams: data.exams.map((e) => ({
      title: e.title,
      subject: e.subject?.name ?? "Unknown",
      examDate: e.exam_date,
    })),
    assignments: data.assignments.map((a) => ({
      title: a.title,
      subject: a.subject?.name ?? "Unknown",
      dueDate: a.due_date,
      priority: "medium" as const,
    })),
    subjects: [...new Set(data.assignments.map((a) => a.subject?.name).filter(Boolean))].map((name) => ({ name: name! })),
    flashcardDueCount: data.flashcardDueCount,
  }
}
