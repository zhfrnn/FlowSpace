"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Save,
  Trash2,
  Bold,
  Italic,
  Heading2,
  List,
  Code,
  Quote,
  Table2,
  Link2,
  Sparkles,
  X,
  Plus,
  Loader2,
  Eye,
  PenLine,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useUpdateNoteContent, useDeleteNote, useUpdateNoteTags, useSummarizeNote } from "@/lib/query/hooks"
import type { NoteRow } from "@/lib/notes/queries"
import { cn, formatDateShort } from "@/lib/utils"
import { renderMarkdown } from "@/lib/ai/format"

interface NoteEditorProps {
  note: NoteRow
  project?: { id: string; name: string; color: string } | null
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

const TOOLBAR = [
  { key: "bold", icon: Bold, label: "Bold", action: "wrap", before: "**", after: "**" },
  { key: "italic", icon: Italic, label: "Italic", action: "wrap", before: "*", after: "*" },
  { key: "heading", icon: Heading2, label: "Heading", action: "prefix", before: "## " },
  { key: "list", icon: List, label: "List", action: "prefix", before: "- " },
  { key: "code", icon: Code, label: "Code block", action: "wrap", before: "```\n", after: "\n```" },
  { key: "quote", icon: Quote, label: "Quote", action: "prefix", before: "> " },
  { key: "table", icon: Table2, label: "Table", action: "insert", before: "\n| Header | Header |\n| --- | --- |\n|  |  |\n" },
  { key: "link", icon: Link2, label: "Link", action: "wrap", before: "[", after: "](url)" },
] as const

/**
 * NoteEditor — Editor dengan auto-save, markdown toolbar, tags, AI Synthesize.
 *
 * CARA KERJA AUTO-SAVE:
 * 1. User mengetik
 * 2. Setelah 1.5 detik tanpa perubahan → panggil updateNoteContent
 * 3. Tampilkan indikator "Saved" atau "Saving..."
 */
export function NoteEditor({ note, project }: NoteEditorProps) {
  const router = useRouter()
  const [content, setContent] = useState(note.content)
  const [title, setTitle] = useState(note.title)
  const [tags, setTags] = useState<string[]>(note.tags ?? [])
  const [tagDraft, setTagDraft] = useState("")
  const [summary, setSummary] = useState<string | null>(note.ai_summary)
  const [showSummary, setShowSummary] = useState(Boolean(note.ai_summary))
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved")
  const [mode, setMode] = useState<"edit" | "preview">("edit")
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tagsDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // Nilai terakhir yang BERHASIL disimpan — kondisi autosave dibandingkan ke ref ini,
  // bukan props note (yang tidak ikut berubah setelah save → dulu menyebabkan loop save tiap ~1.5s)
  const savedContentRef = useRef(note.content)
  const savedTitleRef = useRef(note.title)
  const savedTagsRef = useRef((note.tags ?? []).join(","))
  const saveContentMutation = useUpdateNoteContent()
  const deleteMutation = useDeleteNote()
  const tagsMutation = useUpdateNoteTags()
  const summarizeMutation = useSummarizeNote()

  // Auto-save content dengan debounce 1.5 detik
  useEffect(() => {
    if (content === savedContentRef.current) return

    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(async () => {
      setSaveStatus("saving")
      try {
        await saveContentMutation.mutateAsync({ noteId: note.id, content })
        savedContentRef.current = content
        setSaveStatus("saved")
      } catch {
        setSaveStatus("unsaved")
      }
    }, 1500)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, note.id])

  // Auto-save title dengan debounce 1 detik
  useEffect(() => {
    if (title === savedTitleRef.current) return

    if (titleDebounceRef.current) clearTimeout(titleDebounceRef.current)

    titleDebounceRef.current = setTimeout(async () => {
      try {
        const { updateNoteTitle } = await import("@/components/notes/note-actions")
        await updateNoteTitle(note.id, title)
        savedTitleRef.current = title
      } catch {
        // title save failed silently — content auto-save will retry anyway
      }
    }, 1000)

    return () => {
      if (titleDebounceRef.current) clearTimeout(titleDebounceRef.current)
    }
  }, [title, note.id])

  // Auto-save tags dengan debounce 1 detik
  useEffect(() => {
    const current = tags.join(",")
    if (current === savedTagsRef.current) return

    if (tagsDebounceRef.current) clearTimeout(tagsDebounceRef.current)
    tagsDebounceRef.current = setTimeout(async () => {
      try {
        await tagsMutation.mutateAsync({ noteId: note.id, raw: current })
        savedTagsRef.current = current
      } catch {
        // tag save failed silently — next change will retry
      }
    }, 1000)

    return () => {
      if (tagsDebounceRef.current) clearTimeout(tagsDebounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tags, note.id])

  const applyToolbar = (item: (typeof TOOLBAR)[number]) => {
    const ta = textareaRef.current
    if (!ta) return
    const { selectionStart: s, selectionEnd: e, value } = ta

    let next: string
    let selStart: number
    let selEnd: number

    if (item.action === "wrap") {
      const selected = value.slice(s, e) || "text"
      next = value.slice(0, s) + item.before + selected + (item.after ?? "") + value.slice(e)
      selStart = s + item.before.length
      selEnd = selStart + selected.length
    } else if (item.action === "prefix") {
      const lineStart = value.lastIndexOf("\n", s - 1) + 1
      next = value.slice(0, lineStart) + item.before + value.slice(lineStart)
      selStart = selEnd = s + item.before.length
    } else {
      next = value.slice(0, s) + item.before + value.slice(e)
      selStart = selEnd = s + item.before.length
    }

    setContent(next)
    setSaveStatus("unsaved")
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(selStart, selEnd)
    })
  }

  const addTag = () => {
    const t = tagDraft.trim().replace(/^#/, "")
    if (!t || tags.includes(t) || tags.length >= 10) return
    setTags([...tags, t])
    setTagDraft("")
  }

  const removeTag = (t: string) => setTags(tags.filter((x) => x !== t))

  const handleSynthesize = () => {
    summarizeMutation.mutate(note.id, {
      onSuccess: (data) => {
        setSummary(data.summary)
        setShowSummary(true)
      },
    })
  }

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

  const words = wordCount(content)
  const readMin = Math.max(1, Math.round(words / 200))

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="page-section-compact"
    >
      {/* ─── Header bar ─── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 text-xs text-text-secondary">
          <Link
            href="/notes"
            className="p-2 rounded-lg hover:bg-card text-text-secondary hover:text-text transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Link href="/notes" className="hover:text-text transition-colors shrink-0">
            Notes
          </Link>
          <span className="text-text-tertiary">/</span>
          <span className="truncate text-text max-w-[200px]">{title || "Untitled"}</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {project && (
            <Badge
              variant="neutral"
              style={{ borderColor: project.color, color: project.color }}
            >
              {project.name}
            </Badge>
          )}
          <span className="text-tiny text-text-tertiary tabular-nums">
            {words} words · {readMin} min read
          </span>
          <span className="flex items-center gap-1 text-xs" style={{ color: statusColor }}>
            <Save className="w-3.5 h-3.5" />
            {statusLabel}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSynthesize}
            disabled={summarizeMutation.isPending || !content.trim()}
            className="gap-1.5"
          >
            {summarizeMutation.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            AI Synthesize
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={handleDelete} className="text-text-secondary hover:text-danger">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* ─── Tags row ─── */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-border/30 text-tiny text-text-secondary"
          >
            #{t}
            <button
              onClick={() => removeTag(t)}
              className="hover:text-danger transition-colors cursor-pointer"
              aria-label={`Remove tag ${t}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          value={tagDraft}
          onChange={(e) => setTagDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addTag()
            }
          }}
          onBlur={addTag}
          placeholder={tags.length < 10 ? "+ add tag" : ""}
          disabled={tags.length >= 10}
          className="bg-transparent border-none outline-none text-tiny text-text-secondary placeholder:text-text-tertiary/60 w-20 disabled:hidden"
        />
      </div>

      {/* ─── Title ─── */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full text-3xl font-bold text-text bg-transparent border-none outline-none placeholder:text-text-secondary/30"
        placeholder="Untitled"
      />

      {/* ─── Meta row ─── */}
      <div className="flex items-center gap-2 text-tiny text-text-tertiary flex-wrap">
        <span>
          Created {formatDateShort(note.created_at)} · Updated {formatDateShort(note.updated_at)}
        </span>
      </div>

      {/* ─── AI Summary box ─── */}
      {showSummary && summary && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-primary-light shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-tiny font-medium text-primary-light mb-0.5">AI Summary</p>
            <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">{summary}</p>
          </div>
          <button
            onClick={() => setShowSummary(false)}
            className="p-1 rounded-md hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
            aria-label="Close AI summary"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ─── Markdown toolbar + Edit/Preview toggle ─── */}
      <div className="flex items-center gap-0.5 rounded-xl border border-border/60 bg-white/[0.03] px-1.5 py-1 overflow-x-auto">
        {mode === "edit" &&
          TOOLBAR.map((item) => (
            <button
              key={item.key}
              type="button"
              title={item.label}
              aria-label={item.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyToolbar(item)}
              className="p-1.5 rounded-md text-text-secondary hover:text-text hover:bg-border/30 transition-colors cursor-pointer shrink-0"
            >
              <item.icon className="w-4 h-4" />
            </button>
          ))}
        <div className="ml-auto flex items-center gap-0.5 shrink-0 border-l border-border/40 pl-1.5">
          <button
            type="button"
            title="Edit mode"
            aria-label="Edit mode"
            aria-pressed={mode === "edit"}
            onClick={() => setMode("edit")}
            className={cn(
              "p-1.5 rounded-md transition-colors cursor-pointer shrink-0",
              mode === "edit"
                ? "bg-border/40 text-text"
                : "text-text-secondary hover:text-text hover:bg-border/30"
            )}
          >
            <PenLine className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Preview mode"
            aria-label="Preview mode"
            aria-pressed={mode === "preview"}
            onClick={() => setMode("preview")}
            className={cn(
              "p-1.5 rounded-md transition-colors cursor-pointer shrink-0",
              mode === "preview"
                ? "bg-border/40 text-text"
                : "text-text-secondary hover:text-text hover:bg-border/30"
            )}
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ─── Content ─── */}
      {mode === "edit" ? (
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => { setContent(e.target.value); setSaveStatus("unsaved") }}
          className="w-full min-h-[60vh] bg-transparent text-base text-text leading-relaxed outline-none resize-none placeholder:text-text-secondary/20"
          placeholder="Start writing..."
        />
      ) : (
        <div
          className="w-full min-h-[60vh] text-base text-text cursor-text"
          onClick={() => setMode("edit")}
          title="Click to edit"
        >
          {content.trim() ? (
            renderMarkdown(content)
          ) : (
            <p className="text-text-secondary/30">Nothing to preview yet.</p>
          )}
        </div>
      )}
    </motion.div>
  )
}
