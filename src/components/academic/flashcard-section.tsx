"use client"

import { useState, useCallback, useMemo } from "react"
import { Sparkles, Play, Trash2, Layers, Loader2, FileText, CheckSquare, Square, ChevronDown, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FlashcardPlayer } from "@/components/flashcards/flashcard-player"
import { toast } from "sonner"
import type { Flashcard } from "@/lib/flashcards/types"
import type { Document } from "@/lib/documents/types"

interface Props {
  subjectId: string
  initialFlashcards: Flashcard[]
  documents: Document[]
}

export function FlashcardSection({ subjectId, initialFlashcards, documents }: Props) {
  const [flashcards, setFlashcards] = useState(initialFlashcards)
  const [view, setView] = useState<"list" | "studying">("list")
  const [isGenerating, setIsGenerating] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [generateCount, setGenerateCount] = useState(10)
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set())
  const [showOldDocs, setShowOldDocs] = useState(false)

  const dueCards = flashcards.filter(
    (c) => new Date(c.next_review) <= new Date()
  )

  const readyDocs = documents.filter((d) => d.status === "ready")
  const sortedDocs = [...readyDocs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  const cutoff = Date.now() - 24 * 60 * 60 * 1000
  const newDocs = sortedDocs.filter((d) => new Date(d.created_at).getTime() > cutoff)
  const oldDocs = sortedDocs.filter((d) => new Date(d.created_at).getTime() <= cutoff)

  const lockedDocIds = useMemo(() => {
    const ids = new Set<string>()
    for (const card of flashcards) {
      if (card.source_doc_ids) {
        for (const docId of card.source_doc_ids) {
          ids.add(docId)
        }
      }
    }
    return ids
  }, [flashcards])

  const toggleDoc = (id: string) => {
    if (lockedDocIds.has(id)) return
    setSelectedDocs((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleAll = () => {
    const unlockedDocs = readyDocs.filter((d) => !lockedDocIds.has(d.id))
    if (selectedDocs.size === unlockedDocs.length) {
      setSelectedDocs(new Set())
    } else {
      setSelectedDocs(new Set(unlockedDocs.map((d) => d.id)))
    }
  }

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    try {
      const body: Record<string, unknown> = {
        subject_id: subjectId,
        count: generateCount,
        difficulty: "medium",
      }
      if (selectedDocs.size > 0) {
        body.document_ids = Array.from(selectedDocs)
      }

      const res = await fetch("/api/ai/flashcards/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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
  }, [subjectId, generateCount, selectedDocs])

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

  const handleReset = useCallback(async () => {
    if (!confirm("Reset all flashcards? This will clear progress and unlock all files.")) return
    setIsResetting(true)
    try {
      const res = await fetch(`/api/flashcards?subjectId=${subjectId}`, { method: "PATCH" })
      const data = await res.json()
      if (data.error) {
        toast.error(data.error)
        return
      }
      // Refresh list
      const listRes = await fetch(`/api/flashcards?subjectId=${subjectId}`)
      const listData = await listRes.json()
      setFlashcards(listData.flashcards ?? [])
      toast.success("Flashcards reset. All files unlocked.")
    } catch {
      toast.error("Failed to reset flashcards")
    } finally {
      setIsResetting(false)
    }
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
            <>
              <Button
                onClick={handleReset}
                disabled={isResetting}
                variant="ghost"
                size="icon-sm"
                className="text-text-tertiary hover:text-warning"
                title="Reset all flashcards"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleDeleteAll}
                variant="ghost"
                size="icon-sm"
                className="text-text-tertiary hover:text-danger"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </>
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

        {/* Document Selection */}
        {readyDocs.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs text-text-tertiary">Study Materials</label>
            <div className="space-y-1">
              <button
                onClick={toggleAll}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-text-secondary hover:bg-border/30 transition-colors cursor-pointer text-left"
              >
                {selectedDocs.size === readyDocs.filter((d) => !lockedDocIds.has(d.id)).length ? (
                  <CheckSquare className="w-4 h-4 text-primary-light shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-text-tertiary shrink-0" />
                )}
                <span className="font-medium">Select All</span>
                <span className="text-text-tertiary ml-auto">({readyDocs.length})</span>
              </button>
              {newDocs.map((doc) => {
                const isLocked = lockedDocIds.has(doc.id)
                return (
                  <button
                    key={doc.id}
                    onClick={() => toggleDoc(doc.id)}
                    disabled={isLocked}
                    className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                      isLocked
                        ? "text-text-tertiary opacity-50 cursor-not-allowed"
                        : "text-text-secondary hover:bg-border/30"
                    }`}
                  >
                    {selectedDocs.has(doc.id) ? (
                      <CheckSquare className="w-4 h-4 text-primary-light shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-text-tertiary shrink-0" />
                    )}
                    <FileText className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                    <span className="truncate">{doc.file_name}</span>
                    {isLocked && <span className="ml-auto text-[10px] text-warning">In use</span>}
                  </button>
                )
              })}
              {oldDocs.length > 0 && (
                <div className="mt-2">
                  <button
                    onClick={() => setShowOldDocs(!showOldDocs)}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-text-tertiary hover:bg-border/30 transition-colors cursor-pointer text-left"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showOldDocs ? "rotate-180" : ""}`} />
                    <span>Previous files ({oldDocs.length})</span>
                  </button>
                  {showOldDocs && (
                    <div className="space-y-1 mt-1">
                      {oldDocs.map((doc) => {
                        const isLocked = lockedDocIds.has(doc.id)
                        return (
                          <button
                            key={doc.id}
                            onClick={() => toggleDoc(doc.id)}
                            disabled={isLocked}
                            className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                              isLocked
                                ? "text-text-tertiary opacity-50 cursor-not-allowed"
                                : "text-text-secondary hover:bg-border/30"
                            }`}
                          >
                            {selectedDocs.has(doc.id) ? (
                              <CheckSquare className="w-4 h-4 text-primary-light shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-text-tertiary shrink-0" />
                            )}
                            <FileText className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                            <span className="truncate">{doc.file_name}</span>
                            {isLocked && <span className="ml-auto text-[10px] text-warning">In use</span>}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
            <p className="text-[10px] text-text-tertiary">
              {selectedDocs.size === 0 ? "All materials will be used" : `${selectedDocs.size} file(s) selected`}
            </p>
          </div>
        )}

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