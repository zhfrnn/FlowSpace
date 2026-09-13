"use client"

import { useState, useMemo } from "react"
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { isShortAnswerCorrect } from "@/lib/quiz/compare"
import { getCorrectAnswerText, parseOptions } from "@/lib/quiz/utils"
import type { QuizQuestion } from "@/lib/quiz/types"

interface Props {
  questions: QuizQuestion[]
  mode: "practice" | "exam"
  onComplete: (answers: Array<{ question_id: string; user_answer: string }>) => void
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function QuizPlayer({ questions, mode, onComplete }: Props) {
  const [shuffled] = useState(() => shuffleArray(questions))
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [showFeedback, setShowFeedback] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [shortAnswerChecked, setShortAnswerChecked] = useState(false)

  const question = shuffled[current]
  const selectedAnswer = answers[question?.id] ?? ""

  const options = parseOptions(question?.options ?? null)
  const correctText = question ? getCorrectAnswerText(question.correct_answer, options) : ""
  const isShortAnswer = options.length === 0
  const isCorrect = question
    ? isShortAnswer
      ? isShortAnswerCorrect(selectedAnswer, correctText)
      : selectedAnswer.toLowerCase().trim() === correctText.toLowerCase().trim()
    : false

  const handleSelect = (answer: string) => {
    if (isSubmitted) return
    setAnswers({ ...answers, [question.id]: answer })
    setShortAnswerChecked(false)
    if (mode === "practice" && !isShortAnswer) {
      setShowFeedback(true)
    }
  }

  const handleCheckShortAnswer = () => {
    if (!selectedAnswer.trim()) return
    setShortAnswerChecked(true)
    setShowFeedback(true)
  }

  const handleNext = () => {
    if (current < shuffled.length - 1) {
      setCurrent(current + 1)
      setShowFeedback(false)
      setShortAnswerChecked(false)
    }
  }

  const handlePrev = () => {
    if (current > 0) {
      setCurrent(current - 1)
      setShowFeedback(false)
      setShortAnswerChecked(false)
    }
  }

  const handleJumpTo = (index: number) => {
    setCurrent(index)
    setShowFeedback(false)
    setShortAnswerChecked(false)
  }

  const handleSubmit = () => {
    setIsSubmitted(true)
    const answerArray = shuffled.map((q) => ({
      question_id: q.id,
      user_answer: answers[q.id] ?? "",
    }))
    onComplete(answerArray)
  }

  if (!question) return null

  const answeredCount = Object.keys(answers).length

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          Question {current + 1} of {shuffled.length}
        </span>
        <span>
          {answeredCount}/{shuffled.length} answered
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-border/30 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary-light transition-all duration-300 rounded-full"
          style={{ width: `${((current + 1) / shuffled.length) * 100}%` }}
        />
      </div>

      {/* Question navigation grid */}
      <div className="flex flex-wrap gap-1.5 justify-center py-1">
        {shuffled.map((q, i) => {
          const isAnswered = !!answers[q.id]
          const isCurrent = i === current
          return (
            <button
              key={q.id}
              onClick={() => handleJumpTo(i)}
              className={`w-7 h-7 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                isCurrent
                  ? "bg-primary-light text-white ring-2 ring-primary-light/30"
                  : isAnswered
                    ? "bg-success/20 text-success"
                    : "bg-border/30 text-text-tertiary hover:bg-border/50"
              }`}
            >
              {i + 1}
            </button>
          )
        })}
      </div>

      {/* Question */}
      <div className="p-4 rounded-xl bg-card border border-border space-y-4">
        <div className="flex items-start gap-2">
          <span className="shrink-0 w-6 h-6 rounded-full bg-primary-light/10 text-primary-light text-xs font-medium flex items-center justify-center">
            {current + 1}
          </span>
          <p className="text-text text-sm leading-relaxed">{question.question}</p>
        </div>

        {/* Options (MC / TF) */}
        {options.length > 0 && (
          <div className="space-y-2">
            {options.map((option, i) => {
              const letter = String.fromCharCode(65 + i)
              const isSelected = selectedAnswer === option || selectedAnswer === letter
              const isCorrectOption = mode === "practice" && showFeedback
                ? option === correctText || letter === question.correct_answer
                : false
              const isWrong = mode === "practice" && showFeedback && isSelected && !isCorrect

              return (
                <button
                  key={i}
                  onClick={() => handleSelect(option)}
                  disabled={isSubmitted}
                  className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-left text-sm transition-all cursor-pointer ${
                    isCorrectOption
                      ? "bg-success/10 border border-success/30 text-success"
                      : isWrong
                        ? "bg-danger/10 border border-danger/30 text-danger"
                        : isSelected
                          ? "bg-primary-light/10 border border-primary-light/30 text-primary-light"
                          : "bg-border/10 border border-border hover:border-border/80 text-text"
                  }`}
                >
                  <span className={`shrink-0 w-5 h-5 rounded-full text-[11px] font-medium flex items-center justify-center ${
                    isCorrectOption
                      ? "bg-success text-white"
                      : isWrong
                        ? "bg-danger text-white"
                        : isSelected
                          ? "bg-primary-light text-white"
                          : "bg-border/50 text-text-secondary"
                  }`}>
                    {isCorrectOption ? <CheckCircle2 className="w-3 h-3" /> : isWrong ? <XCircle className="w-3 h-3" /> : letter}
                  </span>
                  <span>{option}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Short answer input */}
        {isShortAnswer && (
          <div className="space-y-2">
            <input
              type="text"
              value={selectedAnswer}
              onChange={(e) => handleSelect(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && mode === "practice") handleCheckShortAnswer() }}
              disabled={isSubmitted}
              placeholder="Type your answer..."
              className="w-full px-3 py-2 rounded-lg bg-border/10 border border-border text-text text-sm placeholder:text-text-tertiary focus:outline-none focus:border-primary-light/50"
            />
            {mode === "practice" && !shortAnswerChecked && !isSubmitted && (
              <Button
                onClick={handleCheckShortAnswer}
                disabled={!selectedAnswer.trim()}
                variant="primary"
                size="sm"
                className="gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Check Answer
              </Button>
            )}
          </div>
        )}

        {/* Feedback (practice mode) */}
        {mode === "practice" && showFeedback && (
          <div className={`p-4 rounded-xl border-2 transition-all ${
            isCorrect
              ? "bg-success/5 border-success/30"
              : "bg-danger/5 border-danger/30"
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {isCorrect ? (
                <>
                  <div className="w-7 h-7 rounded-full bg-success flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-success">Correct!</span>
                </>
              ) : (
                <>
                  <div className="w-7 h-7 rounded-full bg-danger flex items-center justify-center">
                    <XCircle className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-danger">Incorrect</span>
                </>
              )}
            </div>
            {!isCorrect && (
              <div className="mb-2 space-y-1">
                <p className="text-xs text-danger">
                  Your answer: <span className="font-medium">{selectedAnswer || "(no answer)"}</span>
                </p>
                <p className="text-xs text-success">
                  Correct answer: <span className="font-medium">{correctText}</span>
                </p>
              </div>
            )}
            {question.explanation && (
              <p className="text-xs text-text-secondary leading-relaxed mt-2 pt-2 border-t border-border/30">
                {question.explanation}
              </p>
            )}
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

        {current === shuffled.length - 1 ? (
          <Button
            onClick={handleSubmit}
            disabled={answeredCount < shuffled.length}
            variant="primary"
            size="sm"
          >
            Submit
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
