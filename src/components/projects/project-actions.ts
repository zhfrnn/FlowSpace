"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"
import { notifyProjectCreated, notifyProjectCompleted } from "@/lib/notifications/helpers"

/**
 * createProject — Buat project baru.
 */
export async function createProject(formData: FormData) {
  const supabase = await createActionClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "Not authenticated" }
  }

  const name = formData.get("name") as string
  if (!name?.trim()) {
    return { error: "Project name is required" }
  }

  const { error } = await supabase.from("projects").insert({
    user_id: user.id,
    name: name.trim(),
    description: (formData.get("description") as string) || null,
    color: (formData.get("color") as string) || "#22C55E",
    deadline: (formData.get("deadline") as string) || null,
    status: "active",
  } as never)

  if (error) {
    return { error: error.message }
  }

  await notifyProjectCreated(user.id, name.trim())

  revalidatePath("/projects")
  revalidatePath("/dashboard")
  return { success: true }
}

/**
 * updateProject — Update project.
 */
export async function updateProject(projectId: string, formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()

  const name = formData.get("name") as string
  if (!name?.trim()) {
    return { error: "Project name is required" }
  }

  const { error } = await supabase
    .from("projects")
    .update({
      name: name.trim(),
      description: (formData.get("description") as string) || null,
      color: (formData.get("color") as string) || "#22C55E",
      deadline: (formData.get("deadline") as string) || null,
      status: (formData.get("status") as string) || "active",
    } as never)
    .eq("id", projectId)

  if (error) {
    return { error: error.message }
  }

  if (user && (formData.get("status") as string) === "completed") {
    await notifyProjectCompleted(user.id, name.trim())
  }

  revalidatePath("/projects")
  revalidatePath("/dashboard")
  return { success: true }
}

/**
 * deleteProject — Hapus project.
 */
export async function deleteProject(projectId: string) {
  const supabase = await createActionClient()

  const { error } = await (supabase
    .from("projects")
    .delete()
    .eq("id", projectId) as unknown as Promise<{ error: { message: string } | null }>)

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/projects")
  revalidatePath("/dashboard")
  return { success: true }
}
