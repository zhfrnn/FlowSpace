import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTasks } from "@/lib/tasks/queries"
import { PlannerList } from "@/components/ai-planner/planner-list"

export default async function AiPlannerPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const tasks = await getTasks(user.id)

  return (
    <PlannerList tasks={tasks} />
  )
}
