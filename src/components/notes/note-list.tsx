"use client"

import { useState } from "react"
import Link from "next/link"
import { Plus, FileText, Trash2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PageHeader } from "@/components/ui/page-header"
import { NoteDialog } from "@/components/notes/note-dialog"
import { useNotes, useDeleteNote } from "@/lib/query/hooks"
import type { NoteRow } from "@/lib/notes/queries"
import { cn } from "@/lib/utils"

export function NoteList({
  notes,
  projects,
}: {
  notes: NoteRow[]
  projects: { id: string; name: string; color: string }[]
}) {
  const { data: localNotes } = useNotes(notes)
  const deleteMutation = useDeleteNote()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  const filteredNotes = localNotes.filter((n) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  })

  const handleDelete = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return
    deleteMutation.mutate(id)
  }

  return (
    <div className="page-section">
      <PageHeader
        title="Notes"
        subtitle={`${filteredNotes.length} note${filteredNotes.length !== 1 ? "s" : ""}`}
        action={
          <Button onClick={() => setDialogOpen(true)} variant="primary" className="gap-2">
            <Plus className="w-4 h-4" />
            New Note
          </Button>
        }
      />

      {/* Search bar */}
      <div className="flex items-center gap-3 px-4 h-11 w-full rounded-xl bg-white/[0.04] border border-border/60 focus-within:border-primary-light/40 focus-within:bg-white/[0.06] hover:border-border-light transition-all duration-200">
        <Search className="w-[18px] h-[18px] text-text-secondary/40 shrink-0" />
        <input
          type="text"
          placeholder="Search notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 h-full bg-transparent border-none outline-none text-sm text-text placeholder:text-white/35"
        />
      </div>

      <div className={cn(
        "panel-grid",
        filteredNotes.length === 0 ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3"
      )}>
        {filteredNotes.length === 0 && (
          <Card className="flex flex-col items-center justify-center py-16 text-text-secondary">
            <FileText className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">{searchQuery ? "No matching notes" : "No notes yet"}</p>
            <p className="text-xs mt-1 text-text-secondary/60">
              {searchQuery ? "Try a different search term." : "Create your first note."}
            </p>
          </Card>
        )}

        {filteredNotes.map((note) => {
          const preview = note.content
            .replace(/[#*`\[\]]/g, "")
            .split("\n")
            .filter(Boolean)
            .slice(0, 2)
            .join(" ")
            .slice(0, 120)

          return (
            <Card
              key={note.id}
              className="group hover:border-border-light transition-colors"
            >
              <Link href={`/notes/${note.id}`} className="block min-w-0">
                <h3 className="text-sm font-semibold text-text group-hover:text-primary-light transition-colors truncate">
                  {note.title}
                </h3>
                {preview && (
                  <p className="text-xs text-text-secondary/60 mt-2 line-clamp-2 leading-relaxed">
                    {preview}
                  </p>
                )}
              </Link>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                <span className="text-xs text-text-secondary/60">
                  {new Date(note.updated_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <button
                  onClick={() => handleDelete(note.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-danger/10 text-text-secondary hover:text-danger transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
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
