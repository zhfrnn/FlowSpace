"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"

export async function createMilestone(formData: FormData) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const title = (formData.get("title") as string)?.trim()
  const projectId = formData.get("project_id") as string
  if (!title) return { error: "Title is required" }
  if (!projectId) return { error: "Project is required" }

  const { data: last } = await supabase
    .from("project_milestones")
    .select("position")
    .eq("project_id", projectId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle()

  const { error } = await supabase.from("project_milestones").insert({
    user_id: user.id,
    project_id: projectId,
    title,
    status: (formData.get("status") as string) || "upcoming",
    due_date: (formData.get("due_date") as string) || null,
    position: ((last as { position: number } | null)?.position ?? -1) + 1,
  } as never)

  if (error) return { error: error.message }
  revalidatePath(`/projects/${projectId}`)
  return { success: true }
}

export async function updateMilestone(
  milestoneId: string,
  patch: { title?: string; status?: string; due_date?: string | null }
) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data: existing } = await supabase
    .from("project_milestones")
    .select("project_id")
    .eq("id", milestoneId)
    .single()

  const { error } = await supabase
    .from("project_milestones")
    .update(patch as never)
    .eq("id", milestoneId)

  if (error) return { error: error.message }
  const projectId = (existing as { project_id: string } | null)?.project_id
  if (projectId) revalidatePath(`/projects/${projectId}`)
  return { success: true }
}

export async function deleteMilestone(milestoneId: string) {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data: existing } = await supabase
    .from("project_milestones")
    .select("project_id")
    .eq("id", milestoneId)
    .single()

  const { error } = await supabase
    .from("project_milestones")
    .delete()
    .eq("id", milestoneId)

  if (error) return { error: error.message }
  const projectId = (existing as { project_id: string } | null)?.project_id
  if (projectId) revalidatePath(`/projects/${projectId}`)
  return { success: true }
}
