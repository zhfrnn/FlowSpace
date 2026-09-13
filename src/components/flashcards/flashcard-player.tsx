"use client"

import { useState, useCallback, useEffect } from "react"
import { Loader2, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import type { Flashcard } from "@/lib/flashcards/types"

interface Props {
  initialCards: Flashcard[]
  onReviewed: () => void
  subjectName?: string
  onBack?: () => void
}

const QUALITY_LABELS = [
  { value: 1, label: "Again", color: "bg-danger text-white" },
  { value: 2, label: "Hard", color: "bg-warning text-white" },
  { value: 3, label: "Good", color: "bg-primary-light text-white" },
  { value: 4, label: "Easy", color: "bg-success text-white" },
  { value: 5, label: "Perfect", color: "bg-success text-white" },
]

export function FlashcardPlayer({ initialCards, onReviewed, subjectName, onBack }: Props) {
  const [cards, setCards] = useState(initialCards)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [isRating, setIsRating] = useState(false)
  const [isDone, setIsDone] = useState(false)

  const card = cards[currentIndex]

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev)
  }, [])

  const handleRate = useCallback(async (quality: number) => {
    if (!card) return
    setIsRating(true)

    try {
      const res = await fetch(`/api/flashcards/${card.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      })
      const data = await res.json()

      if (data.error) {
        toast.error(data.error)
        return
      }

      const remaining = cards.filter((_, i) => i !== currentIndex)
      setCards(remaining)

      if (remaining.length === 0) {
        setIsDone(true)
        onReviewed()
      } else {
        setCurrentIndex(Math.min(currentIndex, remaining.length - 1))
        setIsFlipped(false)
      }
    } catch {
      toast.error("Failed to save review")
    } finally {
      setIsRating(false)
    }
  }, [card, cards, currentIndex, onReviewed])

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev < cards.length - 1) {
        setIsFlipped(false)
        return prev + 1
      }
      return prev
    })
  }, [cards.length])

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev > 0) {
        setIsFlipped(false)
        return prev - 1
      }
      return prev
    })
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isRating) return

      if (e.code === "Space") {
        e.preventDefault()
        handleFlip()
      } else if (e.code === "ArrowLeft" && !isFlipped) {
        handlePrev()
      } else if (e.code === "ArrowRight" && !isFlipped) {
        handleNext()
      } else if (isFlipped) {
        const num = parseInt(e.key)
        if (num >= 1 && num <= 5) {
          handleRate(num)
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleFlip, handleNext, handlePrev, handleRate, isFlipped, isRating])

  if (cards.length === 0 || isDone) {
    return (
      <div className="text-center py-12 space-y-3">
        <div className="text-4xl">🎉</div>
        <p className="text-sm font-medium text-text">All done for today!</p>
        <p className="text-xs text-text-tertiary">
          Come back tomorrow for more reviews.
        </p>
        <Button onClick={onReviewed} variant="secondary" size="sm" className="gap-1.5">
          <RotateCcw className="w-4 h-4" />
          Back to Flashcards
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Back button + subject context */}
      {onBack && (
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-text-tertiary hover:text-text transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          {subjectName || "Back to Flashcards"}
        </button>
      )}

      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>Card {currentIndex + 1} of {cards.length}</span>
        <span>{cards.length} remaining</span>
      </div>

      <div className="h-1.5 bg-border/30 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary-light transition-all duration-300 rounded-full"
          style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
        />
      </div>

      {/* Card */}
      <div
        onClick={handleFlip}
        className="relative min-h-[200px] sm:min-h-[250px] cursor-pointer perspective-1000"
      >
        <div
          className={`absolute inset-0 rounded-xl border transition-all duration-500 transform-style-3d ${
            isFlipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front */}
          <div className={`absolute inset-0 rounded-xl bg-card border border-border p-6 flex flex-col items-center justify-center backface-hidden ${
            isFlipped ? "invisible" : ""
          }`}>
            <p className="text-text text-sm sm:text-base text-center leading-relaxed">
              {card.front}
            </p>
            <p className="text-xs text-text-tertiary mt-4">Tap to reveal answer</p>
          </div>

          {/* Back */}
          <div className={`absolute inset-0 rounded-xl bg-primary-light/5 border border-primary-light/20 p-6 flex flex-col items-center justify-center backface-hidden rotate-y-180 ${
            isFlipped ? "" : "invisible"
          }`}>
            <p className="text-text text-sm sm:text-base text-center leading-relaxed">
              {card.back}
            </p>
          </div>
        </div>
      </div>

      {/* Rating buttons with fade-in */}
      <div className={`space-y-2 transition-all duration-200 ${isFlipped ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
        <p className="text-xs text-text-tertiary text-center">How well did you know this?</p>
        <div className="grid grid-cols-5 gap-1.5">
          {QUALITY_LABELS.map((q) => (
            <button
              key={q.value}
              onClick={() => handleRate(q.value)}
              disabled={isRating}
              className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${q.color}`}
            >
              {isRating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" />
              ) : (
                q.label
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation (visible when not flipped) */}
      {!isFlipped && (
        <div className="flex items-center justify-between">
          <Button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            variant="ghost"
            size="sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            onClick={handleFlip}
            variant="primary"
            size="sm"
          >
            Show Answer
          </Button>
          <Button
            onClick={handleNext}
            disabled={currentIndex === cards.length - 1}
            variant="ghost"
            size="sm"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
