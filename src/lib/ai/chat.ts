"use server"

import { groqChat } from "@/lib/ai/client"

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
}

export interface ChatTask {
  title: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "todo" | "in_progress" | "done"
  dueInfo: string
}

export interface ChatExam {
  title: string
  subject: string
  examDate: string
  daysAway: number
}

export interface ChatAssignment {
  title: string
  subject: string
  dueDate: string | null
  priority: "low" | "medium" | "high" | "urgent"
}

export interface ChatSubject {
  name: string
}

export interface UserContext {
  activeTasks: number
  habitStreak: number
  upcomingDeadlines: number
  focusMinutesToday: number
  tasks?: ChatTask[]
  exams?: ChatExam[]
  assignments?: ChatAssignment[]
  subjects?: ChatSubject[]
  flashcardDueCount?: number
}

function buildSystemPrompt(ctx: UserContext): string {
  const now = new Date()
  const taskList = (ctx.tasks ?? []).length > 0
    ? ctx.tasks!.map((t, i) => `${i + 1}. ${t.title} (${t.priority}, ${t.status}${t.dueInfo !== "no due date" ? `, ${t.dueInfo}` : ""})`).join("\n")
    : "- No active tasks right now"

  const examList = (ctx.exams ?? []).length > 0
    ? ctx.exams!.map((e) => `- ${e.title} (${e.subject}) on ${e.examDate}${e.daysAway <= 7 ? ` [in ${e.daysAway} days]` : ""}`).join("\n")
    : "- No upcoming exams"

  const assignmentList = (ctx.assignments ?? []).length > 0
    ? ctx.assignments!.map((a) => `- ${a.title} (${a.subject}, ${a.priority}${a.dueDate ? `, due ${a.dueDate}` : ""})`).join("\n")
    : "- No active assignments"

  const subjectList = (ctx.subjects ?? []).length > 0
    ? ctx.subjects!.map((s) => s.name).join(", ")
    : "- No subjects yet"

  return `You are FlowSpace AI, a helpful productivity and academic assistant.

CURRENT DATE/TIME: ${now.toISOString()}
Day: ${now.toLocaleDateString("en-US", { weekday: "long" })}

USER'S WORKSPACE:
- Active tasks: ${ctx.activeTasks}
- Focus time today: ${ctx.focusMinutesToday}m
- Habit streak: ${ctx.habitStreak} days
- Upcoming deadlines (this week): ${ctx.upcomingDeadlines}
- Flashcards due for review: ${ctx.flashcardDueCount ?? 0}

SUBJECTS: ${subjectList}

EXAMS:
${examList}

ASSIGNMENTS:
${assignmentList}

TASKS:
${taskList}

Rules:
1. When asked which task is more important or what to do first, answer SPECIFICALLY by naming actual tasks/exams/assignments from the lists above, weighing priority (urgent > high > medium > low) and due dates (overdue > today > tomorrow > later).
2. Never claim you don't know the user's data � it is listed above.
3. Keep replies concise (2-3 sentences). Be encouraging and practical.
4. If the user asks about their schedule, refer to the exams and assignments above.
5. For study advice, consider exam proximity and assignment deadlines.
6. You know the current date/time -- use it to give time-aware advice (e.g., "Your exam is tomorrow", "This assignment is due today").
7. When the user asks to create a task, assignment, or exam, acknowledge the request and suggest a specific title/priority based on their current workload. Tell them to go to the Tasks or Academic page to add it. Be specific: suggest the title, priority, and due date if relevant.`
}

export async function chatWithAI(
  messages: ChatMessage[],
  context: UserContext
): Promise<{ reply: string } | { error: string }> {
  const result = await groqChat(
    [
      { role: "system", content: buildSystemPrompt(context) },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    { temperature: 0.5, maxTokens: 500 }
  )

  if ("error" in result) return result
  return { reply: result.content }
}