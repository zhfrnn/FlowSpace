"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import {
  Plus,
  FolderKanban,
  Trash2,
  Edit3,
  LayoutGrid,
  CheckCircle2,
  ListTodo,
  CalendarDays,
  Flame,
} from "lucide-react"
import { motion } from "framer-motion"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { StatsCard } from "@/components/ui/stats-card"
import { ProjectDialog } from "@/components/projects/project-dialog"
import { useProjects, useDeleteProject } from "@/lib/query/hooks"
import type { ProjectWithProgress } from "@/lib/projects/queries"
import { cn } from "@/lib/utils"

const statusMeta = {
  active: { label: "Active", variant: "success" as const },
  completed: { label: "Completed", variant: "info" as const },
  archived: { label: "Archived", variant: "neutral" as const },
}

const STATUS_OPTIONS = ["all", "active", "completed"] as const

// ── Project Card ─────────────────────────────────────────────────────

function ProjectCard({
  project,
  onEdit,
  onDelete,
}: {
  project: ProjectWithProgress
  onEdit: (p: ProjectWithProgress) => void
  onDelete: (id: string) => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 250, damping: 18 }}
      className="group relative rounded-xl glass border border-border/20 p-6 hover:border-border/40 hover:shadow-md transition-all duration-200 cursor-default flex flex-col"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className="w-3 h-3 rounded-full shrink-0 mt-1 ring-2 ring-offset-2 ring-offset-background"
            style={{ backgroundColor: project.color, "--tw-ring-color": `${project.color}40` } as React.CSSProperties}
          />
          <div className="min-w-0 flex-1">
            <Link
              href={`/projects/${project.id}`}
              className="text-sm font-semibold text-text hover:text-primary-light transition-colors truncate block"
            >
              {project.name}
            </Link>
            {project.description && (
              <p className="text-xs text-text-tertiary mt-0.5 line-clamp-1 leading-relaxed">
                {project.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity shrink-0 ml-2">
          <button
            onClick={() => onEdit(project)}
            className="p-1.5 rounded-lg hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(project.id)}
            className="p-1.5 rounded-lg hover:bg-danger/10 text-text-secondary hover:text-danger transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-1.5 mb-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-text-secondary font-medium">Progress</span>
          <span className="text-text font-semibold tabular-nums">{project.progress}%</span>
        </div>
        <Progress
          value={project.progress}
          className={cn(
            "h-1.5",
            project.progress >= 80 ? "[&>div]:bg-success" :
            project.progress >= 50 ? "[&>div]:bg-warning" :
            project.progress >= 25 ? "[&>div]:bg-info" :
            "[&>div]:bg-slate-400"
          )}
        />
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-border/20 mt-auto">
        <div className="flex items-center gap-3 text-tiny text-text-tertiary">
          <span className="flex items-center gap-1">
            <ListTodo className="w-3 h-3" />
            {project.taskCount} task{project.taskCount !== 1 ? "s" : ""}
          </span>
          {project.deadline && (
            <>
              <span className="text-border/30">|</span>
              <span className="flex items-center gap-1">
                <CalendarDays className="w-3 h-3" />
                {new Date(project.deadline).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </>
          )}
        </div>
        <Badge variant={statusMeta[project.status].variant}>
          {statusMeta[project.status].label}
        </Badge>
      </div>
    </motion.div>
  )
}

// ── ProjectList Component ────────────────────────────────────────────

export function ProjectList({ projects }: { projects: ProjectWithProgress[] }) {
  const { data: localProjects } = useProjects(projects)
  const deleteMutation = useDeleteProject()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectWithProgress | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const activeCount = useMemo(
    () => localProjects.filter((p) => p.status === "active").length,
    [localProjects]
  )

  const completedCount = useMemo(
    () => localProjects.filter((p) => p.status === "completed").length,
    [localProjects]
  )

  const totalTasks = useMemo(
    () => localProjects.reduce((sum, p) => sum + p.taskCount, 0),
    [localProjects]
  )

  const avgProgress = useMemo(
    () => localProjects.length > 0
      ? Math.round(localProjects.reduce((sum, p) => sum + p.progress, 0) / localProjects.length)
      : 0,
    [localProjects]
  )

  const filtered = useMemo(() => {
    let list = localProjects
    if (statusFilter !== "all") {
      list = list.filter((p) => p.status === statusFilter)
    }
    return list
  }, [localProjects, statusFilter])

  const handleDelete = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return
    deleteMutation.mutate(id)
  }

  const handleEdit = (project: ProjectWithProgress) => {
    setEditingProject(project)
    setDialogOpen(true)
  }

  const handleCreate = () => {
    setEditingProject(null)
    setDialogOpen(true)
  }

  return (
    <div className="page-section">
      {/* ══ SECTION 1 — HEADER ══ */}
      <PageHeader
        title="Projects"
        subtitle={`${localProjects.length} project${localProjects.length !== 1 ? "s" : ""}${activeCount > 0 ? ` · ${activeCount} active` : ""}${completedCount > 0 ? ` · ${completedCount} completed` : ""}`}
        action={
          <Button onClick={handleCreate} variant="primary" className="gap-2 shadow-lg shadow-primary-light/20">
            <Plus className="w-4 h-4" />
            New Project
          </Button>
        }
      />

      {/* ══ SECTION 2 — STATUS FILTERS ══ */}
      <section>
        <div className="flex items-center gap-1.5">
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 cursor-pointer capitalize",
                statusFilter === s
                  ? "bg-primary-light/15 text-primary-light shadow-sm"
                  : "text-text-tertiary hover:text-text hover:bg-border/20"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {/* ══ SECTION 3 — KPI STATS ══ */}
      <section>
        <div className="grid grid-cols-2 gap-3">
          <StatsCard
            icon={LayoutGrid}
            title="Total"
            value={localProjects.length}
            accentColor="var(--color-primary-light)"
            iconBg="bg-primary-light/10"
            iconColor="text-primary-light"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
          <StatsCard
            icon={Flame}
            title="Active"
            value={activeCount}
            accentColor="var(--color-info)"
            iconBg="bg-info/10"
            iconColor="text-info"
            gradient="linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)"
          />
          <StatsCard
            icon={CheckCircle2}
            title="Done"
            value={completedCount}
            accentColor="var(--color-primary-light)"
            iconBg="bg-success/10"
            iconColor="text-success"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
          <StatsCard
            icon={ListTodo}
            title="Tasks"
            value={totalTasks}
            accentColor="#A855F7"
            iconBg="bg-purple-500/10"
            iconColor="text-purple-400"
            gradient="linear-gradient(135deg, #A855F7 0%, #7E22CE 50%, transparent 100%)"
          />
        </div>
      </section>

      {/* ══ SECTION 4 — PROJECT GRID ══ */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-text">
              {statusFilter === "all" ? "All Projects" : `${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Projects`}
            </h2>
            <p className="text-sm text-text-secondary mt-0.5">
              {filtered.length} project{filtered.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 px-6 rounded-xl glass border border-border/20"
          >
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary-light/20 via-primary-light/10 to-transparent flex items-center justify-center mb-5">
              <FolderKanban className="w-7 h-7 text-primary-light" />
            </div>
            <h3 className="text-base font-semibold text-text">
              {statusFilter !== "all" ? "No matching projects" : "No projects yet"}
            </h3>
            <p className="text-sm text-text-tertiary mt-1.5 text-center max-w-sm">
              {statusFilter !== "all"
                ? "Try adjusting your filter to find what you're looking for."
                : "Create your first project to start organizing tasks and tracking progress."}
            </p>
            {statusFilter === "all" && (
              <Button onClick={handleCreate} variant="primary" className="mt-6 gap-2 shadow-lg shadow-primary-light/20">
                <Plus className="w-4 h-4" />
                Create Your First Project
              </Button>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>

      {/* ══ SECTION 5 — COMPACT INSIGHTS ══ */}
      {localProjects.length > 0 && (
        <section>
          <div className="panel-grid sm:grid-cols-3">
            <div className="rounded-xl glass border border-border/20 px-4 py-4 flex items-center justify-between card-sm">
              <span className="text-xs text-text-tertiary font-medium">Active projects</span>
              <span className="text-sm font-bold text-text tabular-nums">{activeCount}</span>
            </div>
            <div className="rounded-xl glass border border-border/20 px-4 py-4 flex items-center justify-between card-sm">
              <span className="text-xs text-text-tertiary font-medium">Avg. completion</span>
              <span className="text-sm font-bold text-text tabular-nums">{avgProgress}%</span>
            </div>
            <div className="rounded-xl glass border border-border/20 px-4 py-4 flex items-center justify-between card-sm">
              <span className="text-xs text-text-tertiary font-medium">Total tasks</span>
              <span className="text-sm font-bold text-text tabular-nums">{totalTasks}</span>
            </div>
          </div>
        </section>
      )}

      {/* ── Dialog ── */}
      <ProjectDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditingProject(null)
        }}
        project={
          editingProject
            ? {
                id: editingProject.id,
                name: editingProject.name,
                description: editingProject.description || "",
                color: editingProject.color,
                deadline: editingProject.deadline || "",
                status: editingProject.status,
              }
            : null
        }
      />
    </div>
  )
}
