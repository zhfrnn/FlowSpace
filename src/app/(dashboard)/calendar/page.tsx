import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTasks } from "@/lib/tasks/queries"
import { CalendarPage } from "@/components/calendar/calendar-page"

export default async function CalendarRoute() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [tasks, { data: projectRows }] = await Promise.all([
    getTasks(user.id),
    supabase.from("projects").select("id, name, color").eq("user_id", user.id),
  ])

  const projects = (projectRows || []) as { id: string; name: string; color: string }[]

  return <CalendarPage initialTasks={tasks} projects={projects} />
}
