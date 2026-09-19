"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import {
  Plus,
  FileText,
  Trash2,
  Search,
  MoreHorizontal,
  ExternalLink,
  ArrowUpDown,
  ChevronDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PageHeader } from "@/components/ui/page-header"
import { NoteDialog } from "@/components/notes/note-dialog"
import { useNotes, useDeleteNote } from "@/lib/query/hooks"
import type { NoteRow } from "@/lib/notes/queries"
import { cn, formatDateShort } from "@/lib/utils"

type SortKey = "updated" | "newest" | "oldest" | "alpha"

const sortOptions: { key: SortKey; label: string }[] = [
  { key: "updated", label: "Recently updated" },
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "alpha", label: "A \u2013 Z" },
]

function stripMarkdown(text: string): string {
  return text
    .replace(/[#*`\[\]()>_~-]/g, "")
    .replace(/\n+/g, " ")
    .trim()
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

export function NoteList({
  notes,
  projects,
}: {
  notes: NoteRow[]
  projects: { id: string; name: string; color: string }[]
}) {
  const { data } = useNotes(notes)
  const localNotes = data ?? notes
  const deleteMutation = useDeleteNote()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("updated")
  const [sortOpen, setSortOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const sortRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false)
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(null)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  // Filter
  const filteredNotes = localNotes.filter((n) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  })

  // Sort
  const sortedNotes = [...filteredNotes].sort((a, b) => {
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

  const handleDelete = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return
    setMenuOpen(null)
    deleteMutation.mutate(id)
  }

  const hasNotes = localNotes.length > 0
  const isSearching = searchQuery.trim().length > 0
  const currentSort = sortOptions.find((o) => o.key === sortKey)!

  return (
    <div className="page-section">
      {/* ─── Header ─── */}
      <PageHeader
        title="Notes"
        subtitle="Capture ideas, study notes, and important information."
        action={
          <Button onClick={() => setDialogOpen(true)} variant="primary" className="gap-2">
            <Plus className="w-4 h-4" />
            New Note
          </Button>
        }
      />

      {/* ─── Search + Sort ─── */}
      {hasNotes && (
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2.5 px-4 h-10 rounded-xl bg-white/[0.04] border border-border/60 focus-within:border-primary-light/40 focus-within:bg-white/[0.06] hover:border-border-light transition-all duration-200">
            <Search className="w-4 h-4 text-text-secondary/40 shrink-0" />
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 h-full bg-transparent border-none outline-none text-sm text-text placeholder:text-white/35"
            />
          </div>

          {/* Sort dropdown */}
          <div ref={sortRef} className="relative">
            <button
              onClick={() => setSortOpen(!sortOpen)}
              className="flex items-center gap-1.5 h-10 px-3 rounded-xl border border-border/60 bg-white/[0.04] hover:bg-white/[0.06] hover:border-border-light text-xs text-text-secondary transition-all duration-200 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{currentSort.label}</span>
              <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", sortOpen && "rotate-180")} />
            </button>
            {sortOpen && (
              <div className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-card border border-border shadow-elevated z-50 py-1 overflow-hidden">
                {sortOptions.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortKey(opt.key); setSortOpen(false) }}
                    className={cn(
                      "w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer",
                      sortKey === opt.key
                        ? "text-primary-light bg-primary-light/5"
                        : "text-text-secondary hover:text-text hover:bg-border/20"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Section Header ─── */}
      {hasNotes && (
        <div className="flex items-center justify-between">
          <p className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
            {isSearching ? `Results (${sortedNotes.length})` : "Recent Notes"}
          </p>
        </div>
      )}

      {/* ─── Notes Grid ─── */}
      <div className={cn(
        "grid gap-3",
        sortedNotes.length === 0 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      )}>
        {/* Empty state: no notes at all */}
        {!isSearching && sortedNotes.length === 0 && (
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
        {isSearching && sortedNotes.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-border/20 flex items-center justify-center mb-4">
              <Search className="w-7 h-7 text-text-secondary/40" />
            </div>
            <h3 className="text-base font-semibold text-text mb-1">No notes found</h3>
            <p className="text-sm text-text-secondary">Try a different search term.</p>
          </div>
        )}

        {/* Note cards */}
        {sortedNotes.map((note) => {
          const preview = stripMarkdown(note.content)
          const words = wordCount(note.content)
          const isMenuOpen = menuOpen === note.id

          return (
            <Card
              key={note.id}
              className="group relative flex flex-col p-0 hover:border-border-light transition-all duration-200 cursor-pointer overflow-hidden min-h-[180px]"
            >
              <Link href={`/notes/${note.id}`} className="flex-1 flex flex-col p-4 pb-0 min-w-0">
                {/* Title + Menu row */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-sm font-semibold text-text group-hover:text-primary-light transition-colors line-clamp-2 leading-snug">
                    {note.title || "Untitled"}
                  </h3>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setMenuOpen(isMenuOpen ? null : note.id)
                    }}
                    className="shrink-0 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-border/30 text-text-secondary hover:text-text transition-all cursor-pointer"
                    aria-label="Note options"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                {/* Content preview */}
                {preview ? (
                  <p className="text-xs text-text-secondary/60 leading-relaxed line-clamp-3 flex-1">
                    {preview}
                  </p>
                ) : (
                  <p className="text-xs text-text-secondary/30 italic flex-1">No content yet</p>
                )}
              </Link>

              {/* Metadata footer */}
              <div className="px-4 py-3 mt-auto border-t border-border/40">
                <span className="text-tiny text-text-secondary/50 tabular-nums">
                  {formatDateShort(note.updated_at)}
                  {words > 0 && <> \u00b7 {words} word{words !== 1 ? "s" : ""}</>}
                </span>
              </div>

              {/* Dropdown menu */}
              {isMenuOpen && (
                <div
                  ref={menuRef}
                  className="absolute right-3 top-9 w-36 rounded-xl bg-card border border-border shadow-elevated z-50 py-1 overflow-hidden"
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
      </div>

      <NoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        projects={projects}
      />
    </div>
  )
}
