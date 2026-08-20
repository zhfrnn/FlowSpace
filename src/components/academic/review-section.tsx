"use client"

import { useState } from "react"
import { Save, Check, NotebookPen } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card"
import { queryKeys } from "@/lib/query/keys"
import { cn, todayDateStr } from "@/lib/utils"
import type { DailyReview, Assignment, StudySession } from "@/types/database"

const moodOptions = [
  { value: 1, label: "1", tag: "Terrible", class: "bg-red-500/10 text-red-400 hover:bg-red-500/20" },
  { value: 2, label: "2", tag: "Bad", class: "bg-orange-500/10 text-orange-400 hover:bg-orange-500/20" },
  { value: 3, label: "3", tag: "Okay", class: "bg-amber-500/10 text-amber-400 hover:bg-amber-500/20" },
  { value: 4, label: "4", tag: "Good", class: "bg-lime-500/10 text-lime-400 hover:bg-lime-500/20" },
  { value: 5, label: "5", tag: "Great", class: "bg-green-500/10 text-green-400 hover:bg-green-500/20" },
]

interface ReviewSectionProps {
  review: DailyReview | null
  assignments: Assignment[]
  sessions: StudySession[]
}

export function ReviewSection({ review, assignments, sessions }: ReviewSectionProps) {
  const qc = useQueryClient()
  const [mood, setMood] = useState<number>(review?.mood_score || 0)
  const [note, setNote] = useState(review?.note || "")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const focusMinutes = sessions
    .filter((s) => s.is_completed && new Date(s.started_at) >= today)
    .reduce((sum, s) => sum + s.duration_minutes, 0)
  const tasksDone = assignments.filter((a) => a.status === "done").length

  const handleSave = async () => {
    setSaving(true)
    try {
      const fd = new FormData()
      fd.set("review_date", todayDateStr())
      fd.set("mood_score", String(mood))
      fd.set("note", note)
      fd.set("tasks_completed", String(tasksDone))
      fd.set("focus_minutes", String(focusMinutes))
      const { saveDailyReview } = await import("@/lib/academic/actions")
      const res = await saveDailyReview(fd)
      if (res.success) {
        setSaved(true)
        qc.invalidateQueries({ queryKey: queryKeys.academic })
        setTimeout(() => setSaved(false), 2000)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><NotebookPen className="w-4 h-4 text-primary-light" /> How was today?</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <p className="text-xs text-text-tertiary">A quick end-of-day ritual: rate your mood, jot down what happened, and save. It builds your study journal, one entry per day.</p>
              <div className="space-y-1.5">
                <p className="text-xs text-text-tertiary">Mood</p>
                <div className="flex gap-2">
                  {moodOptions.map((opt) => (
                    <div key={opt.value} className="flex-1 flex flex-col items-center gap-1">
                      <button type="button" onClick={() => setMood(opt.value)}
                        className={cn("w-full py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer", opt.class,
                          mood === opt.value ? "ring-2 ring-white/30 scale-105" : "opacity-60 hover:opacity-100")}>
                        {opt.label}
                      </button>
                      <span className="text-[10px] text-text-tertiary">{opt.tag}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-text-tertiary">Notes</p>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4}
                  placeholder="What did you learn today? What went well? What to improve?"
                  className="w-full rounded-xl bg-border/20 border border-border/50 px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-tertiary focus:border-primary-light/50 transition-colors resize-none" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-text-tertiary">
                  {tasksDone} assignment{tasksDone !== 1 ? "s" : ""} done · {focusMinutes}m focused today
                </p>
                <Button variant="primary" size="sm" onClick={handleSave} disabled={saving || !mood}>
                  {saved ? <Check className="w-4 h-4 mr-1" /> : <Save className="w-4 h-4 mr-1" />}
                  {saved ? "Saved" : saving ? "Saving..." : "Save Review"}
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Today at a Glance</CardTitle>
          </CardHeader>
          <CardBody className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-text-tertiary">Assignments done</span>
              <span className="font-semibold text-text">{tasksDone}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-tertiary">Focus time</span>
              <span className="font-semibold text-text">{focusMinutes}m</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-tertiary">Mood</span>
              <span className="font-semibold text-text">{mood ? `${mood}/5` : "Belum diisi"}</span>
            </div>
            {review && (
              <p className="text-xs text-text-tertiary border-t border-border pt-3">Last saved {review.review_date}</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
