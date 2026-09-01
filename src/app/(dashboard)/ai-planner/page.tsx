import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTasks } from "@/lib/tasks/queries"
import { getExams, getAssignments, getStudyGoals } from "@/lib/academic/queries"
import { PlannerList } from "@/components/ai-planner/planner-list"

export default async function AiPlannerPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const [tasks, exams, assignments, studyGoals] = await Promise.all([
    getTasks(user.id),
    getExams(user.id),
    getAssignments(user.id),
    getStudyGoals(user.id),
  ])

  return (
    <PlannerList tasks={tasks} exams={exams} assignments={assignments} studyGoals={studyGoals} />
  )
}
