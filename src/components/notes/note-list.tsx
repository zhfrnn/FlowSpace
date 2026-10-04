"use client"

import { useState, useRef, useEffect, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import {
  Plus,
  FileText,
  Trash2,
  MoreHorizontal,
  ExternalLink,
  Pin,
  PinOff,
  Link2,
  Sparkles,
  Archive,
  Loader2,
  Layers,
  Check,
  ListChecks,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PageHeader } from "@/components/ui/page-header"
import { AskAiButton } from "@/components/ai/ask-ai-button"
import { StatsCard } from "@/components/ui/stats-card"
import { Badge } from "@/components/ui/badge"
import { SearchBar } from "@/components/ui/search-bar"
import { Select } from "@/components/ui/select"
import { NoteDialog } from "@/components/notes/note-dialog"
import { ExportFlashcardsDialog } from "@/components/notes/export-flashcards-dialog"
import { useNotes, useDeleteNote, useToggleNotePin, useSummarizeNote, useGenerateStudyGuide } from "@/lib/query/hooks"
import { queryKeys } from "@/lib/query/keys"
import type { NoteRow, NotesStats } from "@/lib/notes/queries"
import { cn, formatDateShort } from "@/lib/utils"
import { renderMarkdown } from "@/lib/ai/format"

type SortKey = "updated" | "newest" | "oldest" | "alpha"

const sortOptions: { key: SortKey; label: string }[] = [
  { key: "updated", label: "Recently updated" },
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "alpha", label: "A \u2013 Z" },
]

