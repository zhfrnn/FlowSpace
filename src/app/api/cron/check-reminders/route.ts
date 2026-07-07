import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * Cron endpoint untuk mengecek deadline & habit reminders.
 * 
 * Cara pakai: Panggil GET /api/cron/check-reminders?cron_secret=xxx
 * 
 * Set dengan cron-job.org atau Vercel Cron Jobs setiap jam.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get("cron_secret")

  if (secret !== process.env.CRON_SECRET) {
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
