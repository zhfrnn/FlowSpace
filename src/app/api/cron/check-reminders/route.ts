import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * Cron endpoint untuk mengecek deadline & habit reminders.
 * 
 * Vercel Cron mengirim header `Authorization: Bearer <CRON_SECRET>`.
 * cron-job.org bisa memakai `?cron_secret=xxx`.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get("cron_secret")
  const cronSecret = process.env.CRON_SECRET

  const authorized =
    cronSecret &&
    (secret === cronSecret ||
      request.headers.get("authorization") === `Bearer ${cronSecret}`)

  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabase = createServiceClient()

  const { data: users } = await supabase
    .from("notification_preferences")
    .select("user_id")

  const userIds = ((users || []) as { user_id: string }[]).map((u) => u.user_id)

  if (userIds.length === 0) {
    return NextResponse.json({ message: "No users to check", total: 0 })
  }

  const { checkAllReminders } = await import("@/lib/reminders/actions")

  const results = await Promise.allSettled(
    userIds.map((uid) => checkAllReminders(uid))
  )

  const total = results.reduce((sum, r) => {
    if (r.status === "fulfilled") return sum + r.value.total
    return sum
  }, 0)

  const errors = results.filter((r) => r.status === "rejected").length

  return NextResponse.json({
    message: "Reminders checked",
    usersChecked: userIds.length,
    totalNotificationsCreated: total,
    errors,
  })
}
