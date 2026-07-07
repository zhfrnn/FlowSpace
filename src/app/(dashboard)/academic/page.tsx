import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getAcademicSummary } from "@/lib/academic/queries"
import { AcademicPage } from "@/components/academic/academic-page"

export default async function AcademicRoute() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const summary = await getAcademicSummary(user.id)

  return <AcademicPage initialData={summary} />
}
