import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTodayFocusMinutes, getRecentFocusSessions } from "@/lib/focus/queries"
import { getActiveSession } from "@/components/focus/focus-actions"
import { FocusTimer } from "@/components/focus/focus-timer"
import { FocusHistory } from "@/components/focus/focus-history"
import { PageHeader } from "@/components/ui/page-header"

export default async function FocusPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const [todayMinutes, sessions, activeSession] = await Promise.all([
    getTodayFocusMinutes(user.id),
    getRecentFocusSessions(user.id),
    getActiveSession(),
  ])

  return (
    <section className="page-section">
      <PageHeader
        title="Focus"
        subtitle={todayMinutes > 0
          ? `${todayMinutes} minutes focused today`
          : "Start a focus session to stay productive"
        }
      />

      <div className="panel-grid lg:grid-cols-2">
        <div className="flex flex-col items-center justify-center">
          <FocusTimer activeSession={activeSession} />
        </div>
        <div>
          <FocusHistory sessions={sessions} todayMinutes={todayMinutes} />
        </div>
      </div>
    </section>
  )
}