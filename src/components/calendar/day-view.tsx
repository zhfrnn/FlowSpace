"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { Loader2, Plus, X, Clock, Trash2, Ban, BookOpen, GraduationCap, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCreateTask, useUpdateTask, useDeleteTask, useToggleTask } from "@/lib/query/hooks"
import { Select } from "@/components/ui/select"
import type { TaskRow } from "@/lib/tasks/queries"
import type { ExamWithSubject, AssignmentWithSubject } from "@/lib/academic/queries"

interface ClassScheduleItem {
  id: string; day_of_week: number; start_time: string; end_time: string; room: string | null
  subject: { name: string; color: string } | null
}

interface DayViewProps {
  date: string
  tasks: TaskRow[]
  projects: { id: string; name: string; color: string }[]
  projectColorMap: Map<string, string>
  classSchedule: ClassScheduleItem[]
  exams: ExamWithSubject[]
  assignments: AssignmentWithSubject[]
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const HOUR_HEIGHT_DESKTOP = 56
const HOUR_HEIGHT_MOBILE = 52

const COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6",
  "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#a16207",
]

// ponytail: grid 5 menit (00:00-23:55), pengganti input type="time" native browser
const TIME_OPTIONS = Array.from({ length: 288 }, (_, i) => {
  const h = String(Math.floor(i / 12)).padStart(2, "0")
  const m = String((i % 12) * 5).padStart(2, "0")
  return { value: `${h}:${m}`, label: `${h}:${m}` }
})

interface BlockInfo {
  task: TaskRow
  top: number
  height: number
}

interface PositionedBlock extends BlockInfo {
  column: number
  totalColumns: number
}

