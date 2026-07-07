"use server"

import { revalidatePath } from "next/cache"
import { createActionClient } from "@/lib/supabase/server"

/**
 * toggleTaskDone — Toggle status task antara "todo" dan "done".
 */
export async function toggleTaskDone(taskId: string, currentStatus: string) {
  const supabase = await createActionClient()

  const newStatus = currentStatus === "done" ? "todo" : "done"

  const { error } = await supabase
    .from("tasks")
    .update({ status: newStatus } as never)
    .eq("id", taskId)

  if (error) return { error: error.message }

  revalidatePath("/ai-planner")
  revalidatePath("/tasks")
  revalidatePath("/dashboard")
  return { success: true }
}
