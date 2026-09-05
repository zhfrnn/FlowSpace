"use client"

import { CheckCircle2, XCircle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { QuizQuestion, QuizAnswer } from "@/lib/quiz/types"

interface Props {
  questions: QuizQuestion[]
  answers: QuizAnswer[]
  onRetry: () => void
  onBack: () => void
}

export function QuizResults({ questions, answers, onRetry, onBack }: Props) {
  const score = answers.filter((a) => a.is_correct).length
  const percentage = Math.round((score / questions.length) * 100)

  const getGrade = () => {
    if (percentage >= 90) return { label: "Excellent", color: "text-success" }
    if (percentage >= 70) return { label: "Good", color: "text-primary-light" }
    if (percentage >= 50) return { label: "Fair", color: "text-warning" }
    return { label: "Needs Practice", color: "text-danger" }
  }

  const grade = getGrade()

  return (
    <div className="space-y-6">
      {/* Score */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-card border-4 border-primary-light/20">
          <span className="text-2xl font-bold text-text">{percentage}%</span>
        </div>
        <p className={`text-sm font-medium ${grade.color}`}>{grade.label}</p>
        <p className="text-xs text-text-tertiary">
          {score} of {questions.length} correct
        </p>
      </div>

      {/* Review */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-text">Review Answers</p>
        {questions.map((q, i) => {
          const answer = answers.find((a) => a.question_id === q.id)
          const isCorrect = answer?.is_correct

          return (
            <div
              key={q.id}
              className={`p-3 rounded-lg border ${
                isCorrect
                  ? "bg-success/5 border-success/20"
                  : "bg-danger/5 border-danger/20"
              }`}
            >
              <div className="flex items-start gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-text leading-relaxed">{q.question}</p>
                  {!isCorrect && (
                    <div className="text-xs space-y-0.5">
                      <p className="text-danger">
                        Your answer: {answer?.user_answer || "(no answer)"}
                      </p>
                      <p className="text-success">Correct: {q.correct_answer}</p>
                    </div>
                  )}
                  {q.explanation && (
                    <p className="text-xs text-text-tertiary mt-1">{q.explanation}</p>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button onClick={onBack} variant="secondary" size="sm" className="flex-1">
          Back to Quiz List
        </Button>
        <Button onClick={onRetry} variant="primary" size="sm" className="flex-1 gap-1.5">
          <RotateCcw className="w-4 h-4" />
          Try Again
        </Button>
      </div>
    </div>
  )
}
