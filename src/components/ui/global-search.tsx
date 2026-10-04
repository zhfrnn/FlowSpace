"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Search, ListTodo, FolderKanban, FileText, Loader2, X, Layers } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

type ResultType = "task" | "project" | "note" | "flashcard"

interface SearchResult {
  id: string
  title: string
  subtitle?: string
  type: ResultType
  href: string
}

interface GlobalSearchProps {
  isMobile?: boolean
}

export function GlobalSearch({ isMobile }: GlobalSearchProps) {
  const router = useRouter()
  const supabase = createClient()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const doSearch = useCallback(async (q: string) => {
    const trimmed = q.trim()
    if (!trimmed) {
      setResults([])
      setOpen(false)
      return
    }

    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    try {
      const pattern = `%${trimmed}%`

      const [tasksRes, projectsRes, notesRes, flashcardsRes] = await Promise.all([
        supabase
          .from("tasks")
          .select("id, title, status")
          .eq("user_id", user.id)
          .ilike("title", pattern)
          .order("created_at", { ascending: false })
          .limit(5) as unknown as Promise<{ data: Array<{ id: string; title: string; status: string }> | null }>,
        supabase
          .from("projects")
          .select("id, name")
          .eq("user_id", user.id)
          .ilike("name", pattern)
          .order("updated_at", { ascending: false })
          .limit(5) as unknown as Promise<{ data: Array<{ id: string; name: string }> | null }>,
        supabase
          .from("notes")
          .select("id, title")
          .eq("user_id", user.id)
          .ilike("title", pattern)
          .order("updated_at", { ascending: false })
          .limit(5) as unknown as Promise<{ data: Array<{ id: string; title: string }> | null }>,
        supabase
          .from("flashcards")
          .select("id, front, topic")
          .eq("user_id", user.id)
          .or(`front.ilike.${pattern},topic.ilike.${pattern}`)
          .limit(5) as unknown as Promise<{ data: Array<{ id: string; front: string; topic: string | null }> | null }>,
      ])

      const items: SearchResult[] = [
        ...(tasksRes.data ?? []).map((t) => ({
          id: t.id,
          title: t.title,
          subtitle: t.status.replace("_", " "),
          type: "task" as ResultType,
          href: "/tasks",
        })),
        ...(projectsRes.data ?? []).map((p) => ({
          id: p.id,
          title: p.name,
          subtitle: "Project",
          type: "project" as ResultType,
          href: `/projects/${p.id}`,
        })),
        ...(notesRes.data ?? []).map((n) => ({
          id: n.id,
          title: n.title,
          subtitle: "Note",
          type: "note" as ResultType,
          href: `/notes/${n.id}`,
        })),
        ...(flashcardsRes.data ?? []).map((f) => ({
          id: f.id,
          title: f.front,
          subtitle: f.topic || "Flashcard",
          type: "flashcard" as ResultType,
          href: "/academic",
        })),
      ]

      setResults(items)
      setOpen(items.length > 0)
      setSelectedIdx(-1)
    } catch {
      setResults([])
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(query), 250)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query, doSearch])

  const handleMobileOpen = () => {
    setMobileOpen(true)
    setTimeout(() => mobileInputRef.current?.focus(), 100)
  }

  const handleMobileClose = () => {
    setMobileOpen(false)
    setOpen(false)
    setQuery("")
    setResults([])
  }

  const navigateTo = (idx: number) => {
    const item = results[idx]
    if (!item) return
    setOpen(false)
    setMobileOpen(false)
    setQuery("")
    setResults([])
    router.push(item.href)
  }

  const typeIcon: Record<ResultType, typeof ListTodo> = {
    task: ListTodo,
    project: FolderKanban,
    note: FileText,
    flashcard: Layers,
  }

  const searchResults = (
    <>
      {loading ? (
        <div className="flex items-center justify-center py-8 gap-2 text-sm text-text-tertiary">
          <Loader2 className="w-4 h-4 animate-spin" />
          Searching...
        </div>
      ) : (
        <div className="py-2">
          {results.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-sm text-text-tertiary">
              <Search className="w-6 h-6 mb-2 opacity-30" />
              No results found
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = typeIcon[item.type]
              return (
                <button
                  key={`${item.type}-${item.id}`}
                  onClick={() => navigateTo(idx)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer",
                    idx === selectedIdx ? "bg-white/[0.06]" : "hover:bg-white/[0.04]"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                    item.type === "task" ? "bg-info/10" :
                    item.type === "project" ? "bg-primary-light/10" :
                    item.type === "flashcard" ? "bg-primary/10" : "bg-warning/10"
                  )}>
                    <Icon className={cn(
                      "w-4 h-4",
                      item.type === "task" ? "text-info" :
                      item.type === "project" ? "text-primary-light" :
                      item.type === "flashcard" ? "text-primary" : "text-warning"
                    )} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text truncate">{item.title}</p>
                    {item.subtitle && (
                      <p className="text-tiny text-text-tertiary capitalize truncate mt-0.5">{item.subtitle}</p>
                    )}
                  </div>
                  <span className="text-tiny text-text-tertiary uppercase tracking-wider shrink-0 font-medium">
                    {item.type}
                  </span>
                </button>
              )
            })
          )}
        </div>
      )}
    </>
  )

  if (isMobile) {
    return (
      <>
        <button
          onClick={handleMobileOpen}
          className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
        >
          <Search className="w-5 h-5" />
        </button>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-background animate-fade-in">
            <div className="flex items-center gap-3 px-4 h-16 border-b border-border/60 shrink-0">
              <div className="flex-1 flex items-center gap-3 px-4 h-11 rounded-xl bg-white/[0.04] border border-border/60">
                <Search className="w-[18px] h-[18px] text-text-secondary/40 shrink-0" />
                <input
                  ref={mobileInputRef}
                  type="text"
                  placeholder="Search notes, tasks, flashcards..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 h-full bg-transparent border-none outline-none text-sm text-text placeholder:text-white/35"
                />
              </div>
              <button
                onClick={handleMobileClose}
                className="flex items-center justify-center w-10 h-10 rounded-xl hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-2">
              {(query.trim() !== "") && searchResults}
            </div>
          </div>
        )}
      </>
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIdx((prev) => Math.min(prev + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIdx((prev) => Math.max(prev - 1, 0))
    } else if (e.key === "Enter" && selectedIdx >= 0) {
      e.preventDefault()
      navigateTo(selectedIdx)
    } else if (e.key === "Escape") {
      setOpen(false)
      inputRef.current?.blur()
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={cn(
          "flex items-center gap-3 px-5 h-12 w-full rounded-xl",
          "bg-white/[0.04] border border-border/60",
          "focus-within:border-primary-light/40 focus-within:bg-white/[0.06]",
          "hover:border-border-light",
          "transition-all duration-200"
        )}
      >
        <Search className="w-[18px] h-[18px] text-text-secondary/40 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search notes, tasks, flashcards..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true) }}
          onKeyDown={handleKeyDown}
          className="flex-1 h-full bg-transparent border-none outline-none text-sm text-text placeholder:text-white/35"
        />
        <div className="flex items-center justify-center h-6 px-1.5 rounded-md bg-white/[0.07] border border-border/40 shrink-0">
          <span className="text-tiny text-text-secondary/40 font-medium leading-none">⌘K</span>
        </div>
      </div>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-2 rounded-xl glass border border-border/60 shadow-elevated overflow-hidden z-50 animate-fade-in">
          {searchResults}
        </div>
      )}
    </div>
  )
}
