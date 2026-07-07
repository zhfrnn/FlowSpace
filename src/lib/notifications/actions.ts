"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"

export async function createNotification(params: {
  userId: string
  title: string
  message: string
  type: "task" | "project" | "habit" | "focus" | "system" | "ai"
  actionUrl?: string
}) {
  const supabase = await createActionClient()

  const { error } = await supabase.from("notifications").insert({
    user_id: params.userId,
    title: params.title,
    message: params.message,
    type: params.type,
    action_url: params.actionUrl || null,
  } as never)

  if (error) {
    console.error("Failed to create notification:", error.message)
  }
}

export async function markAsRead(notificationId: string) {
  const supabase = await createActionClient()

  await supabase
    .from("notifications")
    .update({ is_read: true } as never)
    .eq("id", notificationId)

  revalidatePath("/")
}

export async function markAllAsRead(userId: string) {
  const supabase = await createActionClient()

  await supabase
    .from("notifications")
    .update({ is_read: true } as never)
    .eq("user_id", userId)
    .eq("is_read", false)

  revalidatePath("/")
}

export async function deleteNotification(notificationId: string) {
  const supabase = await createActionClient()

  await supabase
    .from("notifications")
    .delete()
    .eq("id", notificationId)

  revalidatePath("/")
}
