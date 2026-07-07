import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTasks } from "@/lib/tasks/queries"
import { TaskList } from "@/components/tasks/task-list"

/**
 * Tasks Page — Server Component.
 * 
 * ALUR:
 * 1. Dapatkan user session
 * 2. Fetch semua task milik user dari Supabase
 * 3. Fetch semua project milik user (untuk badge + dropdown)
 * 4. Kirim data sebagai props ke TaskList (Client Component)
 * 
 * KENAPA SERVER COMPONENT?
 * Data fetching dilakukan di server, mengurangi JS yang dikirim
 * ke browser. TaskList hanya perlu render + interaktivitas.
 */
export default async function TasksPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const [tasks, { data: projectRows }] = await Promise.all([
    getTasks(user.id),
    supabase.from("projects").select("id, name, color").eq("user_id", user.id),
  ])

  const projects = (projectRows || []) as { id: string; name: string; color: string }[]

  return (
    <TaskList initialTasks={tasks} projects={projects} />
  )
}
