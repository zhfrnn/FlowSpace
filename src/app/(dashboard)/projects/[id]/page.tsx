import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getProjectById } from "@/lib/projects/queries"
import { ProjectDetailContent } from "@/components/projects/project-detail-content"

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const project = await getProjectById(id)
  if (!project) notFound()

  const { data: projectRows } = await supabase
    .from("projects")
    .select("id, name, color")
    .eq("user_id", user.id)

  const projects = (projectRows || []) as { id: string; name: string; color: string }[]

  return (
    <ProjectDetailContent
      projectId={id}
      initialData={project}
      projects={projects}
    />
  )
}
