"use server"

import { groqChatJSON } from "@/lib/ai/client"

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

interface AssignmentForAI {
  id: string
  title: string
  due_date: string | null
  subject_name: string | null
  priority: string
}

interface GoalForAI {
  id: string
  title: string
  target_date: string | null
  subject_name: string | null
}

interface ClassForAI {
  subject: string
  day_of_week: number
  start_time: string
  end_time: string
  room?: string
}

function buildSystemPrompt(counts: { tasks: number; exams: number; assignments: number; goals: number }, classSchedule: ClassForAI[]): string {
  const { tasks: taskCount, exams: examCount, assignments: assignmentCount, goals: goalCount } = counts

  let indexGuide = `There are ${taskCount} tasks (indices 0 to ${taskCount - 1}).`
  let offset = taskCount

  if (examCount > 0) {
    indexGuide += `\n${examCount} exam study sessions (indices ${offset} to ${offset + examCount - 1}).`
    offset += examCount
  }
  if (assignmentCount > 0) {
    indexGuide += `\n${assignmentCount} assignments (indices ${offset} to ${offset + assignmentCount - 1}).`
    offset += assignmentCount
  }
  if (goalCount > 0) {
    indexGuide += `\n${goalCount} study goals (indices ${offset} to ${offset + goalCount - 1}).`
  }

  const today = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  const todayClasses = classSchedule.filter((c) => c.day_of_week === today)

  let classInfo = ""
  if (todayClasses.length > 0) {
    classInfo = `\n\nTODAY'S CLASSES (DO NOT SCHEDULE OVER THESE HOURS):
${todayClasses.map((c) => `- ${c.subject}: ${c.start_time.slice(0, 5)} - ${c.end_time.slice(0, 5)}${c.room ? ` (${c.room})` : ""}`).join("\n")}

These time slots are BLOCKED. Schedule items BEFORE class, AFTER class, or in gaps between classes.`
  }

  return `You are a professional productivity planner. Create a detailed daily schedule.

Time blocks:
- Morning (09:00 - 12:00) -- best for high-priority deep work
- Afternoon (13:00 - 17:00) -- good for medium-priority tasks
- Evening (19:00 - 22:00) -- light tasks, review, planning

Rules:
1. Put urgent/high priority tasks in Morning if possible
2. Distribute tasks evenly across blocks
3. Respect due dates -- items due sooner get priority
4. Estimate realistic duration in minutes for each item
5. Schedule study/review sessions before upcoming exams
6. Exams within 3 days get highest priority -- add dedicated study blocks
7. Consider readiness_level: "low" needs more study time, "high" needs less
8. Assignments with due dates should be scheduled before their deadline
9. Study goals should be spread across the day for consistent progress
10. NEVER schedule during class hours -- treat them as unavailable
${classInfo}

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

${indexGuide}`
}

