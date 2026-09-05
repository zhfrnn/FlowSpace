"use client"

import { useState } from "react"
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { QuizQuestion } from "@/lib/quiz/types"

interface Props {
  questions: QuizQuestion[]
  mode: "practice" | "exam"
  onComplete: (answers: Array<{ question_id: string; user_answer: string }>) => void
}

export function QuizPlayer({ questions, mode, onComplete }: Props) {
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [showFeedback, setShowFeedback] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const question = questions[current]
  const selectedAnswer = answers[question?.id] ?? ""
  const isCorrect = selectedAnswer.toLowerCase().trim() === question?.correct_answer.toLowerCase().trim()

  const handleSelect = (answer: string) => {
    if (isSubmitted) return
    setAnswers({ ...answers, [question.id]: answer })
    if (mode === "practice") {
      setShowFeedback(true)
    }
  }

  const handleNext = () => {
    if (current < questions.length - 1) {
      setCurrent(current + 1)
      setShowFeedback(false)
    }
  }

  const handlePrev = () => {
    if (current > 0) {
      setCurrent(current - 1)
      setShowFeedback(false)
    }
  }

  const handleSubmit = () => {
    setIsSubmitted(true)
    const answerArray = questions.map((q) => ({
      question_id: q.id,
      user_answer: answers[q.id] ?? "",
    }))
    onComplete(answerArray)
  }

  if (!question) return null

  const options: string[] = question.options
    ? typeof question.options === "string"
      ? JSON.parse(question.options)
      : question.options
    : []

  const answeredCount = Object.keys(answers).length

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          Question {current + 1} of {questions.length}
        </span>
        <span>
          {answeredCount}/{questions.length} answered
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-border/30 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary-light transition-all duration-300 rounded-full"
          style={{ width: `${((current + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="p-4 rounded-xl bg-card border border-border space-y-4">
        <div className="flex items-start gap-2">
          <span className="shrink-0 w-6 h-6 rounded-full bg-primary-light/10 text-primary-light text-xs font-medium flex items-center justify-center">
            {current + 1}
          </span>
          <p className="text-text text-sm leading-relaxed">{question.question}</p>
        </div>

        {/* Options */}
        {options.length > 0 && (
          <div className="space-y-2 ml-8">
            {options.map((option, i) => {
              const letter = String.fromCharCode(65 + i)
              const isSelected = selectedAnswer === letter || selectedAnswer === option
              const isCorrectOption = mode === "practice" && showFeedback
                ? option === question.correct_answer || letter === question.correct_answer
                : false
              const isWrong = mode === "practice" && showFeedback && isSelected && !isCorrect

              return (
                <button
                  key={i}
                  onClick={() => handleSelect(letter)}
                  disabled={isSubmitted}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg text-left text-sm transition-all cursor-pointer ${
                    isCorrectOption
                      ? "bg-success/10 border border-success/30 text-success"
                      : isWrong
                        ? "bg-danger/10 border border-danger/30 text-danger"
                        : isSelected
                          ? "bg-primary-light/10 border border-primary-light/30 text-primary-light"
                          : "bg-border/10 border border-border hover:border-border/80 text-text"
                  }`}
                >
                  <span className={`shrink-0 w-6 h-6 rounded-full text-xs font-medium flex items-center justify-center ${
                    isCorrectOption
                      ? "bg-success text-white"
                      : isWrong
                        ? "bg-danger text-white"
                        : isSelected
                          ? "bg-primary-light text-white"
                          : "bg-border/50 text-text-secondary"
                  }`}>
                    {isCorrectOption ? <CheckCircle2 className="w-3.5 h-3.5" /> : isWrong ? <XCircle className="w-3.5 h-3.5" /> : letter}
                  </span>
                  <span>{option}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Short answer input */}
        {options.length === 0 && (
          <div className="ml-8">
            <input
              type="text"
              value={selectedAnswer}
              onChange={(e) => handleSelect(e.target.value)}
              disabled={isSubmitted}
              placeholder="Type your answer..."
              className="w-full px-3 py-2 rounded-lg bg-border/10 border border-border text-text text-sm placeholder:text-text-tertiary focus:outline-none focus:border-primary-light/50"
            />
          </div>
        )}

        {/* Feedback (practice mode) */}
        {mode === "practice" && showFeedback && question.explanation && (
          <div className="ml-8 p-3 rounded-lg bg-primary-light/5 border border-primary-light/20">
            <p className="text-xs font-medium text-primary-light mb-1">
              {isCorrect ? "Correct!" : "Incorrect"}
            </p>
            <p className="text-xs text-text-secondary leading-relaxed">{question.explanation}</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          onClick={handlePrev}
          disabled={current === 0}
          variant="ghost"
          size="sm"
          className="gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous
        </Button>

        {current === questions.length - 1 ? (
          <Button
            onClick={handleSubmit}
            disabled={answeredCount < questions.length}
            variant="primary"
            size="sm"
          >
            Submit Quiz
          </Button>
        ) : (
          <Button
            onClick={handleNext}
            variant="ghost"
            size="sm"
            className="gap-1.5"
          >
            Next
            <ArrowRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
