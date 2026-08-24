import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTasks } from "@/lib/tasks/queries"
import { getExams } from "@/lib/academic/queries"
import { PlannerList } from "@/components/ai-planner/planner-list"

export default async function AiPlannerPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const [tasks, exams] = await Promise.all([
    getTasks(user.id),
    getExams(user.id),
  ])

  return (
    <PlannerList tasks={tasks} exams={exams} />
  )
}
