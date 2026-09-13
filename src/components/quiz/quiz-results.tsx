"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, XCircle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getCorrectAnswerText, parseOptions } from "@/lib/quiz/utils"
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
  const [animatedPercent, setAnimatedPercent] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPercent(percentage), 100)
    return () => clearTimeout(timer)
  }, [percentage])

  const getGrade = () => {
    if (percentage >= 90) return { label: "Excellent!", color: "text-success" }
    if (percentage >= 70) return { label: "Good", color: "text-primary-light" }
    if (percentage >= 50) return { label: "Fair", color: "text-warning" }
    return { label: "Needs Practice", color: "text-danger" }
  }

  const grade = getGrade()

  const radius = 44
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedPercent / 100) * circumference

  return (
    <div className="space-y-6">
      {/* Score Ring */}
      <div className="text-center space-y-3">
        <div className="relative inline-flex items-center justify-center">
          <svg width="100" height="100" viewBox="0 0 100 100" className="transform -rotate-90">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-border/30"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="text-primary-light transition-all duration-1000 ease-out"
            />
          </svg>
          <span className="absolute text-2xl font-bold text-text">{percentage}%</span>
        </div>
        <p className={`text-sm font-semibold ${grade.color}`}>{grade.label}</p>
        <p className="text-xs text-text-tertiary">
          {score} of {questions.length} correct
        </p>
      </div>

      {/* Stats bar */}
      <div className="flex gap-2 text-xs">
        <div className="flex-1 p-2 rounded-lg bg-success/10 text-center">
          <p className="font-semibold text-success">{score}</p>
          <p className="text-text-tertiary">Correct</p>
        </div>
        <div className="flex-1 p-2 rounded-lg bg-danger/10 text-center">
          <p className="font-semibold text-danger">{questions.length - score}</p>
          <p className="text-text-tertiary">Incorrect</p>
        </div>
      </div>

      {/* Review */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-text">Review Answers</p>
        {questions.map((q, i) => {
          const answer = answers.find((a) => a.question_id === q.id)
          const isCorrect = answer?.is_correct
          const options = parseOptions(q.options)
          const correctText = getCorrectAnswerText(q.correct_answer, options)
          const userAnswer = answer?.user_answer || "(no answer)"

          return (
            <div
              key={q.id}
              className={`p-3 rounded-xl border-2 transition-all ${
                isCorrect
                  ? "bg-success/5 border-success/20"
                  : "bg-danger/5 border-danger/20"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                  isCorrect ? "bg-success" : "bg-danger"
                }`}>
                  {isCorrect ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-white" />
                  )}
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <p className="text-xs font-medium text-text leading-relaxed">
                    <span className="text-text-tertiary">Q{i + 1}.</span> {q.question}
                  </p>
                  <div className="text-xs space-y-0.5">
                    <p className={isCorrect ? "text-success" : "text-danger"}>
                      Your answer: <span className="font-medium">{userAnswer}</span>
                    </p>
                    {!isCorrect && (
                      <p className="text-success">
                        Correct answer: <span className="font-medium">{correctText}</span>
                      </p>
                    )}
                  </div>
                  {q.explanation && (
                    <p className="text-xs text-text-tertiary mt-1 pt-1 border-t border-border/30">
                      {q.explanation}
                    </p>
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
          Back
        </Button>
        <Button onClick={onRetry} variant="primary" size="sm" className="flex-1 gap-1.5">
          <RotateCcw className="w-4 h-4" />
          Try Again
        </Button>
      </div>
    </div>
  )
}