function toMinutes(iso: string): number {
  const m = iso.match(/T(\d{2}):(\d{2})/)
  if (!m) return 0
  return Number(m[1]) * 60 + Number(m[2])
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

interface ClassBlockInfo {
  item: ClassScheduleItem
  top: number
  height: number
}

function parseBlock(task: TaskRow, hourHeight: number): BlockInfo {
  const start = toMinutes(task.due_date!)
  const end = task.end_time ? toMinutes(task.end_time) : start + 60
  return {
    task,
    top: (start / 60) * hourHeight,
    height: Math.max(((end - start) / 60) * hourHeight, 18),
  }
}

function resolveOverlaps(blocks: BlockInfo[]): PositionedBlock[] {
  if (blocks.length === 0) return []
  const sorted = [...blocks].sort((a, b) => a.top - b.top)
  const result: PositionedBlock[] = []

  for (const block of sorted) {
    const active = result.filter(
      (p) => p.top + p.height > block.top && p.top < block.top + block.height
    )
    const busy = new Set(active.map((a) => a.column))
    let col = 0
    while (busy.has(col)) col++
    const cols = Math.max(col + 1, ...active.map((a) => a.totalColumns))
    for (const placed of active) placed.totalColumns = cols
    result.push({ ...block, column: col, totalColumns: cols })
  }
  return result
}

export function DayView({ date, tasks, projects, projectColorMap, classSchedule: initialClassSchedule, exams, assignments }: DayViewProps) {
  const [nowPosition, setNowPosition] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const toggleTask = useToggleTask()
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const [classSchedule, setClassSchedule] = useState(initialClassSchedule)

  const HOUR_HEIGHT = isMobile ? HOUR_HEIGHT_MOBILE : HOUR_HEIGHT_DESKTOP
  const TIME_COL_WIDTH = isMobile ? 40 : 56

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640)
    check()
    window.addEventListener("resize", check)
    return () => window.removeEventListener("resize", check)
  }, [])

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<"add" | "edit">("add")
  const [modalTab, setModalTab] = useState<"task" | "class">("task")
  const [modalTime, setModalTime] = useState("08:00")
  const [modalDuration, setModalDuration] = useState("")
  const [modalTitle, setModalTitle] = useState("")
  const [modalProjectId, setModalProjectId] = useState("")
  const [modalColor, setModalColor] = useState("")
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)

  // Class modal state
  const [classSubjectName, setClassSubjectName] = useState("")
  const [classRoom, setClassRoom] = useState("")
  const [classSubjectColor, setClassSubjectColor] = useState("#3b82f6")
  const [deletingClassId, setDeletingClassId] = useState<string | null>(null)

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  )

  useEffect(() => {
    const updatePosition = () => {
      const now = new Date()
      const pos = now.getHours() * HOUR_HEIGHT + (now.getMinutes() / 60) * HOUR_HEIGHT
      setNowPosition(pos)
    }
    updatePosition()
    const interval = setInterval(updatePosition, 10000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (nowPosition !== null && scrollRef.current) {
      scrollRef.current.scrollTop = nowPosition - 200
    }
  }, [nowPosition])

  const { blocks, markers } = useMemo(() => {
    const b: BlockInfo[] = []
    const m: TaskRow[] = []
    for (const t of tasks) {
      if (t.due_date && t.end_time) b.push(parseBlock(t, HOUR_HEIGHT))
      else if (t.due_date) m.push(t)
    }
    return { blocks: b, markers: m }
    // ponytail: HOUR_HEIGHT wajib di deps — tanpa ini posisi block stale saat tinggi jam berubah (flip mobile / reload)
  }, [tasks, HOUR_HEIGHT])

  const classBlocks = useMemo(() => {
    const dayOfWeek = new Date(date + "T00:00:00").getDay()
    const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    return classSchedule
      .filter((c) => c.day_of_week === adjustedDay)
      .map((item): ClassBlockInfo => {
        const start = timeToMinutes(item.start_time)
        const end = timeToMinutes(item.end_time)
        return {
          item,
          top: (start / 60) * HOUR_HEIGHT,
          height: Math.max(((end - start) / 60) * HOUR_HEIGHT, 18),
        }
      })
  }, [classSchedule, date, HOUR_HEIGHT])

  const { examBlocks, examMarkers, assignmentMarkers } = useMemo(() => {
    const eBlocks: { exam: ExamWithSubject; top: number; height: number }[] = []
    const eMarkers: ExamWithSubject[] = []
    const aMarkers: AssignmentWithSubject[] = []

    for (const e of exams) {
      if (e.start_time) {
        const start = timeToMinutes(e.start_time)
        const end = e.end_time ? timeToMinutes(e.end_time) : start + 120
        eBlocks.push({
          exam: e,
          top: (start / 60) * HOUR_HEIGHT,
          height: Math.max(((end - start) / 60) * HOUR_HEIGHT, 18),
        })
      } else {
        eMarkers.push(e)
      }
    }

    for (const a of assignments) {
      aMarkers.push(a)
    }

    return { examBlocks: eBlocks, examMarkers: eMarkers, assignmentMarkers: aMarkers }
  }, [exams, assignments, HOUR_HEIGHT])

  const positionedBlocks = useMemo(() => resolveOverlaps(blocks), [blocks])

  const openAddModal = (hour: number) => {
    setModalMode("add")
    setModalTab("task")
    setEditingTaskId(null)
    setModalTime(`${String(hour).padStart(2, "0")}:00`)
    setModalDuration("")
    setModalTitle("")
    setModalProjectId("")
    setModalColor("")
    setClassSubjectName("")
    setClassRoom("")
    setClassSubjectColor("#3b82f6")
    setModalOpen(true)
  }

  const openEditModal = (task: TaskRow, e: React.MouseEvent) => {
    e.stopPropagation()
    setModalMode("edit")
    setEditingTaskId(task.id)
    setModalTitle(task.title)
    setModalTime(task.due_date && task.due_date.length > 10 ? task.due_date.slice(11, 16) : "08:00")
    if (task.due_date && task.end_time) {
      const diff = toMinutes(task.end_time) - toMinutes(task.due_date)
      setModalDuration(diff > 0 ? String(diff) : "")
    } else {
      setModalDuration("")
    }
    setModalProjectId(task.project_id || "")
    setModalColor(task.color || "")
    setModalOpen(true)
  }

  const handleSubmit = () => {
    if (!modalTitle.trim() || createTask.isPending || updateTask.isPending) return
    const [h, m] = modalTime.split(":").map(Number)
    const startPad = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`
    const formData = new FormData()
    formData.append("title", modalTitle.trim())
    formData.append("due_date", `${date}T${startPad}`)
    if (modalProjectId) formData.append("project_id", modalProjectId)
    if (modalColor) formData.append("color", modalColor)
    const dur = Number(modalDuration)
    if (dur > 0) {
      const end = new Date(`${date}T${startPad}`)
      end.setMinutes(end.getMinutes() + dur)
      const endPad = `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}:00`
      formData.append("end_time", `${date}T${endPad}`)
    }
    formData.append("priority", "medium")

    if (modalMode === "edit" && editingTaskId) {
      updateTask.mutate(
        { taskId: editingTaskId, formData },
        { onSuccess: () => closeModal() }
      )
    } else {
      createTask.mutate(formData, { onSuccess: () => closeModal() })
    }
  }

  const handleDelete = () => {
    if (!editingTaskId || deleteTask.isPending) return
    deleteTask.mutate(editingTaskId, { onSuccess: () => closeModal() })
  }

  const handleAddClass = async () => {
    if (!classSubjectName.trim()) return
    const [h, m] = modalTime.split(":").map(Number)
    const startStr = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
    const dur = Number(modalDuration) || 60
    const endDate = new Date(2000, 0, 1, h, m + dur)
    const endStr = `${String(endDate.getHours()).padStart(2, "0")}:${String(endDate.getMinutes()).padStart(2, "0")}`
    const dayOfWeek = new Date(date + "T00:00:00").getDay()
    const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1

    try {
      const res = await fetch("/api/academic/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          day_of_week: adjustedDay,
          start_time: startStr,
          end_time: endStr,
          room: classRoom || undefined,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const newItem: ClassScheduleItem = {
          id: data.item.id,
          day_of_week: adjustedDay,
          start_time: startStr,
          end_time: endStr,
          room: classRoom || null,
          subject: data.item.subject ?? { name: classSubjectName, color: classSubjectColor },
        }
        setClassSchedule((prev) => [...prev, newItem])
        closeModal()
      }
    } catch { /* silent */ }
  }

  const handleDeleteClass = async (classId: string) => {
    const res = await fetch(`/api/academic/schedule?id=${classId}`, { method: "DELETE" })
    if (res.ok) {
      setClassSchedule((prev) => prev.filter((c) => c.id !== classId))
      setDeletingClassId(null)
    }
  }

  const closeModal = () => {
    setModalOpen(false)
    setModalTitle("")
    setModalDuration("")
    setModalColor("")
    setEditingTaskId(null)
    setClassSubjectName("")
    setClassRoom("")
    setDeletingClassId(null)
  }

  return (
    <>
      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={closeModal}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-sm mx-4 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-light" />
                <h2 className="text-sm font-semibold text-text">
                  {modalMode === "add" ? "Add Event" : "Edit Event"}
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-border/20 text-text-tertiary hover:text-text transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs (only in add mode) */}
            {modalMode === "add" && (
              <div className="flex gap-1 mb-4 p-1 bg-border/20 rounded-lg">
                <button
                  onClick={() => setModalTab("task")}
                  className={cn("flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer", modalTab === "task" ? "bg-primary-light text-white" : "text-text-tertiary hover:text-text")}
                >
                  Task
                </button>
                <button
                  onClick={() => setModalTab("class")}
                  className={cn("flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer", modalTab === "class" ? "bg-primary-light text-white" : "text-text-tertiary hover:text-text")}
                >
                  Class
                </button>
              </div>
            )}

            {/* Task form */}
            {(modalMode === "edit" || modalTab === "task") && (
              <>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Title</label>
                  <input
                    type="text"
                    placeholder="What's the event?"
                    value={modalTitle}
                    onChange={(e) => setModalTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); if (e.key === "Escape") closeModal() }}
                    className="w-full bg-border/20 rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-tertiary/30 focus:outline-none focus:ring-1 focus:ring-primary-light/30"
                    autoFocus
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Project</label>
                  <Select
                    value={modalProjectId}
                    onChange={setModalProjectId}
                    options={[{ value: "", label: "No project" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]}
                    className="w-full bg-border/20 rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:ring-1 focus:ring-primary-light/30"
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Time</label>
                  <Select
                    value={modalTime}
                    onChange={setModalTime}
                    options={TIME_OPTIONS}
                    className="w-full bg-border/20 rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:ring-1 focus:ring-primary-light/30"
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Color</label>
                  <div className="grid grid-cols-6 gap-2">
                    <button
                      onClick={() => setModalColor("")}
                      title="No color (default)"
                      className={cn(
                        "w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer",
                        !modalColor
                          ? "ring-2 ring-primary-light ring-offset-1 ring-offset-card scale-110"
                          : "bg-border/40 hover:bg-border/60"
                      )}
                    >
                      <Ban className="w-3.5 h-3.5 text-text-tertiary" />
                    </button>
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setModalColor(c)}
                        title={c}
                        className={cn(
                          "w-7 h-7 rounded-full transition-all cursor-pointer",
                          modalColor === c ? "ring-2 ring-primary-light ring-offset-1 ring-offset-card scale-110" : "hover:scale-110"
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div className="mb-5">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Duration</label>
                  <div className="flex gap-2">
                    {[15, 30, 45, 60, 90, 120].map((d) => (
                      <button
                        key={d}
                        onClick={() => setModalDuration(String(d))}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                          modalDuration === String(d)
                            ? "bg-primary-light text-white"
                            : "bg-border/20 text-text-tertiary hover:text-text hover:bg-border/30"
                        )}
                      >
                        {d < 60 ? `${d}m` : `${d / 60}h`}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Class form */}
            {modalMode === "add" && modalTab === "class" && (
              <>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Subject Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Mathematics"
                    value={classSubjectName}
                    onChange={(e) => setClassSubjectName(e.target.value)}
                    className="w-full bg-border/20 rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-tertiary/30 focus:outline-none focus:ring-1 focus:ring-primary-light/30"
                    autoFocus
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Room (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Room 101"
                    value={classRoom}
                    onChange={(e) => setClassRoom(e.target.value)}
                    className="w-full bg-border/20 rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-tertiary/30 focus:outline-none focus:ring-1 focus:ring-primary-light/30"
                  />
                </div>
                <div className="mb-4">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Time</label>
                  <Select
                    value={modalTime}
                    onChange={setModalTime}
                    options={TIME_OPTIONS}
                    className="w-full bg-border/20 rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:ring-1 focus:ring-primary-light/30"
                  />
                </div>
                <div className="mb-5">
                  <label className="text-[11px] font-medium text-text-tertiary mb-1 block">Duration</label>
                  <div className="flex gap-2">
                    {[30, 45, 60, 90, 120].map((d) => (
                      <button
                        key={d}
                        onClick={() => setModalDuration(String(d))}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                          modalDuration === String(d)
                            ? "bg-primary-light text-white"
                            : "bg-border/20 text-text-tertiary hover:text-text hover:bg-border/30"
                        )}
                      >
                        {d < 60 ? `${d}m` : `${d / 60}h`}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[10px] text-text-tertiary mb-4">Repeats every week on this day.</p>
              </>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between">
              {modalMode === "edit" ? (
                <button
                  onClick={handleDelete}
                  disabled={deleteTask.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-danger hover:bg-danger/10 transition-colors cursor-pointer disabled:opacity-40"
                >
                  {deleteTask.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                  Delete
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={closeModal}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium text-text-tertiary hover:text-text hover:bg-border/20 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={modalTab === "class" ? handleAddClass : handleSubmit}
                  disabled={modalTab === "class" ? !classSubjectName.trim() : !modalTitle.trim()}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5",
                    (modalTab === "class" ? classSubjectName.trim() : modalTitle.trim())
                      ? "bg-primary-light text-white hover:bg-primary-light/90"
                      : "bg-border/30 text-text-tertiary/50 cursor-not-allowed"
                  )}
                >
                  {modalTab === "class" ? "Add Class" : modalMode === "add" ? "Add Event" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="flex-1 flex flex-col bg-card border border-border rounded-xl overflow-hidden">
        {/* All-day section */}
        {(examMarkers.length > 0 || assignmentMarkers.length > 0) && (
          <div className="border-b border-border/30 px-2 py-1.5 space-y-1" style={{ marginLeft: TIME_COL_WIDTH }}>
            {examMarkers.map((e) => {
              const color = e.subject?.color || "#6366f1"
              return (
                <div
                  key={`exam-marker-${e.id}`}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium"
                  style={{ backgroundColor: `${color}15`, borderLeft: `3px solid ${color}`, color }}
                >
                  <GraduationCap className="w-3 h-3 shrink-0" />
                  <span className="truncate">{e.title}</span>
                  {e.subject && <span className="text-[9px] opacity-60">({e.subject.name})</span>}
                </div>
              )
            })}
            {assignmentMarkers.map((a) => {
              const color = a.subject?.color || "#6366f1"
              return (
                <div
                  key={`asgn-marker-${a.id}`}
                  className={cn(
                    "flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium",
                    a.status === "done" && "opacity-40 line-through"
                  )}
                  style={{ backgroundColor: `${color}15`, borderLeft: `3px solid ${color}`, color }}
                >
                  <FileText className="w-3 h-3 shrink-0" />
                  <span className="truncate">{a.title}</span>
                  {a.subject && <span className="text-[9px] opacity-60">({a.subject.name})</span>}
                </div>
              )
            })}
          </div>
        )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto relative" style={{ minHeight: isMobile ? 460 : 600 }}>
          {/* Current time indicator */}
          {nowPosition !== null && (
            <div
              className="absolute left-0 right-0 z-20 pointer-events-none"
              style={{ top: nowPosition }}
            >
              <div className="flex items-center">
                <div className="w-2 h-2 rounded-full bg-danger" />
                <div className="flex-1 h-px bg-danger" />
              </div>
            </div>
          )}

          {/* Class blocks (recurring weekly) */}
          <div className="absolute inset-0 z-5 pointer-events-none" style={{ marginLeft: TIME_COL_WIDTH }}>
            {classBlocks.map((cb) => {
              const color = cb.item.subject?.color || "#6366f1"
              return (
                <div
                  key={cb.item.id}
                  className="absolute pointer-events-auto rounded-md px-1.5 py-1 overflow-hidden cursor-pointer group"
                  style={{
                    top: cb.top,
                    height: cb.height,
                    left: 0,
                    width: "100%",
                    backgroundColor: `${color}15`,
                    borderLeft: `3px dashed ${color}`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeletingClassId(cb.item.id)
                  }}
                >
                  <div className="flex items-center gap-1">
                    <BookOpen className="w-3 h-3 shrink-0" style={{ color }} />
                    <p className="text-[11px] font-medium leading-tight truncate" style={{ color }}>
                      {cb.item.subject?.name || "Class"}
                    </p>
                  </div>
                  {cb.height > 28 && (
                    <p className="text-[9px] mt-0.5" style={{ color: `${color}99` }}>
                      {cb.item.start_time.slice(0, 5)} - {cb.item.end_time.slice(0, 5)}
                      {cb.item.room ? ` (${cb.item.room})` : ""}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Exam blocks (with time) */}
          <div className="absolute inset-0 z-8 pointer-events-none" style={{ marginLeft: TIME_COL_WIDTH }}>
            {examBlocks.map((eb) => {
              const color = eb.exam.subject?.color || "#6366f1"
              return (
                <div
                  key={`exam-block-${eb.exam.id}`}
                  className="absolute pointer-events-auto rounded-md px-1.5 py-1 overflow-hidden"
                  style={{
                    top: eb.top,
                    height: eb.height,
                    left: 0,
                    width: "100%",
                    backgroundColor: `${color}20`,
                    borderLeft: `3px solid ${color}`,
                  }}
                >
                  <div className="flex items-center gap-1">
                    <GraduationCap className="w-3 h-3 shrink-0" style={{ color }} />
                    <p className="text-[11px] font-medium leading-tight truncate" style={{ color }}>
                      {eb.exam.title}
                    </p>
                  </div>
                  {eb.height > 28 && (
                    <p className="text-[9px] mt-0.5" style={{ color: `${color}99` }}>
                      {eb.exam.start_time?.slice(0, 5)} - {eb.exam.end_time?.slice(0, 5) || ""}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Task blocks */}
          <div className="absolute inset-0 z-10 pointer-events-none" style={{ marginLeft: TIME_COL_WIDTH }}>
            {positionedBlocks.map((block) => {
              const task = block.task
              const color = task.color || (task.project_id ? projectColorMap.get(task.project_id) : undefined)
              const done = task.status === "done"
              return (
                <div
                  key={task.id}
                  className={cn(
                    "absolute pointer-events-auto rounded-md px-1.5 py-1 overflow-hidden cursor-pointer transition-[inset]",
                    done ? "opacity-30 line-through" : ""
                  )}
                  style={{
                    top: block.top,
                    height: block.height,
                    left: `${(block.column / block.totalColumns) * 100}%`,
                    width: `${100 / block.totalColumns}%`,
                    paddingLeft: 4,
                    paddingRight: 2,
                    backgroundColor: color ? `${color}20` : "var(--color-border)",
                    borderLeft: `3px solid ${color || "var(--color-border-light)"}`,
                  }}
                  onClick={(e) => openEditModal(task, e)}
                >
                  <p className="text-[11px] font-medium leading-tight truncate">{task.title}</p>
                  {block.height > 32 && (
                    <p className="text-[9px] text-text-tertiary/60 mt-0.5">
                      {Math.round(block.height / HOUR_HEIGHT * 60)} min
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Hour rows */}
          {HOURS.map((hour) => {
            const hourMarkers = markers.filter((t) => {
              const m = t.due_date!.match(/T(\d{2})/)
              return m && Number(m[1]) === hour
            })
            return (
              <div key={hour} className="flex border-b border-border/30" style={{ height: HOUR_HEIGHT }}>
                <div className="w-10 sm:w-14 shrink-0 text-right pr-2 pt-0.5">
                  <span className="text-[10px] text-text-tertiary">
                    {isMobile
                      ? `${hour === 0 ? "12" : hour > 12 ? hour - 12 : hour}${hour < 12 ? "a" : "p"}`
                      : `${hour.toString().padStart(2, "0")}:00`
                    }
                  </span>
                </div>

                <div
                  className="flex-1 border-l border-border/30 relative group cursor-pointer"
                  onClick={() => openAddModal(hour)}
                >
                  {hourMarkers.map((task) => {
                    const color = task.color || (task.project_id ? projectColorMap.get(task.project_id) : undefined)
                    return (
                      <div
                        key={task.id}
                        className={cn(
                          "absolute top-0.5 left-1 right-1 flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] leading-tight cursor-pointer z-30",
                          task.status === "done"
                            ? "text-text-tertiary/40 line-through"
                            : "text-text-secondary"
                        )}
                        style={color && task.status !== "done"
                          ? { backgroundColor: `${color}15`, borderLeft: `2px solid ${color}` }
                          : { backgroundColor: "var(--color-border)", borderLeft: "2px solid var(--color-border-light)" }}
                        onClick={(e) => openEditModal(task, e)}
                      >
                        <span className="truncate">{task.title}</span>
                      </div>
                    )
                  })}

                  {hourMarkers.length === 0 && (
                    <div className="hidden group-hover:flex absolute inset-0 items-center justify-center">
                      <Plus className="w-3 h-3 text-text-tertiary/30" />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Delete class confirmation */}
      {deletingClassId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setDeletingClassId(null)}>
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xs mx-4 p-5" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm text-text mb-4">Remove this weekly class from your schedule?</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeletingClassId(null)} className="px-3 py-1.5 rounded-lg text-xs font-medium text-text-tertiary hover:text-text hover:bg-border/20 transition-colors cursor-pointer">
                Cancel
              </button>
              <button onClick={() => handleDeleteClass(deletingClassId)} className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-danger hover:bg-danger/90 transition-colors cursor-pointer">
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
