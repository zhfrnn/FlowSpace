"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { notifyTaskCreated, notifyTaskCompleted } from "@/lib/notifications/helpers"
import { awardXp } from "@/features/gamification/actions"
import { XP_REWARDS } from "@/features/gamification/constants"

/**
 * createTask — Buat task baru.
 * 
 * TRIGGER: Dipanggil dari form di TaskDialog.
 * Validasi user dilakukan via auth.getUser().
 */
export async function createTask(formData: FormData) {
  const supabase = await createActionClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "Not authenticated" }
  }

  const title = formData.get("title") as string
  if (!title?.trim()) {
    return { error: "Title is required" }
  }

  const tagsRaw = (formData.get("tags") as string) || ""
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)

  const { error } = await supabase.from("tasks").insert({
    user_id: user.id,
    title: title.trim(),
    description: (formData.get("description") as string) || null,
    priority: (formData.get("priority") as string) || "medium",
    status: (formData.get("status") as string) || "todo",
    due_date: (formData.get("due_date") as string) || null,
    end_time: (formData.get("end_time") as string) || null,
    color: (formData.get("color") as string) || null,
    project_id: (formData.get("project_id") as string) || null,
    tags,
  } as never)

  if (error) {
    return { error: error.message }
  }

  await notifyTaskCreated(user.id, title.trim())

  revalidatePath("/tasks")
  revalidatePath("/projects")
  return { success: true }
}

/**
 * updateTask — Update task yang sudah ada.
 */
export async function updateTask(taskId: string, formData: FormData) {
  const supabase = await createActionClient()

  const title = formData.get("title") as string
  if (!title?.trim()) {
    return { error: "Title is required" }
  }

  const tagsRaw = (formData.get("tags") as string) || ""
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)

  const { error } = await supabase
    .from("tasks")
    .update({
      title: title.trim(),
      description: (formData.get("description") as string) || null,
      priority: (formData.get("priority") as string) || "medium",
      status: (formData.get("status") as string) || "todo",
      due_date: (formData.get("due_date") as string) || null,
      end_time: (formData.get("end_time") as string) || null,
      color: (formData.get("color") as string) || null,
      project_id: (formData.get("project_id") as string) || null,
      tags,
    } as never)
    .eq("id", taskId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/tasks")
  revalidatePath("/projects")
  return { success: true }
}

/**
 * deleteTask — Hapus task berdasarkan ID.
 */
export async function deleteTask(taskId: string) {
  const supabase = await createActionClient()

  const { data: task } = await (supabase
    .from("tasks")
    .select("project_id")
    .eq("id", taskId)
    .single() as unknown as Promise<{ data: { project_id: string | null } | null }>)

  const { error } = await (supabase.from("tasks").delete().eq("id", taskId) as unknown as Promise<{ error: { message: string } | null }>)

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/tasks")
  revalidatePath("/dashboard")
  revalidatePath("/projects")
  if (task?.project_id) revalidatePath(`/projects/${task.project_id}`)
  return { success: true }
}

/**
 * toggleTaskStatus — Toggle status task (todo ↔ done).
 * Dipanggil dari checkbox di task list.
 */
export async function toggleTaskStatus(taskId: string, currentStatus: string) {
  const supabase = await createActionClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const newStatus = currentStatus === "done" ? "todo" : "done"

  const { error } = await (supabase
    .from("tasks")
    .update({ status: newStatus } as never)
    .eq("id", taskId) as unknown as Promise<{ error: { message: string } | null }>)

  if (error) {
    return { error: error.message }
  }

  if (user && newStatus === "done") {
    const { data: task } = await (supabase
      .from("tasks")
      .select("title, project_id")
      .eq("id", taskId)
      .single() as unknown as Promise<{ data: { title: string; project_id: string | null } | null }>)
    if (task) {
      await notifyTaskCompleted(user.id, task.title)
    }
    await awardXp(user.id, XP_REWARDS.TASK_COMPLETION)
  }

  return { success: true }
}
