"use client"

import { useState, useCallback } from "react"
import { Sparkles, Play, Trash2, Trophy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QuizBuilder } from "@/components/quiz/quiz-builder"
import { QuizPlayer } from "@/components/quiz/quiz-player"
import { QuizResults } from "@/components/quiz/quiz-results"
import { toast } from "sonner"
import type { Quiz, QuizQuestion, QuizAnswer } from "@/lib/quiz/types"
import type { Document } from "@/lib/documents/types"

interface Props {
  subjectId: string
  initialQuizzes: Quiz[]
  documents: Document[]
}

type View = "list" | "playing" | "results"

export function QuizSection({ subjectId, initialQuizzes, documents }: Props) {
  const [quizzes, setQuizzes] = useState(initialQuizzes)
  const [view, setView] = useState<View>("list")
  const [activeQuiz, setActiveQuiz] = useState<{ quiz: Quiz; questions: QuizQuestion[] } | null>(null)
  const [results, setResults] = useState<{ answers: QuizAnswer[]; questions: QuizQuestion[] } | null>(null)
  const [showBuilder, setShowBuilder] = useState(false)

  const handleCreated = useCallback(async (quizId: string) => {
    const res = await fetch(`/api/quizzes/${quizId}`)
    const data = await res.json()
    if (data.quiz) {
      setActiveQuiz(data)
      setView("playing")
      setShowBuilder(false)
      setQuizzes((prev) => [data.quiz, ...prev.filter((q) => q.id !== quizId)])
    }
  }, [])

  const handleComplete = useCallback(async (answers: Array<{ question_id: string; user_answer: string }>) => {
    if (!activeQuiz) return

    const res = await fetch(`/api/quizzes/${activeQuiz.quiz.id}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    })
    const data = await res.json()

    if (data.error) {
      toast.error(data.error)
      return
    }

    const scoredAnswers: QuizAnswer[] = answers.map((a) => ({
      ...a,
      is_correct: data.scored_answers?.find(
        (sa: { question_id: string; is_correct: boolean }) => sa.question_id === a.question_id
      )?.is_correct ?? false,
    }))

    setResults({ answers: scoredAnswers, questions: activeQuiz.questions })
    setView("results")
  }, [activeQuiz])

  const handleRetry = useCallback(() => {
    if (activeQuiz) setView("playing")
  }, [activeQuiz])

  const handleDelete = useCallback(async (quizId: string) => {
    const res = await fetch(`/api/quizzes/${quizId}`, { method: "DELETE" })
    const data = await res.json()
    if (data.error) {
      toast.error(data.error)
      return
    }
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId))
    toast.success("Quiz deleted")
  }, [])

  if (view === "playing" && activeQuiz) {
    return (
      <QuizPlayer
        questions={activeQuiz.questions}
        mode={activeQuiz.quiz.mode}
        onComplete={handleComplete}
      />
    )
  }

  if (view === "results" && results) {
    return (
      <QuizResults
        questions={results.questions}
        answers={results.answers}
        onRetry={handleRetry}
        onBack={() => { setView("list"); setActiveQuiz(null); setResults(null) }}
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-primary-light" />
          <h3 className="text-sm font-medium text-text">Quizzes</h3>
          <span className="text-xs text-text-tertiary">({quizzes.length})</span>
        </div>
        <Button
          onClick={() => setShowBuilder(!showBuilder)}
          variant="primary"
          size="sm"
          className="gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Generate
        </Button>
      </div>

      {/* Builder */}
      {showBuilder && (
        <QuizBuilder subjectId={subjectId} onCreated={handleCreated} documents={documents} />
      )}

      {/* Quiz list */}
      {quizzes.length === 0 && !showBuilder ? (
        <div className="text-center py-8 text-text-tertiary text-sm">
          No quizzes yet. Generate one from your study materials.
        </div>
      ) : (
        <div className="space-y-2">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text truncate">{quiz.title}</p>
                <p className="text-xs text-text-tertiary">
                  {quiz.question_count} questions · {quiz.difficulty}
                </p>
              </div>
              <Button
                onClick={async () => {
                  const res = await fetch(`/api/quizzes/${quiz.id}`)
                  const data = await res.json()
                  if (data.quiz) {
                    setActiveQuiz(data)
                    setView("playing")
                  }
                }}
                variant="ghost"
                size="icon-sm"
              >
                <Play className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => handleDelete(quiz.id)}
                variant="ghost"
                size="icon-sm"
                className="text-text-tertiary hover:text-danger"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
