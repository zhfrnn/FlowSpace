/**
 * Database Types — TypeScript definitions untuk semua tabel Supabase.
 * 
 * KENAPA DIBUAT MANUAL?
 * Nanti setelah database dibuat, kita bisa generate otomatis dengan:
 *   npx supabase gen types typescript --linked > src/types/database.ts
 * 
 * TAPI untuk sekarang, kita buat manual agar bisa mulai coding.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Profile, "id">>
      }
      projects: {
        Row: Project
        Insert: Omit<Project, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Project, "id">>
      }
      tasks: {
        Row: Task
        Insert: Omit<Task, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Task, "id">>
      }
      notes: {
        Row: Note
        Insert: Omit<Note, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Note, "id">>
      }
      habits: {
        Row: Habit
        Insert: Omit<Habit, "id" | "created_at">
        Update: Partial<Omit<Habit, "id">>
      }
      habit_logs: {
        Row: HabitLog
        Insert: Omit<HabitLog, "id" | "created_at">
        Update: Partial<Omit<HabitLog, "id">>
      }
      focus_sessions: {
        Row: FocusSession
        Insert: Omit<FocusSession, "id" | "created_at">
        Update: Partial<Omit<FocusSession, "id">>
      }
      daily_reviews: {
        Row: DailyReview
        Insert: Omit<DailyReview, "id" | "created_at">
        Update: Partial<Omit<DailyReview, "id">>
      }
      notifications: {
        Row: Notification
        Insert: Omit<Notification, "id" | "created_at">
        Update: Partial<Omit<Notification, "id">>
      }
      reminder_logs: {
        Row: ReminderLog
        Insert: Omit<ReminderLog, "id" | "created_at">
        Update: Partial<Omit<ReminderLog, "id">>
      }
      email_logs: {
        Row: EmailLog
        Insert: Omit<EmailLog, "id" | "sent_at">
        Update: Partial<Omit<EmailLog, "id">>
      }
      notification_preferences: {
        Row: NotificationPreference
        Insert: Omit<NotificationPreference, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<NotificationPreference, "id">>
      }
      subjects: {
        Row: Subject
        Insert: Omit<Subject, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Subject, "id">>
      }
      assignments: {
        Row: Assignment
        Insert: Omit<Assignment, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Assignment, "id">>
      }
      exams: {
        Row: Exam
        Insert: Omit<Exam, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<Exam, "id">>
      }
      study_goals: {
        Row: StudyGoal
        Insert: Omit<StudyGoal, "id" | "created_at" | "updated_at">
        Update: Partial<Omit<StudyGoal, "id">>
      }
      study_sessions: {
        Row: StudySession
        Insert: Omit<StudySession, "id" | "created_at">
        Update: Partial<Omit<StudySession, "id">>
      }
      error_logs: {
        Row: ErrorLog
        Insert: Omit<ErrorLog, "id" | "created_at">
        Update: Partial<Omit<ErrorLog, "id">>
      }
      user_achievements: {
        Row: UserAchievement
        Insert: Omit<UserAchievement, "id" | "unlocked_at">
        Update: Partial<Omit<UserAchievement, "id">>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      task_priority: "low" | "medium" | "high" | "urgent"
      task_status: "todo" | "in_progress" | "done"
      project_status: "active" | "completed" | "archived"
      habit_frequency: "daily" | "weekly"
      notification_type: "task" | "project" | "habit" | "focus" | "system" | "ai"
      readiness_level: "low" | "medium" | "high"
      assignment_status: "todo" | "in_progress" | "done"
      study_goal_category: "study" | "utbk"
    }
  }
}

/**
 * Tabel: profiles
 * Relasi: Setiap user memiliki satu profile.
 *         Auto-created via trigger on_auth_user_created.
 */
export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  current_level: number
  created_at: string
  updated_at: string
}

/** 
 * Tabel: projects
 * Relasi: Setiap project dimiliki oleh satu user.
 *         Satu project bisa memiliki banyak task & notes.
 */
export interface Project {
  id: string
  user_id: string
  name: string
  description: string | null
  color: string
  status: "active" | "completed" | "archived"
  deadline: string | null
  created_at: string
  updated_at: string
}

/**
 * Tabel: tasks
 * Relasi: Setiap task dimiliki oleh satu user.
 *         Task bisa (opsional) masuk ke satu project.
 */
export interface Task {
  id: string
  user_id: string
  project_id: string | null
  title: string
  description: string | null
  priority: "low" | "medium" | "high" | "urgent"
  status: "todo" | "in_progress" | "done"
  due_date: string | null
  end_time: string | null
  color: string | null
  tags: string[]
  position: number
  created_at: string
  updated_at: string
}

/**
 * Tabel: notes
 * Relasi: Setiap note dimiliki oleh satu user.
 *         Note bisa (opsional) terhubung ke satu project.
 */
export interface Note {
  id: string
  user_id: string
  project_id: string | null
  title: string
  content: string
  is_archived: boolean
  created_at: string
  updated_at: string
}

/**
 * Tabel: habits
 * Relasi: Setiap habit dimiliki oleh satu user.
 *         Satu habit memiliki banyak habit_logs.
 */