function buildUserContent(
  tasks: TaskForAI[],
  exams: ExamForAI[],
  assignments: AssignmentForAI[],
  goals: GoalForAI[]
): string {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let offset = 0

  const taskList = tasks
    .map((t, i) => `${i}. [Task] ${t.title} (priority: ${t.priority}${t.due_date ? `, due: ${t.due_date}` : ""}${t.description ? `, desc: ${t.description.slice(0, 80)}` : ""})`)
    .join("\n")
  offset += tasks.length

  const examList = exams
    .map((e, i) => {
      const examDate = new Date(e.exam_date)
      const daysUntil = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      return `${offset + i}. [Exam] ${e.title}${e.subject_name ? ` (${e.subject_name})` : ""} -- date: ${e.exam_date} (${daysUntil} days away), readiness: ${e.readiness_level}${e.target_score ? `, target: ${e.target_score}` : ""}`
    })
    .join("\n")
  offset += exams.length

  const assignmentList = assignments
    .map((a, i) => {
      const dueStr = a.due_date ? new Date(a.due_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "no date"
      return `${offset + i}. [Assignment] ${a.title}${a.subject_name ? ` (${a.subject_name})` : ""} -- due: ${dueStr} (priority: ${a.priority})`
    })
    .join("\n")
  offset += assignments.length

  const goalList = goals
    .map((g, i) => {
      const targetStr = g.target_date ? new Date(g.target_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "ongoing"
      return `${offset + i}. [Goal] ${g.title}${g.subject_name ? ` (${g.subject_name})` : ""} -- target: ${targetStr}`
    })
    .join("\n")

  const sections: string[] = []
  if (taskList) sections.push(`Tasks:\n${taskList}`)
  if (examList) sections.push(`Upcoming exams:\n${examList}`)
  if (assignmentList) sections.push(`Assignments to complete:\n${assignmentList}`)
  if (goalList) sections.push(`Study goals:\n${goalList}`)

  return `Create a daily plan for these items:\n\n${sections.join("\n\n")}`
}

function resolveScheduleItems(
  raw: Array<{ index: number; estimatedMinutes: number; note: string }>,
  tasks: TaskForAI[],
  exams: ExamForAI[],
  assignments: AssignmentForAI[],
  goals: GoalForAI[]
): AIScheduleItem[] {
  const items: AIScheduleItem[] = []

  for (const item of raw) {
    const idx = Number(item.index)

    if (idx < tasks.length) {
      items.push({
        taskId: tasks[idx].id,
        estimatedMinutes: Math.max(5, Math.min(180, Math.round(item.estimatedMinutes || 30))),
        note: item.note || "",
      })
      continue
    }

    const examOffset = tasks.length
    if (idx >= examOffset && idx < examOffset + exams.length) {
      const exam = exams[idx - examOffset]
      if (exam) {
        items.push({
          taskId: `exam:${exam.id}`,
          estimatedMinutes: Math.max(15, Math.min(120, Math.round(item.estimatedMinutes || 45))),
          note: item.note || `Study for ${exam.title}`,
        })
      }
      continue
    }

    const assignmentOffset = examOffset + exams.length
    if (idx >= assignmentOffset && idx < assignmentOffset + assignments.length) {
      const assignment = assignments[idx - assignmentOffset]
      if (assignment) {
        items.push({
          taskId: `assignment:${assignment.id}`,
          estimatedMinutes: Math.max(10, Math.min(120, Math.round(item.estimatedMinutes || 30))),
          note: item.note || `Work on ${assignment.title}`,
        })
      }
      continue
    }

    const goalOffset = assignmentOffset + assignments.length
    if (idx >= goalOffset && idx < goalOffset + goals.length) {
      const goal = goals[idx - goalOffset]
      if (goal) {
        items.push({
          taskId: `goal:${goal.id}`,
          estimatedMinutes: Math.max(15, Math.min(90, Math.round(item.estimatedMinutes || 30))),
          note: item.note || `Work on ${goal.title}`,
        })
      }
    }
  }

  return items
}

interface RawScheduleResponse {
  schedule?: Array<{
    block: string
    items?: Array<{ index: number; estimatedMinutes: number; note: string }>
    reasoning?: string
  }>
}

export async function generatePlan(
  tasks: TaskForAI[],
  exams: ExamForAI[] = [],
  assignments: AssignmentForAI[] = [],
  goals: GoalForAI[] = [],
  classSchedule: ClassForAI[] = []
): Promise<{ error?: string; schedule?: AIBlock[] }> {
  if (tasks.length === 0 && exams.length === 0 && assignments.length === 0 && goals.length === 0) {
    return { error: "No items to schedule" }
  }

  const parsed = await groqChatJSON<RawScheduleResponse>(
    [
      { role: "system", content: buildSystemPrompt({ tasks: tasks.length, exams: exams.length, assignments: assignments.length, goals: goals.length }, classSchedule) },
      { role: "user", content: buildUserContent(tasks, exams, assignments, goals) },
    ],
    { temperature: 0.3, maxTokens: 2048 }
  )

  if ("error" in parsed) return parsed

  const rawSchedule = parsed?.schedule
  if (!Array.isArray(rawSchedule) || rawSchedule.length !== 3) {
    return { error: "AI returned an invalid schedule. Try again." }
  }

  const result: AIBlock[] = []
  for (const block of rawSchedule) {
    result.push({
      block: block.block as AIBlock["block"],
      items: resolveScheduleItems(block.items ?? [], tasks, exams, assignments, goals),
      reasoning: block.reasoning || "",
    })
  }

  return { schedule: result }
}