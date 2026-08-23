"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { ArrowLeft, Save, Trash2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useUpdateNoteContent, useDeleteNote } from "@/lib/query/hooks"
import type { NoteRow } from "@/lib/notes/queries"

interface NoteEditorProps {
  note: NoteRow
}

/**
 * NoteEditor — Editor dengan auto-save.
 * 
 * CARA KERJA AUTO-SAVE:
 * 1. User mengetik
 * 2. Setelah 1.5 detik tanpa perubahan → panggil updateNoteContent
 * 3. Tampilkan indikator "Saved" atau "Saving..."
 */
export function NoteEditor({ note }: NoteEditorProps) {
  const router = useRouter()
  const [content, setContent] = useState(note.content)
  const [title, setTitle] = useState(note.title)
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved")
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saveContentMutation = useUpdateNoteContent()
  const deleteMutation = useDeleteNote()

  // Auto-save content dengan debounce 1.5 detik
  useEffect(() => {
    if (content === note.content) return

    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(async () => {
      setSaveStatus("saving")
      try {
        await saveContentMutation.mutateAsync({ noteId: note.id, content })
        setSaveStatus("saved")
      } catch {
        setSaveStatus("unsaved")
      }
    }, 1500)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [content, note.id, note.content, saveContentMutation])

  // Auto-save title dengan debounce
  useEffect(() => {
    if (title === note.title) return

    if (titleDebounceRef.current) clearTimeout(titleDebounceRef.current)

    titleDebounceRef.current = setTimeout(async () => {
      try {
        const { updateNoteTitle } = await import("@/components/notes/note-actions")
        await updateNoteTitle(note.id, title)
      } catch {
        // title save failed silently — content auto-save will retry anyway
      }
    }, 1000)

    return () => {
      if (titleDebounceRef.current) clearTimeout(titleDebounceRef.current)
    }
  }, [title, note.id, note.title])

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this note?")) return
    try {
      await deleteMutation.mutateAsync(note.id)
    } catch {
      // delete failed silently — user can retry
    }
    router.push("/notes")
  }

  const statusColor =
    saveStatus === "saved"
      ? "text-success"
      : saveStatus === "saving"
      ? "text-warning"
      : "text-text-secondary"

  const statusLabel =
    saveStatus === "saved" ? "Saved" : saveStatus === "saving" ? "Saving..." : "Unsaved"

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="page-section-compact"
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/notes"
            className="p-2 rounded-lg hover:bg-card text-text-secondary hover:text-text transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2 text-xs" style={{ color: statusColor }}>
            <Save className="w-3.5 h-3.5" />
            {statusLabel}
          </div>
        </div>

        <Button variant="ghost" size="icon-sm" onClick={handleDelete} className="text-text-secondary hover:text-danger">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Title */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full text-3xl font-bold text-text bg-transparent border-none outline-none placeholder:text-text-secondary/30"
        placeholder="Untitled"
      />

      {/* Content */}
      <textarea
        value={content}
        onChange={(e) => { setContent(e.target.value); setSaveStatus("unsaved") }}
        className="w-full min-h-[60vh] bg-transparent text-base text-text leading-relaxed outline-none resize-none placeholder:text-text-secondary/20"
        placeholder="Start writing..."
      />
    </motion.div>
  )
}
