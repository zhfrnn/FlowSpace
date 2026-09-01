"use client"

import { useState, useMemo, useEffect } from "react"
import { Plus, Pencil, Trash2, ListTodo, AlertCircle, Calendar as CalendarIcon, SlidersHorizontal, ChevronDown } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Select } from "@/components/ui/select"
import { AssignmentDialog } from "@/components/academic/academic-dialogs"
import { queryKeys } from "@/lib/query/keys"
import { cn, parseDateOnly, formatDateTime, formatDateShort } from "@/lib/utils"
import type { Assignment, Subject } from "@/types/database"

type ViewMode = "kanban" | "list"

const priorityConfig = {
  urgent: { label: "Urgent", class: "bg-red-500/10 text-red-400 border-red-500/20" },
  high: { label: "High", class: "bg-orange-500/10 text-orange-400 border-orange-500/20" },
  medium: { label: "Medium", class: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  low: { label: "Low", class: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
}

const statusLabels: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
}

interface AssignmentSectionProps {
  assignments: Assignment[]
  subjects: { id: string; name: string; color: string }[]
  loading?: boolean
}

export function AssignmentSection({ assignments, subjects, loading }: AssignmentSectionProps) {
  const qc = useQueryClient()
  const [viewMode, setViewMode] = useState<ViewMode>("list")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Assignment | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [filterSubject, setFilterSubject] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("due_date")
  const [now, setNow] = useState<Date | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  useEffect(() => { setNow(new Date()) }, [])

  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.academic })

  const subjectMap = useMemo(() => {
    const m = new Map<string, { name: string; color: string }>()
    subjects.forEach((s) => m.set(s.id, s))
    return m
  }, [subjects])

  const filtered = useMemo(() => {
    const result = assignments.filter((a) => {
      if (filterStatus !== "all" && a.status !== filterStatus) return false
      if (filterSubject !== "all" && a.subject_id !== filterSubject) return false
      return true
    })

    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 }

    result.sort((a, b) => {
      switch (sortBy) {
        case "due_date": {
          const aDate = a.due_date ? new Date(a.due_date).getTime() : Infinity
          const bDate = b.due_date ? new Date(b.due_date).getTime() : Infinity
          return aDate - bDate
        }
        case "priority":
          return (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4)
        case "name":
          return a.title.localeCompare(b.title)
        default:
          return 0
      }
    })

    return result
  }, [assignments, filterStatus, filterSubject, sortBy])

  const handleEdit = (item: Assignment) => { setEditing(item); setDialogOpen(true) }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this assignment?")) return
    const { deleteAssignment } = await import("@/lib/academic/actions")
    const res = await deleteAssignment(id)
    if (res.success) invalidate()
  }

  const handleStatusChange = async (id: string, status: string) => {
    const { updateAssignment } = await import("@/lib/academic/actions")
    const fd = new FormData()
    const item = assignments.find((a) => a.id === id)
    if (!item) return
    fd.set("title", item.title)
    fd.set("description", item.description || "")
    fd.set("subject_id", item.subject_id || "")
    fd.set("weight", String(item.weight))
    fd.set("priority", item.priority)
    fd.set("status", status)
    fd.set("due_date", item.due_date || "")
    const res = await updateAssignment(id, fd)
    if (res.success) invalidate()
  }

  const columns = useMemo(() => {
    const colMap: Record<string, Assignment[]> = { todo: [], in_progress: [], done: [] }
    filtered.forEach((a) => { if (colMap[a.status]) colMap[a.status].push(a) })
    return colMap
  }, [filtered])

  if (loading) return <LoadingState />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setViewMode("list")}
            className={cn("px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer", viewMode === "list" ? "bg-primary-light/10 text-primary-light" : "text-text-tertiary hover:text-text-secondary bg-border/20")}>
            List
          </button>
          <button onClick={() => setViewMode("kanban")}
            className={cn("px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer", viewMode === "kanban" ? "bg-primary-light/10 text-primary-light" : "text-text-tertiary hover:text-text-secondary bg-border/20")}>
            Kanban
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
              filterOpen
                ? "bg-primary-light/15 text-primary-light border border-primary-light/30"
                : "text-text-tertiary hover:text-text-secondary bg-border/20"
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Filters</span>
            {(filterStatus !== "all" || filterSubject !== "all" || sortBy !== "due_date") && (
              <span className="w-4 h-4 rounded-full bg-primary-light text-white text-[10px] flex items-center justify-center font-bold">
                {[filterStatus, filterSubject].filter((f) => f !== "all").length + (sortBy !== "due_date" ? 1 : 0)}
              </span>
            )}
            <ChevronDown className={cn("w-3 h-3 transition-transform", filterOpen && "rotate-180")} />
          </button>
          <Button variant="primary" size="sm" onClick={() => { setEditing(null); setDialogOpen(true) }}>
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Select value={filterSubject} onChange={setFilterSubject}
                options={[{ value: "all", label: "All Subjects" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]}
                className="h-8 text-xs rounded-lg bg-card border border-border px-2 text-text-secondary outline-none" />
              <Select value={filterStatus} onChange={setFilterStatus}
                options={[
                  { value: "all", label: "All Status" },
                  { value: "todo", label: "To Do" },
                  { value: "in_progress", label: "In Progress" },
                  { value: "done", label: "Done" },
                ]}
                className="h-8 text-xs rounded-lg bg-card border border-border px-2 text-text-secondary outline-none" />
              <Select value={sortBy} onChange={setSortBy}
                options={[
                  { value: "due_date", label: "Due Date" },
                  { value: "priority", label: "Priority" },
                  { value: "name", label: "Name" },
                ]}
                className="h-8 text-xs rounded-lg bg-card border border-border px-2 text-text-secondary outline-none" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {assignments.length === 0 ? (
        <EmptyAssignments />
      ) : viewMode === "kanban" ? (
        <KanbanView columns={columns} subjectMap={subjectMap} onEdit={handleEdit} onDelete={handleDelete} onStatusChange={handleStatusChange} now={now} />
      ) : (
        <ListView items={filtered} subjectMap={subjectMap} onEdit={handleEdit} onDelete={handleDelete} onStatusChange={handleStatusChange} now={now} />
      )}

      <AssignmentDialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null) }} assignment={editing} subjects={subjects} />
    </div>
  )
}

