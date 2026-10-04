import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTodayFocusMinutes, getRecentFocusSessions } from "@/lib/focus/queries"
import { getActiveSession } from "@/components/focus/focus-actions"
import { getTasks } from "@/lib/tasks/queries"
import { getProjectsForNotes } from "@/lib/notes/queries"
import { FocusWorkspace } from "@/components/focus/focus-workspace"

export default async function FocusPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const [todayMinutes, sessions, activeSession, tasks, projects] = await Promise.all([
    getTodayFocusMinutes(user.id),
    getRecentFocusSessions(user.id),
    getActiveSession(),
    getTasks(user.id),
    getProjectsForNotes(user.id),
  ])

  return (
    <FocusWorkspace
      todayMinutes={todayMinutes}
      sessions={sessions}
      tasks={tasks}
      projects={projects}
      activeSession={
        activeSession
          ? {
              id: activeSession.id,
              started_at: activeSession.started_at,
              duration_minutes: activeSession.duration_minutes,
              mode: activeSession.mode,
            }
          : null
      }
    />
  )
}
