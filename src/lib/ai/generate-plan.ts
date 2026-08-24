"use server"

export interface AIScheduleItem {
  taskId: string
  estimatedMinutes: number
  note: string
}

export interface AIBlock {
  block: "Morning" | "Afternoon" | "Evening"
  items: AIScheduleItem[]
  reasoning: string
}

interface TaskForAI {
  id: string
  title: string
  priority: string
  due_date: string | null
  description: string | null
}

interface ExamForAI {
  id: string
  title: string
  exam_date: string
  subject_name: string | null
  readiness_level: string
  target_score: number | null
}

function buildSystemPrompt(taskCount: number, examCount: number): string {
  return `You are a professional productivity planner. Create a detailed daily schedule.

Time blocks:
- Morning (09:00 – 12:00) — best for high-priority deep work
- Afternoon (13:00 – 17:00) — good for medium-priority tasks
- Evening (19:00 – 22:00) — light tasks, review, planning

Rules:
1. Put urgent/high priority tasks in Morning if possible
2. Distribute tasks evenly across blocks
3. Respect due dates — tasks due sooner get priority
4. Estimate realistic duration in minutes for each task
5. Schedule study/review sessions before upcoming exams
6. Exams within 3 days get highest priority — add dedicated study blocks
7. Consider readiness_level: "low" needs more study time, "high" needs less

CRITICAL: Use exact 0-based indices (0, 1, 2, ...). Do NOT make up IDs.

Respond with this exact JSON structure:
{
  "schedule": [
    {
      "block": "Morning",
      "items": [
        { "index": 0, "estimatedMinutes": 60, "note": "Focus on key concepts" }
      ],
      "reasoning": "High priority task scheduled first, exam is tomorrow"
    },
    {
      "block": "Afternoon",
      "items": [
        { "index": 1, "estimatedMinutes": 30, "note": "Quick review session" }
      ],
      "reasoning": "Lower priority, fits well after lunch"
    },
    {
      "block": "Evening",
      "items": [],
      "reasoning": "Free time to relax"
    }
  ]
}

There are ${taskCount} tasks total (indices 0 to ${taskCount - 1}).${examCount > 0 ? `\nThere are ${examCount} upcoming exams. Use indices starting from ${taskCount} for exam study sessions (e.g., index ${taskCount} = first exam study session).` : ""}`
}

export async function generatePlan(tasks: TaskForAI[], exams: ExamForAI[] = []) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    return { error: "Groq API key not configured. Set GROQ_API_KEY in .env.local" }
  }
  if (tasks.length === 0 && exams.length === 0) {
    return { error: "No tasks or exams to schedule" }
  }

  const taskList = tasks
    .map((t, i) => `${i}. [Task] ${t.title} (priority: ${t.priority}${t.due_date ? `, due: ${t.due_date}` : ""}${t.description ? `, desc: ${t.description.slice(0, 80)}` : ""})`)
    .join("\n")

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const examList = exams
    .map((e, i) => {
      const examDate = new Date(e.exam_date)
      const daysUntil = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      return `${tasks.length + i}. [Exam] ${e.title}${e.subject_name ? ` (${e.subject_name})` : ""} — date: ${e.exam_date} (${daysUntil} days away), readiness: ${e.readiness_level}${e.target_score ? `, target: ${e.target_score}` : ""}`
    })
    .join("\n")

  const totalCount = tasks.length + exams.length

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
          { role: "system", content: buildSystemPrompt(tasks.length, exams.length) },
          { role: "user", content: `Create a daily plan for these tasks${exams.length > 0 ? " and exams" : ""}:\n${taskList}${examList ? `\n\nUpcoming exams:\n${examList}` : ""}` },
        ],
        temperature: 0.3,
        max_tokens: 2048,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!res.ok) {
      const errBody = await res.text()
      if (res.status === 429) return { error: "Rate limit reached. Try again in a moment." }
      if (res.status === 401) return { error: "Invalid Groq API key." }
      return { error: `AI error (${res.status})` }
    }

    const json = await res.json()
    const text: string = json.choices?.[0]?.message?.content?.trim()
    if (!text) return { error: "AI returned an empty response. Try again." }

    const cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "")
    const parsed: {
      schedule?: Array<{
        block: string
        items?: Array<{ index: number; estimatedMinutes: number; note: string }>
        reasoning?: string
      }>
    } = JSON.parse(cleaned)
    const rawSchedule = parsed.schedule

    if (!Array.isArray(rawSchedule) || rawSchedule.length !== 3) {
      return { error: "AI returned an invalid schedule. Try again." }
    }

    const result: AIBlock[] = []
    for (const block of rawSchedule) {
      const items: AIScheduleItem[] = []
      for (const item of block.items ?? []) {
        const idx = Number(item.index)
        const task = tasks[idx]
        if (task) {
          items.push({
            taskId: task.id,
            estimatedMinutes: Math.max(5, Math.min(180, Math.round(item.estimatedMinutes || 30))),
            note: item.note || "",
          })
        } else if (idx >= tasks.length && idx < totalCount) {
          const exam = exams[idx - tasks.length]
          if (exam) {
            items.push({
              taskId: `exam:${exam.id}`,
              estimatedMinutes: Math.max(15, Math.min(120, Math.round(item.estimatedMinutes || 45))),
              note: item.note || `Study for ${exam.title}`,
            })
          }
        }
      }
      result.push({
        block: block.block as AIBlock["block"],
        items,
        reasoning: block.reasoning || "",
      })
    }

    return { schedule: result }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { error: "AI request timed out. Try again." }
    }
    const message = err instanceof Error ? err.message : "Unknown error"
    return { error: `AI planning failed: ${message}` }
  }
}
