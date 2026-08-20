import "server-only"

import { createClient } from "@/lib/supabase/server"

export type TaskRow = {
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
 * getTasks — Ambil semua task milik user.
 */
export async function getTasks(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100)

  return (data || []) as unknown as TaskRow[]
}

/**
 * getTaskById — Ambil satu task berdasarkan ID.
 */
export async function getTaskById(taskId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", taskId)
    .single()

  return data as unknown as TaskRow | null
}
