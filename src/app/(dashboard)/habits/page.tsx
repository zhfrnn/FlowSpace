import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getHabits } from "@/lib/habits/queries"
import { HabitList } from "@/components/habits/habit-list"

export default async function HabitsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const habits = await getHabits(user.id)

  return (
    <HabitList habits={habits} />
  )
}
