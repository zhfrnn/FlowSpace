"use client"

import { useState, useCallback } from "react"
import { Sparkles, Play, Trash2, Layers, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FlashcardPlayer } from "@/components/flashcards/flashcard-player"
import { toast } from "sonner"
import type { Flashcard } from "@/lib/flashcards/types"

interface Props {
  subjectId: string
  initialFlashcards: Flashcard[]
}

export function FlashcardSection({ subjectId, initialFlashcards }: Props) {
  const [flashcards, setFlashcards] = useState(initialFlashcards)
  const [view, setView] = useState<"list" | "studying">("list")
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateCount, setGenerateCount] = useState(10)

  const dueCards = flashcards.filter(
    (c) => new Date(c.next_review) <= new Date()
  )

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    try {
      const res = await fetch("/api/ai/flashcards/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject_id: subjectId, count: generateCount, difficulty: "medium" }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed to generate flashcards")
        return
      }
      toast.success(`Generated ${data.count} flashcards`)
      // Refresh list
      const listRes = await fetch(`/api/flashcards?subjectId=${subjectId}`)
      const listData = await listRes.json()
      setFlashcards(listData.flashcards ?? [])
    } catch {
      toast.error("Failed to generate flashcards")
    } finally {
      setIsGenerating(false)
    }
  }, [subjectId, generateCount])

  const handleDeleteAll = useCallback(async () => {
    if (!confirm("Delete all flashcards for this subject?")) return
    const res = await fetch(`/api/flashcards?subjectId=${subjectId}`, { method: "DELETE" })
    const data = await res.json()
    if (data.error) {
      toast.error(data.error)
      return
    }
    setFlashcards([])
    toast.success("All flashcards deleted")
  }, [subjectId])

  const handleReviewed = useCallback(async () => {
    setView("list")
    const res = await fetch(`/api/flashcards?subjectId=${subjectId}`)
    const data = await res.json()
    setFlashcards(data.flashcards ?? [])
  }, [subjectId])

  if (view === "studying" && dueCards.length > 0) {
    return (
      <FlashcardPlayer
        initialCards={dueCards}
        onReviewed={handleReviewed}
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-primary-light" />
          <h3 className="text-sm font-medium text-text">Flashcards</h3>
          <span className="text-xs text-text-tertiary">({flashcards.length})</span>
        </div>
        <div className="flex gap-1.5">
          {flashcards.length > 0 && (
            <Button
              onClick={handleDeleteAll}
              variant="ghost"
              size="icon-sm"
              className="text-text-tertiary hover:text-danger"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-lg bg-card border border-border text-center">
          <p className="text-lg font-semibold text-text">{flashcards.length}</p>
          <p className="text-xs text-text-tertiary">Total</p>
        </div>
        <div className="p-3 rounded-lg bg-card border border-border text-center">
          <p className="text-lg font-semibold text-primary-light">{dueCards.length}</p>
          <p className="text-xs text-text-tertiary">Due Today</p>
        </div>
        <div className="p-3 rounded-lg bg-card border border-border text-center">
          <p className="text-lg font-semibold text-text">
            {flashcards.length - dueCards.length}
          </p>
          <p className="text-xs text-text-tertiary">Mastered</p>
        </div>
      </div>

      {/* Actions */}
      {dueCards.length > 0 && (
        <Button
          onClick={() => setView("studying")}
          variant="primary"
          size="sm"
          className="w-full gap-2"
        >
          <Play className="w-4 h-4" />
          Study {dueCards.length} Due Card(s)
        </Button>
      )}

      {/* Generate */}
      <div className="p-4 rounded-xl bg-card border border-border space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-text">
          <Sparkles className="w-4 h-4 text-primary-light" />
          Generate Cards
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 space-y-1">
            <label className="text-xs text-text-tertiary">Number of cards</label>
            <div className="flex gap-1.5">
              {[5, 10, 15, 20].map((n) => (
                <button
                  key={n}
                  onClick={() => setGenerateCount(n)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    generateCount === n
                      ? "bg-primary-light text-white"
                      : "bg-border/30 text-text-secondary hover:bg-border/50"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isGenerating}
          variant="primary"
          size="sm"
          className="w-full gap-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate Cards
            </>
          )}
        </Button>
      </div>

      {/* All cards list */}
      {flashcards.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-text-tertiary">All Cards</p>
          {flashcards.slice(0, 10).map((card) => (
            <div
              key={card.id}
              className="p-3 rounded-lg bg-card border border-border"
            >
              <p className="text-xs text-text line-clamp-1">{card.front}</p>
              <p className="text-xs text-text-tertiary mt-1">
                Due: {new Date(card.next_review).toLocaleDateString()}
              </p>
            </div>
          ))}
          {flashcards.length > 10 && (
            <p className="text-xs text-text-tertiary text-center">
              + {flashcards.length - 10} more cards
            </p>
          )}
        </div>
      )}
    </div>
  )
}
