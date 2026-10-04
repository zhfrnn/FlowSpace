import { redirect, notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getAcademicSummary } from "@/lib/academic/queries"
import { getDocumentsBySubject } from "@/lib/documents/queries"
import { getQuizzesBySubject } from "@/lib/quiz/actions"
import { getFlashcardsBySubject } from "@/lib/flashcards/actions"
import { SubjectDetail } from "@/components/academic/subject-detail"

export default async function SubjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { id } = await params
  const { tab } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const summary = await getAcademicSummary(user.id)

  const subject = summary.subjects.find((s) => s.id === id)
  if (!subject) notFound()

  const documents = await getDocumentsBySubject(user.id, id)
  const quizzes = await getQuizzesBySubject(id)
  const flashcards = await getFlashcardsBySubject(id)

  return (
    <SubjectDetail
      subject={subject}
      summary={summary}
      initialDocuments={documents}
      initialQuizzes={quizzes}
      initialFlashcards={flashcards}
      initialTab={tab}
    />
  )
}