// Potong konten di batas baris terakhir ≤ max char — fence/table tidak putus di tengah.
function cardExcerpt(content: string, max = 500): string {
  const text = content.trim()
  if (text.length <= max) return text
  const cut = text.lastIndexOf("\n", max)
  return (cut > 0 ? text.slice(0, cut) : text.slice(0, max)) + "…"
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

function readingTime(words: number): string {
  const min = Math.max(1, Math.round(words / 200))
  return `${min} min read`
}

type Chip =
  | { kind: "all" }
  | { kind: "project"; id: string }
  | { kind: "tag"; tag: string }

export function NoteList({
  notes,
  projects,
  stats,
}: {
  notes: NoteRow[]
  projects: { id: string; name: string; color: string }[]
  stats: NotesStats
}) {
  const { data } = useNotes(notes)
  const router = useRouter()
  const qc = useQueryClient()
  const localNotes = data ?? notes
  const deleteMutation = useDeleteNote()
  const pinMutation = useToggleNotePin()
  const summarizeMutation = useSummarizeNote()
  const studyGuideMutation = useGenerateStudyGuide()

  // Sinkron props RSC (selalu segar dari server) → cache react-query.
  // Menang kalau cache lama masih hidup < 5 menit saat back-navigation.
  useEffect(() => {
    qc.setQueryData([...queryKeys.notes, "list"], notes)
  }, [notes, qc])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("updated")
  const [projectFilter, setProjectFilter] = useState("")
  const [tagFilter, setTagFilter] = useState("")
  const [showArchived, setShowArchived] = useState(false)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(50)
  const [exportSource, setExportSource] = useState<{ text: string; label: string } | null>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const menuRef = useRef<HTMLDivElement>(null)

  // Shortcut: "C" → New Note (kecuali sedang mengetik di input)
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== "c" || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return
      e.preventDefault()
      setDialogOpen(true)
    }
    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [])

  // Close menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(null)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  // Quick-select chips: projects + unique tags
  const chips = useMemo<Chip[]>(() => {
    const tags = new Set<string>()
    localNotes.forEach((n) => n.tags?.forEach((t) => tags.add(t)))
    return [
      { kind: "all" },
      ...projects.map((p) => ({ kind: "project" as const, id: p.id })),
      ...[...tags].slice(0, 4).map((t) => ({ kind: "tag" as const, tag: t })),
    ]
  }, [localNotes, projects])

  // Filter (search + project + tag + archived)
  const filteredNotes = localNotes.filter((n) => {
    if (showArchived ? !n.is_archived : n.is_archived) return false
    if (projectFilter && n.project_id !== projectFilter) return false
    if (tagFilter && !n.tags?.includes(tagFilter)) return false
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  })

  // Sort
  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
    switch (sortKey) {
      case "updated":
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      case "newest":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      case "oldest":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      case "alpha":
        return a.title.localeCompare(b.title)
      default:
        return 0
    }
  })

  const pinnedNotes = sortedNotes.filter((n) => n.is_pinned && !n.is_archived)
  const unpinnedNotes = sortedNotes.filter((n) => !n.is_pinned)
  const visibleNotes = unpinnedNotes.slice(0, visibleCount)

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  )

  const storageKb = (
    localNotes.reduce((sum, n) => sum + n.content.length, 0) / 1024
  ).toFixed(1)

  const isFiltering =
    searchQuery.trim().length > 0 || projectFilter || tagFilter || showArchived

  const handleDelete = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return
    setMenuOpen(null)
    deleteMutation.mutate(id)
  }

  const handlePin = (note: NoteRow) => {
    setMenuOpen(null)
    pinMutation.mutate({ noteId: note.id, pinned: !note.is_pinned })
  }

  const resetSelection = () => {
    setSelectMode(false)
    setSelected(new Set())
  }

  const toggleSelectMode = () => {
    setSelectMode((v) => !v)
    setSelected(new Set())
  }

  const toggleSelectNote = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const exportSelected = () => {
    const picked = localNotes.filter((n) => selected.has(n.id))
    if (picked.length === 0) return
    const text = picked
      .map((n) => `## ${n.title}\n${n.content}`)
      .join("\n\n")
      .slice(0, 12000)
    setExportSource({ text, label: `${picked.length} selected note${picked.length > 1 ? "s" : ""}` })
  }

  const handleChip = (chip: Chip) => {
    resetSelection()
    if (chip.kind === "all") {
      setProjectFilter("")
      setTagFilter("")
    } else if (chip.kind === "project") {
      setTagFilter("")
      setProjectFilter(projectFilter === chip.id ? "" : chip.id)
    } else {
      setProjectFilter("")
      setTagFilter(tagFilter === chip.tag ? "" : chip.tag)
    }
    setVisibleCount(50)
  }

  const chipActive = (chip: Chip) =>
    chip.kind === "all"
      ? !projectFilter && !tagFilter
      : chip.kind === "project"
        ? projectFilter === chip.id
        : tagFilter === chip.tag

  const hasNotes = localNotes.length > 0

  return (
    <div className="page-section">
      {/* ─── Header ─── */}
      <PageHeader
        title="Notes & Research Vault"
        subtitle="Capture, link, and synthesize your knowledge."
        action={
          <>
            <AskAiButton prompt="Help me organize my notes. What should I review or summarize first?" />
            <Button onClick={() => setDialogOpen(true)} variant="primary" className="gap-2">
              <Plus className="w-4 h-4" />
              New Note
            </Button>
          </>
        }
      />

      {/* ─── STATS — 4 cards ─── */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatsCard
            icon={FileText}
            title="Total Notes"
            value={stats.total}
            accentColor="var(--color-primary-light)"
            iconBg="bg-primary-light/10"
            iconColor="text-primary-light"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
          <StatsCard
            icon={Link2}
            title="Linked to Projects"
            value={stats.linked}
            accentColor="var(--color-info)"
            iconBg="bg-info/10"
            iconColor="text-info"
            gradient="linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)"
          />
          <StatsCard
            icon={Sparkles}
            title="AI Summarized"
            value={stats.summarized}
            accentColor="var(--color-primary-light)"
            iconBg="bg-success/10"
            iconColor="text-success"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
          <StatsCard
            icon={Archive}
            title="Archived"
            value={stats.archived}
            accentColor="var(--color-warning)"
            iconBg="bg-warning/10"
            iconColor="text-warning"
            gradient="linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)"
          />
        </div>
      </section>

      {/* ─── AI Knowledge Hub banner ─── */}
      {hasNotes && (
        <section className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-primary-light shrink-0" />
              <h3 className="text-sm font-semibold text-text">AI Knowledge Hub</h3>
              <Badge variant="default">Active Model</Badge>
            </div>
            <p className="text-xs text-text-secondary">
              Transform your repository into an active study system.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              disabled={studyGuideMutation.isPending}
              onClick={() =>
                studyGuideMutation.mutate(undefined, {
                  onSuccess: (res) => res?.id && router.push(`/notes/${res.id}`),
                })
              }
              className="gap-1.5"
            >
              {studyGuideMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {studyGuideMutation.isPending ? "Generating..." : "Generate Study Guide"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                const corpus = localNotes
                  .filter((n) => !n.is_archived && n.content.trim())
                  .map((n) => `## ${n.title}\n${n.content}`)
                  .join("\n\n")
                  .slice(0, 12000)
                setExportSource({ text: corpus, label: "your notes" })
              }}
            >
              <Layers className="w-3.5 h-3.5" />
              Export to Flashcards
            </Button>
          </div>
        </section>
      )}

      {/* ─── Filter bar ─── */}
      {hasNotes && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <SearchBar
              containerClassName="h-10 px-4 sm:flex-1"
              showShortcut={false}
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => {
                resetSelection()
                setSearchQuery(e.target.value)
                setVisibleCount(50)
              }}
            />
            <div className="flex items-center gap-2">
              <Select
                value={projectFilter}
                onChange={(v) => {
                  resetSelection()
                  setProjectFilter(v)
                  setTagFilter("")
                }}
                placeholder="All projects"
                options={[
                  { value: "", label: "All projects" },
                  ...projects.map((p) => ({ value: p.id, label: p.name })),
                ]}
                className="flex-1 sm:flex-none h-10 px-3 rounded-xl border border-border/60 bg-white/[0.04] hover:bg-white/[0.06] text-xs text-text-secondary gap-1"
              />
              <Select
                value={sortKey}
                onChange={(v) => {
                  resetSelection()
                  setSortKey(v as SortKey)
                }}
                options={sortOptions.map((o) => ({ value: o.key, label: o.label }))}
                className="flex-1 sm:flex-none h-10 px-3 rounded-xl border border-border/60 bg-white/[0.04] hover:bg-white/[0.06] text-xs text-text-secondary gap-1"
              />
              <button
                onClick={() => {
                  resetSelection()
                  setShowArchived((v) => !v)
                }}
                className={cn(
                  "flex items-center gap-1.5 h-10 px-3 rounded-xl border text-xs transition-all cursor-pointer",
                  showArchived
                    ? "border-primary/40 bg-primary/10 text-primary-light"
                    : "border-border/60 bg-white/[0.04] text-text-secondary hover:bg-white/[0.06] hover:border-border-light"
                )}
              >
                <Archive className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Archived</span>
              </button>
              <button
                onClick={toggleSelectMode}
                className={cn(
                  "flex items-center gap-1.5 h-10 px-3 rounded-xl border text-xs transition-all cursor-pointer",
                  selectMode
                    ? "border-primary/40 bg-primary/10 text-primary-light"
                    : "border-border/60 bg-white/[0.04] text-text-secondary hover:bg-white/[0.06] hover:border-border-light"
                )}
              >
                <ListChecks className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Select</span>
              </button>
            </div>
          </div>

          {/* Quick-select chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1">
            {chips.map((chip, i) => (
              <button
                key={i}
                onClick={() => handleChip(chip)}
                className={cn(
                  "inline-flex items-center shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer",
                  chipActive(chip)
                    ? "bg-primary-light text-white"
                    : "text-text-tertiary hover:text-text hover:bg-border/30"
                )}
              >
                {chip.kind === "all"
                  ? "All"
                  : chip.kind === "project"
                    ? projectMap.get(chip.id)?.name
                    : `#${chip.tag}`}
              </button>
            ))}
          </div>

          {/* Selection action bar */}
          {selectMode && (
            <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
              <span className="text-xs text-text-secondary tabular-nums">
                {selected.size} selected
              </span>
              <div className="ml-auto flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={resetSelection}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="gap-1.5"
                  disabled={selected.size === 0}
                  onClick={exportSelected}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Export to Flashcards
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── Pinned Knowledge Assets ─── */}
      {pinnedNotes.length > 0 && (
        <section>
          <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold mb-1">
            Pinned Knowledge Assets
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pinnedNotes.map((note) => {
              const words = wordCount(note.content)
              const project = note.project_id ? projectMap.get(note.project_id) : null
              return (
                <Card
                  key={note.id}
                  className="group relative flex flex-col p-4 gap-3 hover:border-border-light transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Pin className="w-3.5 h-3.5 text-primary-light shrink-0" />
                      {project && (
                        <Badge
                          variant="neutral"
                          className="shrink-0"
                          style={{ borderColor: project.color, color: project.color }}
                        >
                          {project.name}
                        </Badge>
                      )}
                    </div>
                    <button
                      onClick={() => handlePin(note)}
                      className="p-1 rounded-md hover:bg-border/30 text-text-secondary hover:text-text transition-all cursor-pointer"
                      aria-label="Unpin note"
                    >
                      <PinOff className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <Link href={`/notes/${note.id}`} className="min-w-0">
                    <h3 className="text-sm font-semibold text-text group-hover:text-primary-light transition-colors line-clamp-2">
                      {note.title || "Untitled"}
                    </h3>
                  </Link>

                  {/* AI Key Synthesis */}
                  <div className="rounded-lg bg-white/[0.03] border border-border/40 p-3">
                    <p className="text-tiny font-medium text-primary-light mb-1 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI Key Synthesis
                    </p>
                    {note.ai_summary ? (
                      <p className="text-xs text-text-secondary leading-relaxed line-clamp-3">
                        {note.ai_summary}
                      </p>
                    ) : summarizeMutation.isPending && summarizeMutation.variables === note.id ? (
                      <p className="text-xs text-text-tertiary flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin" /> Summarizing...
                      </p>
                    ) : (
                      <button
                        onClick={() => summarizeMutation.mutate(note.id)}
                        className="text-xs text-text-secondary hover:text-primary-light transition-colors cursor-pointer"
                      >
                        ✨ AI Summarize
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-1 border-t border-border/40">
                    <span className="text-tiny text-text-secondary/50 tabular-nums">
                      {words} words · {readingTime(words)} · {formatDateShort(note.updated_at)}
                    </span>
                    <Link
                      href={`/notes/${note.id}`}
                      className="text-tiny text-primary-light hover:underline shrink-0"
                    >
                      Open →
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      {/* ─── Section Header ─── */}
      {hasNotes && (
        <div className="flex items-center justify-between">
          <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
            {isFiltering
              ? `Results (${sortedNotes.length})`
              : `All Notes, Showing ${Math.min(visibleNotes.length + pinnedNotes.length, sortedNotes.length)} of ${sortedNotes.length}`}
          </p>
        </div>
      )}

      {/* ─── Notes Grid ─── */}
      <div className={cn(
        "grid gap-3",
        sortedNotes.length === 0 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      )}>
        {/* Empty state: no notes at all */}
        {!isFiltering && sortedNotes.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light/10 flex items-center justify-center mb-4">
              <FileText className="w-7 h-7 text-primary-light/60" />
            </div>
            <h3 className="text-base font-semibold text-text mb-1">No notes yet</h3>
            <p className="text-sm text-text-secondary max-w-[280px] leading-relaxed">
              Capture ideas, study notes, and important information in one place.
            </p>
            <Button
              onClick={() => setDialogOpen(true)}
              variant="primary"
              className="gap-2 mt-5"
            >
              <Plus className="w-4 h-4" />
              Create your first note
            </Button>
          </div>
        )}

        {/* Empty state: search no results */}
        {isFiltering && sortedNotes.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-border/20 flex items-center justify-center mb-4">
              <FileText className="w-7 h-7 text-text-secondary/40" />
            </div>
            <h3 className="text-base font-semibold text-text mb-1">No notes found</h3>
            <p className="text-sm text-text-secondary">Try a different search term.</p>
          </div>
        )}

        {/* Note cards */}
        {visibleNotes.map((note) => {
          const preview = cardExcerpt(note.content)
          const words = wordCount(note.content)
          const isMenuOpen = menuOpen === note.id
          const project = note.project_id ? projectMap.get(note.project_id) : null
          const tags = note.tags ?? []
          const isSelected = selected.has(note.id)

          const body = (
            <>
              {/* Badge row — hanya kalau ada isinya (biar judul tidak turun) */}
              {(selectMode || project || note.is_pinned) && (
                <div className="flex items-center gap-1.5 mb-2 pr-14 min-w-0 flex-wrap">
                  {selectMode && (
                    <span
                      className={cn(
                        "w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
                        isSelected ? "bg-primary-light border-primary-light" : "border-border-light"
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                    </span>
                  )}
                  {project && (
                    <Badge
                      variant="neutral"
                      className="shrink-0"
                      style={{ borderColor: project.color, color: project.color }}
                    >
                      {project.name}
                    </Badge>
                  )}
                  {note.is_pinned && <Pin className="w-3 h-3 text-primary-light shrink-0" />}
                </div>
              )}

              {/* Title */}
              <h3 className="text-sm font-semibold text-text group-hover:text-primary-light transition-colors line-clamp-2 leading-snug mb-1.5">
                {note.title || "Untitled"}
              </h3>

              {/* Content preview — rendered markdown, ringkas */}
              {preview ? (
                <div className="text-xs text-text-secondary leading-relaxed max-h-24 overflow-hidden flex-1">
                  {renderMarkdown(preview, { compact: true })}
                </div>
              ) : (
                <p className="text-xs text-text-secondary/30 italic flex-1">No content yet</p>
              )}

              {/* Tags */}
              {tags.length > 0 && (
                <div className="flex items-center gap-1 mt-2 flex-wrap">
                  {tags.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="text-tiny px-1.5 py-0.5 rounded bg-border/30 text-text-secondary"
                    >
                      #{t}
                    </span>
                  ))}
                  {tags.length > 3 && (
                    <span className="text-tiny text-text-tertiary">+{tags.length - 3}</span>
                  )}
                </div>
              )}
            </>
          )

          return (
            <Card
              key={note.id}
              className={cn(
                "group relative flex flex-col p-0 hover:border-border-light transition-all duration-200 cursor-pointer overflow-hidden min-h-[180px]",
                isSelected && "border-primary/50 bg-primary/5"
              )}
            >
              {/* Pin + Menu — floating, tidak memakan tinggi layout */}
              {!selectMode && (
                <div className="absolute right-2 top-2 z-10 flex items-center">
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handlePin(note)
                    }}
                    className="p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-border/30 text-text-secondary hover:text-primary-light transition-all cursor-pointer"
                    aria-label={note.is_pinned ? "Unpin note" : "Pin note"}
                  >
                    {note.is_pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setMenuOpen(isMenuOpen ? null : note.id)
                    }}
                    className="p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-border/30 text-text-secondary hover:text-text transition-all cursor-pointer"
                    aria-label="Note options"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
              )}

              {selectMode ? (
                <div
                  onClick={() => toggleSelectNote(note.id)}
                  className="flex-1 flex flex-col p-4 pb-0 min-w-0"
                >
                  {body}
                </div>
              ) : (
                <Link href={`/notes/${note.id}`} className="flex-1 flex flex-col p-4 pb-0 min-w-0">
                  {body}
                </Link>
              )}

              {/* Metadata footer */}
              <div className="px-4 py-3 mt-auto border-t border-border/40">
                <span className="text-tiny text-text-secondary/50 tabular-nums">
                  {readingTime(words)} · {formatDateShort(note.updated_at)}
                  {note.is_archived && (
                    <span className="ml-1.5 text-warning/70">· Archived</span>
                  )}
                </span>
              </div>

              {/* Dropdown menu */}
              {isMenuOpen && (
                <div
                  ref={menuRef}
                  className="absolute right-3 top-9 w-40 rounded-xl bg-card border border-border shadow-elevated z-50 py-1 overflow-hidden"
                >
                  <Link
                    href={`/notes/${note.id}`}
                    onClick={() => setMenuOpen(null)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-text-secondary hover:text-text hover:bg-border/20 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open
                  </Link>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handlePin(note)
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-xs text-text-secondary hover:text-text hover:bg-border/20 transition-colors cursor-pointer"
                  >
                    {note.is_pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    {note.is_pinned ? "Unpin" : "Pin"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpen(null)
                      setExportSource({
                        text: `## ${note.title}\n${note.content}`.slice(0, 8000),
                        label: `"${note.title || "Untitled"}"`,
                      })
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-xs text-text-secondary hover:text-text hover:bg-border/20 transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    To Flashcards
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(note.id)
                    }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-xs text-text-secondary hover:text-danger hover:bg-danger/5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </Card>
          )
        })}

        {/* Create new note card — always last */}
        {hasNotes && (
          <button
            onClick={() => setDialogOpen(true)}
            className="flex flex-col items-center justify-center gap-1.5 min-h-[180px] rounded-xl border-2 border-dashed border-border/50 hover:border-primary/40 hover:bg-primary/5 text-text-secondary hover:text-primary-light transition-all cursor-pointer p-4"
          >
            <div className="w-10 h-10 rounded-full bg-white/[0.05] flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-sm font-semibold">New Note</span>
            <span className="text-tiny text-text-tertiary">Supports GFM &amp; LaTeX</span>
            <span className="text-tiny text-text-tertiary mt-1">Shortcut: Press C</span>
          </button>
        )}
      </div>

      {/* ─── Footer: storage + load more ─── */}
      {hasNotes && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-tiny text-text-tertiary tabular-nums">
            Storage Vault: {storageKb} KB synced
          </span>
          {unpinnedNotes.length > visibleCount && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setVisibleCount((c) => c + 50)}
            >
              Load More
            </Button>
          )}
        </div>
      )}

      <NoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        projects={projects}
      />

      <ExportFlashcardsDialog
        open={exportSource !== null}
        onOpenChange={(open) => {
          if (!open) setExportSource(null)
        }}
        text={exportSource?.text ?? ""}
        sourceLabel={exportSource?.label ?? ""}
      />
    </div>
  )
}
