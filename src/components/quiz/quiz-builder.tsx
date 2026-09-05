"use client"

import { useState } from "react"
import { Loader2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import type { GenerateQuizInput } from "@/lib/quiz/types"

interface Props {
  subjectId: string
  onCreated: (quizId: string) => void
}

const QUIZ_TYPES = [
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "true_false", label: "True / False" },
  { value: "short_answer", label: "Short Answer" },
] as const

const DIFFICULTIES = ["easy", "medium", "hard"] as const
const COUNTS = [5, 10, 15, 20] as const

export function QuizBuilder({ subjectId, onCreated }: Props) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [config, setConfig] = useState<GenerateQuizInput>({
    subject_id: subjectId,
    quiz_type: "multiple_choice",
    mode: "practice",
    question_count: 10,
    difficulty: "medium",
  })

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const res = await fetch("/api/ai/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Failed to generate quiz")
        return
      }
      toast.success(`Quiz generated with ${data.question_count} questions`)
      onCreated(data.quizId)
    } catch {
      toast.error("Failed to generate quiz")
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-4 p-4 rounded-xl bg-card border border-border">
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
