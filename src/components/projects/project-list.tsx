"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import {
  Plus,
  FolderKanban,
  Trash2,
  Edit3,
  CheckCircle2,
  ListTodo,
  CalendarDays,
  Folder,
  BarChart3,
  Clock,
  Trophy,
  MoreHorizontal,
} from "lucide-react"
import { motion } from "framer-motion"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { StatsCard } from "@/components/ui/stats-card"
import { Select } from "@/components/ui/select"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ProjectDialog } from "@/components/projects/project-dialog"
import { useProjects, useDeleteProject } from "@/lib/query/hooks"
import type { ProjectWithProgress } from "@/lib/projects/queries"
import { cn, formatDateShort, formatDateKey } from "@/lib/utils"

const statusMeta = {
  active: { label: "Active", variant: "success" as const },
  completed: { label: "Completed", variant: "info" as const },
  archived: { label: "Archived", variant: "neutral" as const },
}

type SortKey = "deadline" | "progress" | "name"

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

        <div className="shrink-0 ml-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="p-1.5 rounded-lg hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer max-md:opacity-100 opacity-0 group-hover:opacity-100"
                title="More actions"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEdit(project)}>
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => onDelete(project.id)}
                className="text-danger focus:text-danger"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {project.deadline && (
        <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-3">
          <CalendarDays className="w-3.5 h-3.5 shrink-0" />
          <span>Due {formatDateShort(project.deadline)}</span>
        </div>
      )}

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

      {project.nextTask && (
        <div className="rounded-lg bg-border/20 border border-border/30 px-3 py-2 mb-4">
          <p className="text-tiny text-text-tertiary font-medium mb-0.5">Next deliverable</p>
          <p className="text-xs text-text-secondary line-clamp-1 leading-snug">
            {project.nextTask.title}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-border/20 mt-auto gap-2">
        <div className="flex items-center gap-3 text-tiny text-text-tertiary min-w-0">
          <span className="flex items-center gap-1 shrink-0">
            <ListTodo className="w-3 h-3" />
            {project.taskCount} task{project.taskCount !== 1 ? "s" : ""}
          </span>
        </div>
        <Badge variant={statusMeta[project.status].variant} className="shrink-0">
          {statusMeta[project.status].label}
        </Badge>
      </div>
    </motion.div>
  )
}

// ── ProjectList Component ────────────────────────────────────────────