export interface Habit {
  id: string
  user_id: string
  name: string
  description: string | null
  color: string
  frequency: "daily" | "weekly"
  created_at: string
}

/**
 * Tabel: habit_logs
 * Relasi: Setiap log terkait ke satu habit.
 *         Kombinasi habit_id + completed_date UNIQUE.
 */
export interface HabitLog {
  id: string
  habit_id: string
  user_id: string
  completed_date: string
  created_at: string
}

/**
 * Tabel: focus_sessions
 * Relasi: Setiap session dimiliki oleh satu user.
 */
export interface FocusSession {
  id: string
  user_id: string
  duration_minutes: number
  started_at: string
  completed_at: string | null
  is_completed: boolean
  created_at: string
}

/**
 * Tabel: daily_reviews
 * Relasi: Setiap review dimiliki oleh satu user.
 *         Satu user hanya punya SATU review per hari (UNIQUE).
 */
/**
 * Tabel: notifications
 * Relasi: Setiap notifikasi dimiliki oleh satu user.
 */
export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: "task" | "project" | "habit" | "focus" | "system" | "ai"
  is_read: boolean
  action_url: string | null
  created_at: string
}

export interface DailyReview {
  id: string
  user_id: string
  review_date: string
  mood_score: number | null
  note: string | null
  tasks_completed: number
  focus_minutes: number
  created_at: string
}

/**
 * Tabel: reminder_logs
 * Mencegah duplikasi reminder dalam sehari.
 */
export interface ReminderLog {
  id: string
  user_id: string
  reminder_type: "deadline_overdue" | "deadline_today" | "deadline_tomorrow" | "deadline_this_week" | "habit_daily" | "habit_weekly"
  reference_id: string | null
  reminder_date: string
  created_at: string
}

/**
 * Tabel: email_logs
 * Mencegah duplikasi email transaksional (mis. welcome hanya sekali per user).
 */
export interface EmailLog {
  id: string
  user_id: string
  email_type: string
  sent_at: string
}

/**
 * Tabel: notification_preferences
 * Preferensi notifikasi per user.
 */
export interface NotificationPreference {
  id: string
  user_id: string
  deadline_today: boolean
  deadline_tomorrow: boolean
  deadline_overdue: boolean
  deadline_this_week: boolean
  habit_reminders: boolean
  habit_reminder_time: string
  desktop_notifications: boolean
  email_notifications: boolean
  created_at: string
  updated_at: string
}

/**
 * Tabel: subjects
 * Relasi: Mata pelajaran atau mata kuliah.
 *         Satu subject bisa memiliki banyak assignments, exams, study_sessions.
 */
export interface Subject {
  id: string
  user_id: string
  name: string
  description: string | null
  color: string
  created_at: string
  updated_at: string
}

/**
 * Tabel: assignments
 * Relasi: Tugas dengan bobot nilai.
 *         Terhubung ke subject (opsional).
 */
export interface Assignment {
  id: string
  user_id: string
  subject_id: string | null
  title: string
  description: string | null
  weight: number
  priority: "low" | "medium" | "high" | "urgent"
  status: "todo" | "in_progress" | "done"
  due_date: string | null
  points: number
  created_at: string
  updated_at: string
}

/**
 * Tabel: exams
 * Relasi: Ujian / evaluasi dengan target score.
 *         Terhubung ke subject (opsional).
 */
export interface Exam {
  id: string
  user_id: string
  subject_id: string | null
  title: string
  exam_date: string
  score: number | null
  target_score: number | null
  readiness_level: "low" | "medium" | "high"
  notes: string | null
  created_at: string
  updated_at: string
}

/**
 * Tabel: study_goals
 * Relasi: Target belajar besar (misal: lulus UTBK, selesai skripsi).
 *         Bisa dikategorikan sebagai study atau utbk.
 */
export interface StudyGoal {
  id: string
  user_id: string
  title: string
  description: string | null
  target_date: string | null
  progress: number
  target_minutes: number | null
  subject_id: string | null
  category: "study" | "utbk"
  created_at: string
  updated_at: string
}

/**
 * Tabel: study_sessions
 * Relasi: Sesi belajar terfokus.
 *         Terhubung ke subject (opsional).
 */
export interface StudySession {
  id: string
  user_id: string
  subject_id: string | null
  goal_id: string | null
  duration_minutes: number
  started_at: string
  notes: string | null
  is_completed: boolean
  created_at: string
}

/**
 * Tabel: error_logs
 * Relasi: Log error aplikasi. user_id optional (unauthenticated errors).
 *         Hanya service_role yang bisa read/write.
 */
export interface ErrorLog {
  id: string
  user_id: string | null
  message: string
  stack_trace: string | null
  context: Json | null
  severity: "debug" | "info" | "warning" | "error" | "fatal"
  url: string | null
  user_agent: string | null
  created_at: string
}

/**
 * Tabel: user_achievements
 * Relasi: Achievement yang sudah di-unlock oleh user.
 *         Unik per user_id + achievement_id.
 */
export interface UserAchievement {
  id: string
  user_id: string
  achievement_id: string
  unlocked_at: string
}
