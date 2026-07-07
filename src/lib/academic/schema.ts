import { z } from "zod"

export const subjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).nullable().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid color"),
})

export const assignmentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).nullable().optional(),
  subject_id: z.string().uuid().nullable().optional(),
  weight: z.coerce.number().int().min(1).max(100).default(1),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  status: z.enum(["todo", "in_progress", "done"]).default("todo"),
  due_date: z.string().nullable().optional(),
})

export const examSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  subject_id: z.string().uuid().nullable().optional(),
  exam_date: z.string().min(1, "Exam date is required"),
  target_score: z.coerce.number().int().min(0).max(1000).nullable().optional(),
  readiness_level: z.enum(["low", "medium", "high"]).default("low"),
  notes: z.string().max(2000).nullable().optional(),
})

export const studyGoalSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).nullable().optional(),
  target_date: z.string().nullable().optional(),
  category: z.enum(["study", "utbk"]).default("study"),
})

export const studySessionSchema = z.object({
  subject_id: z.string().uuid().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
})

export type SubjectInput = z.infer<typeof subjectSchema>
export type AssignmentInput = z.infer<typeof assignmentSchema>
export type ExamInput = z.infer<typeof examSchema>
export type StudyGoalInput = z.infer<typeof studyGoalSchema>
export type StudySessionInput = z.infer<typeof studySessionSchema>
