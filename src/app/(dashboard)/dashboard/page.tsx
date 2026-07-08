import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getDashboardData } from "@/lib/dashboard/queries"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const dashboardData = await getDashboardData(user.id)
  const displayName = (user.user_metadata?.full_name as string)?.split(" ")[0] || null

  return (
    <DashboardShell initialData={dashboardData} displayName={displayName} />
  )
}