export function ProjectList({ projects }: { projects: ProjectWithProgress[] }) {
  const { data } = useProjects(projects)
  const localProjects = data ?? projects
  const deleteMutation = useDeleteProject()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectWithProgress | null>(null)
  const [activeTab, setActiveTab] = useState<string>("all")
  const [sortBy, setSortBy] = useState<SortKey>("deadline")

  const activeCount = useMemo(
    () => localProjects.filter((p) => p.status === "active").length,
    [localProjects]
  )
  const completedCount = useMemo(
    () => localProjects.filter((p) => p.status === "completed").length,
    [localProjects]
  )
  const archivedCount = useMemo(
    () => localProjects.filter((p) => p.status === "archived").length,
    [localProjects]
  )

  const avgProgress = useMemo(
    () => localProjects.length > 0
      ? Math.round(localProjects.reduce((sum, p) => sum + p.progress, 0) / localProjects.length)
      : 0,
    [localProjects]
  )

  const upcomingDeadlines = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const limit = new Date(today)
    limit.setDate(limit.getDate() + 14)
    return localProjects
      .filter((p) => {
        if (p.status !== "active" || !p.deadline) return false
        const d = new Date(p.deadline)
        return d >= today && d <= limit
      })
      .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
  }, [localProjects])

  const filtered = useMemo(() => {
    let list = localProjects
    if (activeTab !== "all") list = list.filter((p) => p.status === activeTab)
    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name)
      if (sortBy === "progress") return b.progress - a.progress
      const ad = a.deadline ? new Date(a.deadline).getTime() : Infinity
      const bd = b.deadline ? new Date(b.deadline).getTime() : Infinity
      return ad - bd
    })
  }, [localProjects, activeTab, sortBy])

  const tabs = useMemo(() => [
    { id: "all", label: "All Projects", count: localProjects.length },
    { id: "active", label: "Active", count: activeCount },
    { id: "completed", label: "Completed", count: completedCount },
    { id: "archived", label: "Archived", count: archivedCount },
  ], [localProjects.length, activeCount, completedCount, archivedCount])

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

  const nextDeadline = upcomingDeadlines[0]

  return (
    <div className="page-section">
      {/* ══ HEADER ══ */}
      <PageHeader
        title="Projects & Initiatives"
        subtitle="Track semester coursework, research milestones, engineering labs, and personal projects."
        action={
          <Button onClick={handleCreate} variant="primary" className="gap-2">
            <Plus className="w-4 h-4" />
            New Project
          </Button>
        }
      />

      {/* ══ STATS — 4 cards ══ */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatsCard
            icon={Folder}
            title="Active Projects"
            value={activeCount}
            accentColor="var(--color-primary-light)"
            iconBg="bg-primary-light/10"
            iconColor="text-primary-light"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
          <StatsCard
            icon={BarChart3}
            title="Average Progress"
            value={`${avgProgress}%`}
            accentColor="var(--color-info)"
            iconBg="bg-info/10"
            iconColor="text-info"
            valueColor={avgProgress >= 50 ? "text-success" : "text-text"}
            gradient="linear-gradient(135deg, var(--color-info) 0%, #1D4ED8 50%, transparent 100%)"
          />
          <StatsCard
            icon={Clock}
            title="Upcoming Deadlines"
            value={upcomingDeadlines.length}
            meta={nextDeadline ? `Next: ${formatDateShort(nextDeadline.deadline!)}` : undefined}
            accentColor="var(--color-warning)"
            iconBg="bg-warning/10"
            iconColor="text-warning"
            valueColor={upcomingDeadlines.length > 0 ? "text-warning" : "text-text"}
            gradient="linear-gradient(135deg, var(--color-warning) 0%, #B45309 50%, transparent 100%)"
          />
          <StatsCard
            icon={Trophy}
            title="Completed"
            value={completedCount}
            accentColor="var(--color-primary-light)"
            iconBg="bg-success/10"
            iconColor="text-success"
            gradient="linear-gradient(135deg, var(--color-primary-light) 0%, var(--color-primary) 50%, transparent 100%)"
          />
        </div>
      </section>

      {/* ══ TABS + SORT ══ */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <AcademicTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              layoutId="projects-tab-indicator"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0 pb-1">
            <span className="text-xs text-text-tertiary">Sort:</span>
            <Select
              value={sortBy}
              onChange={(v) => setSortBy(v as SortKey)}
              options={[
                { value: "deadline", label: "Deadline (Nearest)" },
                { value: "progress", label: "Progress" },
                { value: "name", label: "Name" },
              ]}
              className="h-9 px-3 rounded-xl bg-card border border-border text-sm text-text hover:border-border-light transition-colors"
            />
          </div>
        </div>
      </section>

      {/* ══ GRID ══ */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-text-secondary">
            {filtered.length} project{filtered.length !== 1 ? "s" : ""}
          </p>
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
              {activeTab !== "all" ? "No matching projects" : "No projects yet"}
            </h3>
            <p className="text-sm text-text-tertiary mt-1.5 text-center max-w-sm">
              {activeTab !== "all"
                ? "Try adjusting your filter to find what you're looking for."
                : "Create your first project to start organizing tasks and tracking progress."}
            </p>
            {activeTab === "all" && (
              <Button onClick={handleCreate} variant="primary" className="mt-6 gap-2">
                <Plus className="w-4 h-4" />
                New Project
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
