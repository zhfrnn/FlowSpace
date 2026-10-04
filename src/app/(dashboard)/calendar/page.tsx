import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTasks } from "@/lib/tasks/queries"
import { getExams, getAssignments } from "@/lib/academic/queries"
import { getRecentFocusSessions } from "@/lib/focus/queries"
import { CalendarPage } from "@/components/calendar/calendar-page"

export default async function CalendarRoute() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [tasks, { data: projectRows }, { data: scheduleRows }, exams, assignments, focusSessions] = await Promise.all([
    getTasks(user.id),
    supabase.from("projects").select("id, name, color").eq("user_id", user.id),
    (supabase as any).from("class_schedule").select("*, subject:subject_id(name, color)").eq("user_id", user.id),
    getExams(user.id),
    getAssignments(user.id),
    getRecentFocusSessions(user.id),
  ])

  const projects = (projectRows || []) as { id: string; name: string; color: string }[]
  const classSchedule = (scheduleRows || []) as Array<{
    id: string; day_of_week: number; start_time: string; end_time: string; room: string | null
    subject: { name: string; color: string } | null
  }>

  return (
    <CalendarPage
      initialTasks={tasks}
      projects={projects}
      classSchedule={classSchedule}
      exams={exams}
      assignments={assignments}
      focusSessions={focusSessions}
    />
  )
}
