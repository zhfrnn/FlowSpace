"use server"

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
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return { error: "AI not configured." }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30000)

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          { role: "system", content: buildSystemPrompt(context) },
          ...messages,
        ],
        temperature: 0.5,
        max_tokens: 500,
      }),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!res.ok) {
      const errBody = await res.text()
      if (res.status === 429) return { error: "Rate limit. Try again in a moment." }
      if (res.status === 401) return { error: "Invalid API key." }
      return { error: `AI error (${res.status})` }
    }

    const json = await res.json()
    const reply: string = json.choices?.[0]?.message?.content?.trim()
    if (!reply) return { error: "AI returned an empty response." }

    return { reply }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { error: "AI request timed out. Try again." }
    }
    return { error: "AI chat failed. Try again." }
  }
}
