import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getProjects } from "@/lib/projects/queries"
import { ProjectList } from "@/components/projects/project-list"

export default async function ProjectsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const projects = await getProjects(user.id)

  return (
    <ProjectList projects={projects} />
  )
}
