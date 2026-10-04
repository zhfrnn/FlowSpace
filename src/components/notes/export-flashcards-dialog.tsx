"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2, ExternalLink, Layers } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { useGenerateFlashcardsFromText } from "@/lib/query/hooks"
import { createClient } from "@/lib/supabase/client"

interface SubjectOption {
  id: string
  name: string
}

interface ExportFlashcardsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Teks sumber (isi note / gabungan semua note) */
  text: string
  /** Label sumber untuk deskripsi, mis. "1 note" atau "24 notes" */
  sourceLabel: string
}

const COUNT_OPTIONS = ["5", "10", "15", "20"]

export function ExportFlashcardsDialog({
  open,
  onOpenChange,
  text,
  sourceLabel,
}: ExportFlashcardsDialogProps) {
  const router = useRouter()
  const [subjects, setSubjects] = useState<SubjectOption[]>([])
  const [subjectId, setSubjectId] = useState("")
  const [count, setCount] = useState("10")
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ count: number; subject_id: string } | null>(null)
  const generateMutation = useGenerateFlashcardsFromText()

  // Fetch subjects saat dibuka
  useEffect(() => {
    if (!open) return
    setError(null)
    setResult(null)
    setSubjectId("")
    let cancelled = false
    const supabase = createClient()
    supabase
      .from("subjects")
      .select("id, name")
      .order("name", { ascending: true })
      .limit(50)
      .then(({ data }) => {
        if (cancelled) return
        const list = (data as SubjectOption[] | null) ?? []
        setSubjects(list)
        if (list.length > 0) setSubjectId(list[0].id)
      })
    return () => {
      cancelled = true
    }
  }, [open])

  const handleGenerate = () => {
    if (!subjectId) {
      setError("Pick a subject first.")
      return
    }
    setError(null)
    generateMutation.mutate(
      { subject_id: subjectId, text, count: Number(count) },
      {
        onSuccess: (data) => setResult(data),
        onError: (err) => setError(err instanceof Error ? err.message : "Generation failed"),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export to Flashcards</DialogTitle>
          <DialogDescription>
            Generate flashcards from {sourceLabel}. Cards are saved to the subject you pick.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-success/30 bg-success/10 p-4 flex items-start gap-3">
              <Layers className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-text">
                  {result.count} flashcards created
                </p>
                <p className="text-xs text-text-secondary mt-0.5">
                  Study them from the Flashcards tab of that subject.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Done
              </Button>
              <Button
                variant="primary"
                className="gap-2"
                onClick={() => {
                  onOpenChange(false)
                  router.push(`/academic/${result.subject_id}?tab=flashcards`)
                }}
              >
                <ExternalLink className="w-4 h-4" />
                Open in Subject
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {subjects.length === 0 ? (
              <p className="text-xs text-text-secondary bg-border/20 px-3 py-2 rounded-lg">
                No subjects yet. Create a subject in Academic first.
              </p>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Select
                    value={subjectId}
                    onChange={setSubjectId}
                    options={subjects.map((s) => ({ value: s.id, label: s.name }))}
                    className="flex h-11 w-full rounded-xl bg-card border border-border px-4 text-sm text-text focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Card count</Label>
                  <Select
                    value={count}
                    onChange={setCount}
                    options={COUNT_OPTIONS.map((c) => ({ value: c, label: `${c} cards` }))}
                    className="flex h-11 w-full rounded-xl bg-card border border-border px-4 text-sm text-text focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
                  />
                </div>
              </>
            )}

            {error && (
              <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg">{error}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleGenerate}
                disabled={generateMutation.isPending || !subjectId}
                className="gap-2"
              >
                {generateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {generateMutation.isPending ? "Generating..." : "Generate"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
