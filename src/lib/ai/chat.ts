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

export interface UserContext {
  activeTasks: number
  habitStreak: number
  upcomingDeadlines: number
  focusMinutesToday: number
  tasks?: ChatTask[]
}

function buildSystemPrompt(ctx: UserContext): string {
  const taskList = (ctx.tasks ?? []).length > 0
    ? ctx.tasks!.map((t, i) => `${i + 1}. ${t.title} (${t.priority}, ${t.status}${t.dueInfo !== "no due date" ? `, ${t.dueInfo}` : ""})`).join("\n")
    : "- No active tasks right now"

  return `You are FlowSpace AI, a helpful productivity assistant. The user's workspace:

- Active tasks: ${ctx.activeTasks}
- Focus time today: ${ctx.focusMinutesToday}m
- Habit streak: ${ctx.habitStreak} days
- Upcoming deadlines: ${ctx.upcomingDeadlines}

User's tasks:
${taskList}

Rules:
1. When asked which task is more important or what to do first, answer SPECIFICALLY by naming the actual tasks from the list above, weighing priority (urgent > high > medium > low) and due dates (overdue > today > tomorrow > later).
2. Never claim you don't know the user's tasks — they are listed above.
3. Keep replies concise (2-3 sentences). Be encouraging and practical.
4. If the task list is empty, say so and suggest what to do next.`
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
