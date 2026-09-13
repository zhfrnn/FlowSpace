"use client"

import { useState, useCallback } from "react"
import { Sparkles, Play, Trash2, Trophy } from "lucide-react"
import { motion, AnimatePresence, type Transition } from "framer-motion"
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

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const },
}

export function QuizSection({ subjectId, initialQuizzes, documents }: Props) {
  const [quizzes, setQuizzes] = useState(initialQuizzes)
  const [view, setView] = useState<View>("list")
  const [activeQuiz, setActiveQuiz] = useState<{ quiz: Quiz; questions: QuizQuestion[] } | null>(null)
  const [results, setResults] = useState<{ answers: QuizAnswer[]; questions: QuizQuestion[] } | null>(null)
  const [showBuilder, setShowBuilder] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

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

    const scoredAnswers: QuizAnswer[] = data.scored_answers ?? answers.map((a) => ({
      ...a,
      is_correct: false,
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
    setDeleteId(null)
  }, [])

  return (
    <div className="space-y-4">
      <AnimatePresence mode="wait">
        {view === "playing" && activeQuiz && (
          <motion.div key="player" {...fadeIn}>
            <QuizPlayer
              questions={activeQuiz.questions}
              mode={activeQuiz.quiz.mode}
              onComplete={handleComplete}
            />
          </motion.div>
        )}

        {view === "results" && results && (
          <motion.div key="results" {...fadeIn}>
            <QuizResults
              questions={results.questions}
              answers={results.answers}
              onRetry={handleRetry}
              onBack={() => { setView("list"); setActiveQuiz(null); setResults(null) }}
            />
          </motion.div>
        )}

        {view === "list" && (
          <motion.div key="list" {...fadeIn} className="space-y-4">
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
            <AnimatePresence>
              {showBuilder && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <QuizBuilder subjectId={subjectId} onCreated={handleCreated} documents={documents} />
                </motion.div>
              )}
            </AnimatePresence>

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
                      onClick={() => setDeleteId(quiz.id)}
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation dialog */}
      <AnimatePresence>
        {deleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setDeleteId(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xs mx-4 p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-sm text-text mb-4">Delete this quiz?</p>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setDeleteId(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-text-tertiary hover:text-text hover:bg-border/20 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteId)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-danger hover:bg-danger/90 transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
