"use client"

import { useState } from "react"
import { Loader2, Sparkles, FileText, CheckSquare, Square, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import type { GenerateQuizInput, Quiz, QuizQuestion } from "@/lib/quiz/types"
import type { Document } from "@/lib/documents/types"

interface Props {
  subjectId: string
  onCreated: (quiz: Quiz, questions: QuizQuestion[]) => void
  documents: Document[]
}

const QUIZ_TYPES = [
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "true_false", label: "True / False" },
  { value: "short_answer", label: "Short Answer" },
] as const

const DIFFICULTIES = ["easy", "medium", "hard"] as const
const COUNTS = [5, 10, 15, 20] as const

export function QuizBuilder({ subjectId, onCreated, documents }: Props) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set())
  const [showOldDocs, setShowOldDocs] = useState(false)
  const [config, setConfig] = useState<GenerateQuizInput>({
    subject_id: subjectId,
    quiz_type: "multiple_choice",
    mode: "practice",
    question_count: 10,
    difficulty: "medium",
  })

  const readyDocs = documents.filter((d) => d.status === "ready")
  const sortedDocs = [...readyDocs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  const cutoff = Date.now() - 24 * 60 * 60 * 1000
  const newDocs = sortedDocs.filter((d) => new Date(d.created_at).getTime() > cutoff)
  const oldDocs = sortedDocs.filter((d) => new Date(d.created_at).getTime() <= cutoff)

  const toggleDoc = (id: string) => {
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
    if (selectedDocs.size === readyDocs.length) {
      setSelectedDocs(new Set())
    } else {
      setSelectedDocs(new Set(readyDocs.map((d) => d.id)))
    }
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const body: Record<string, unknown> = { ...config }
      if (selectedDocs.size > 0) {
        body.document_ids = Array.from(selectedDocs)
      }

      const res = await fetch("/api/ai/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed to generate quiz")
        return
      }
      toast.success(`Quiz generated with ${data.questions?.length ?? 0} questions`)
      onCreated(data.quiz, data.questions ?? [])
    } catch {
      toast.error("Failed to generate quiz")
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className={`space-y-4 p-4 rounded-xl bg-card border border-border ${isGenerating ? "opacity-60 pointer-events-none" : ""}`}>
      <div className="flex items-center gap-2 text-sm font-medium text-text">
        <Sparkles className="w-4 h-4 text-primary-light" />
        Generate Quiz
      </div>

      {/* Quiz Type */}
      <div className="space-y-1.5">
        <label className="text-xs text-text-tertiary">Question Type</label>
        <div className="flex flex-wrap gap-2">
          {QUIZ_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setConfig({ ...config, quiz_type: t.value })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                config.quiz_type === t.value
                  ? "bg-primary-light text-white"
                  : "bg-border/30 text-text-secondary hover:bg-border/50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode */}
      <div className="space-y-1.5">
        <label className="text-xs text-text-tertiary">Mode</label>
        <div className="flex gap-2">
          {(["practice", "exam"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setConfig({ ...config, mode: m })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                config.mode === m
                  ? "bg-primary-light text-white"
                  : "bg-border/30 text-text-secondary hover:bg-border/50"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Count & Difficulty */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs text-text-tertiary">Questions</label>
          <div className="flex flex-wrap gap-1.5">
            {COUNTS.map((c) => (
              <button
                key={c}
                onClick={() => setConfig({ ...config, question_count: c })}
                className={`w-10 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  config.question_count === c
                    ? "bg-primary-light text-white"
                    : "bg-border/30 text-text-secondary hover:bg-border/50"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-text-tertiary">Difficulty</label>
          <div className="flex gap-1.5">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setConfig({ ...config, difficulty: d })}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  config.difficulty === d
                    ? "bg-primary-light text-white"
                    : "bg-border/30 text-text-secondary hover:bg-border/50"
                }`}
              >
                {d}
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
              {selectedDocs.size === readyDocs.length ? (
                <CheckSquare className="w-4 h-4 text-primary-light shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-text-tertiary shrink-0" />
              )}
              <span className="font-medium">Select All</span>
              <span className="text-text-tertiary ml-auto">({readyDocs.length})</span>
            </button>
            {newDocs.map((doc) => (
              <button
                key={doc.id}
                onClick={() => toggleDoc(doc.id)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-text-secondary hover:bg-border/30 transition-colors cursor-pointer text-left"
              >
                {selectedDocs.has(doc.id) ? (
                  <CheckSquare className="w-4 h-4 text-primary-light shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-text-tertiary shrink-0" />
                )}
                <FileText className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                <span className="truncate">{doc.file_name}</span>
              </button>
            ))}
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
                    {oldDocs.map((doc) => (
                      <button
                        key={doc.id}
                        onClick={() => toggleDoc(doc.id)}
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-text-secondary hover:bg-border/30 transition-colors cursor-pointer text-left"
                      >
                        {selectedDocs.has(doc.id) ? (
                          <CheckSquare className="w-4 h-4 text-primary-light shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-text-tertiary shrink-0" />
                        )}
                        <FileText className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                        <span className="truncate">{doc.file_name}</span>
                      </button>
                    ))}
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
            Generate Quiz
          </>
        )}
      </Button>
    </div>
  )
}