function KanbanView({ columns, subjectMap, onEdit, onDelete, onStatusChange, now }: {
  columns: Record<string, Assignment[]>
  subjectMap: Map<string, { name: string; color: string }>
  onEdit: (a: Assignment) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string, status: string) => void
  now: Date | null
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {[
        { key: "todo", label: "To Do", color: "bg-blue-500/10 text-blue-400" },
        { key: "in_progress", label: "In Progress", color: "bg-amber-500/10 text-amber-400" },
        { key: "done", label: "Done", color: "bg-green-500/10 text-green-400" },
      ].map((col) => (
        <div key={col.key} className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-md", col.color)}>{col.label}</span>
            <span className="text-xs text-text-tertiary">{columns[col.key]?.length || 0}</span>
          </div>
          <div className="space-y-2 min-h-[120px] rounded-xl bg-border/10 p-2">
            {(columns[col.key] || []).map((item) => (
              <AssignmentCard key={item.id} item={item} subjectMap={subjectMap} onEdit={onEdit} onDelete={onDelete} now={now} onStatusChange={(id) => {
                const nextStatus = col.key === "todo" ? "in_progress" : col.key === "in_progress" ? "done" : "todo"
                onStatusChange(id, nextStatus)
              }} />
            ))}
            {(columns[col.key] || []).length === 0 && (
              <div className="flex items-center justify-center h-20 text-xs text-text-tertiary">
                <p>Drop items here</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function AssignmentCard({ item, subjectMap, onEdit, onDelete, onStatusChange, now }: {
  item: Assignment
  subjectMap: Map<string, { name: string; color: string }>
  onEdit: (a: Assignment) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string) => void
  now: Date | null
}) {
  const subject = item.subject_id ? subjectMap.get(item.subject_id) : null
  const cfg = priorityConfig[item.priority] || priorityConfig.medium
  const overdue = !!(now && item.due_date && item.status !== "done" && new Date(item.due_date) < now)

  return (
    <Card spacing="sm" className="group cursor-default">
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-text truncate">{item.title}</p>
            {item.description && <p className="text-xs text-text-tertiary truncate mt-0.5">{item.description}</p>}
          </div>
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0">
            <button onClick={() => onEdit(item)} className="p-1 rounded-sm hover:bg-border/20 text-text-tertiary hover:text-text cursor-pointer"><Pencil className="w-3 h-3" /></button>
            <button onClick={() => onDelete(item.id)} className="p-1 rounded-sm hover:bg-danger/10 text-text-tertiary hover:text-danger cursor-pointer"><Trash2 className="w-3 h-3" /></button>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn("text-tiny font-medium px-1.5 py-0.5 rounded-md border", cfg.class)}>{cfg.label}</span>
          {subject && <span className="text-tiny text-text-tertiary px-1.5 py-0.5 rounded-md bg-border/30" style={{ color: subject.color }}>{subject.name}</span>}
          {overdue && <span className="text-tiny font-medium text-danger flex items-center gap-0.5"><AlertCircle className="w-3 h-3" /> Overdue</span>}
          {item.due_date && !overdue && <span className="text-tiny text-text-tertiary flex items-center gap-0.5"><CalendarIcon className="w-3 h-3" />{item.due_date.includes("T") && item.due_date.length > 10 ? formatDateTime(item.due_date) : formatDateShort(parseDateOnly(item.due_date).toISOString())}</span>}
        </div>
        <button onClick={() => onStatusChange(item.id)} className="text-tiny text-primary-light hover:text-primary-light/80 w-full text-left cursor-pointer">
          {item.status === "todo" ? "→ Start working" : item.status === "in_progress" ? "→ Mark done" : "→ Move back"}
        </button>
      </CardBody>
    </Card>
  )
}

function ListView({ items, subjectMap, onEdit, onDelete, onStatusChange, now }: {
  items: Assignment[]
  subjectMap: Map<string, { name: string; color: string }>
  onEdit: (a: Assignment) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string, status: string) => void
  now: Date | null
}) {
  if (items.length === 0) {
    return <div className="text-center py-12 text-sm text-text-tertiary">No assignments match the filter.</div>
  }
  return (
    <div className="space-y-1">
      {items.map((item) => {
        const subject = item.subject_id ? subjectMap.get(item.subject_id) : null
        const config = priorityConfig[item.priority] || priorityConfig.medium
        const overdue = !!(now && item.due_date && item.status !== "done" && new Date(item.due_date) < now)
        const nextStatus = item.status === "todo" ? "in_progress" : item.status === "in_progress" ? "done" : "todo"
        return (
          <div key={item.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-border/10 transition-colors group">
            <button onClick={() => onStatusChange(item.id, nextStatus)}
              className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 cursor-pointer",
                item.status === "done" ? "bg-green-500 border-green-500" : "border-text-tertiary hover:border-primary-light")}>
              {item.status === "done" && <span className="text-white text-[8px]">✓</span>}
            </button>
            <p className={cn("flex-1 text-sm min-w-0 truncate", item.status === "done" && "line-through text-text-tertiary")}>{item.title}</p>
            <span className={cn("text-tiny font-medium px-1.5 py-0.5 rounded-md hidden sm:inline", config.class)}>{config.label}</span>
            {subject && <span className="text-tiny px-1.5 py-0.5 rounded-md bg-border/30 hidden md:inline" style={{ color: subject.color }}>{subject.name}</span>}
            {item.weight > 1 && <span className="text-tiny text-text-tertiary hidden lg:inline">w{item.weight}</span>}
            {overdue && <span className="text-tiny text-danger hidden sm:inline">Overdue</span>}
            {item.due_date && <span className="text-tiny text-text-tertiary hidden lg:inline">{item.due_date.includes("T") && item.due_date.length > 10 ? formatDateTime(item.due_date) : formatDateShort(parseDateOnly(item.due_date).toISOString())}</span>}
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0">
              <button onClick={() => onEdit(item)} className="p-1 rounded-sm hover:bg-border/20 text-text-tertiary hover:text-text cursor-pointer"><Pencil className="w-3 h-3" /></button>
              <button onClick={() => onDelete(item.id)} className="p-1 rounded-sm hover:bg-danger/10 text-text-tertiary hover:text-danger cursor-pointer"><Trash2 className="w-3 h-3" /></button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function EmptyAssignments() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-xl bg-primary-light/10 flex items-center justify-center mb-4">
        <ListTodo className="w-7 h-7 text-primary-light" />
      </div>
      <h3 className="text-base font-semibold text-text mb-1">No assignments yet</h3>
      <p className="text-sm text-text-tertiary max-w-[280px]">Track your coursework, homework, and project submissions here.</p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="w-4 h-4 rounded-full" />
          <Skeleton className="h-4 flex-1" />
        </div>
      ))}
    </div>
  )
}
