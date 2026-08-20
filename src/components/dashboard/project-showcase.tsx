import Link from "next/link"
import { FolderKanban, ArrowRight, Calendar, CheckCircle2, ListTodo } from "lucide-react"
import type { ProjectData } from "@/lib/dashboard/queries"

function getProgressColor(progress: number): string {
  if (progress >= 80) return "var(--color-primary-light)"
  if (progress >= 50) return "var(--color-warning)"
  if (progress >= 25) return "var(--color-info)"
  return "var(--color-text-tertiary)"
}

const statusMeta: Record<string, { label: string; color: string }> = {
  active: { label: "Active", color: "var(--color-primary-light)" },
  completed: { label: "Completed", color: "var(--color-info)" },
  archived: { label: "Archived", color: "var(--color-text-tertiary)" },
}

interface ProjectShowcaseProps {
  projects: ProjectData[]
}

export function ProjectShowcase({ projects }: ProjectShowcaseProps) {
  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Projects</h2>
        <Link
          href="/projects"
          className="flex items-center gap-1.5 text-xs text-text-tertiary hover:text-text transition-colors font-medium"
        >
          View all
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="flex flex-col gap-2 flex-1">
{projects.length === 0 ? (
        <Link
          href="/projects"
          className="flex flex-col flex-1 items-center justify-center py-14 px-5 rounded-xl bg-card border border-border border-dashed hover:border-primary-light/20 hover:bg-primary-light/[0.02] transition-all duration-200 group"
        >
            <div className="w-12 h-12 rounded-xl bg-border/20 flex items-center justify-center mb-3 group-hover:bg-primary-light/10 group-hover:scale-105 transition-all duration-200">
              <FolderKanban className="w-6 h-6 text-text-tertiary/40 group-hover:text-primary-light transition-colors" />
            </div>
            <p className="text-sm font-medium text-text-secondary group-hover:text-text transition-colors">
              Create your first project
            </p>
            <p className="text-xs text-text-tertiary mt-1 group-hover:text-text-secondary/70 transition-colors">
              Organize your tasks into projects
            </p>
          </Link>
        ) : (
          projects.map((project) => {
            const pct = project.progress
            const color = getProgressColor(pct)
            const status = statusMeta[project.status] || { label: project.status, color: "var(--color-text-tertiary)" }
            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="block rounded-xl bg-card border border-border hover:border-border-light hover:bg-card-hover transition-all duration-200 p-5 group"
              >
                {/* Top row: dot + name + status */}
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-[10px] h-[10px] rounded-full shrink-0 ring-2 ring-border/30"
                    style={{ backgroundColor: project.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text group-hover:text-primary-light transition-colors truncate">
                      {project.name}
                    </p>
                  </div>
                  <span
                    className="text-tiny font-medium px-2 py-0.5 rounded-md shrink-0"
                    style={{ backgroundColor: `${status.color}15`, color: status.color }}
                  >
                    {status.label}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex-1 h-2 rounded-full bg-border/40 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                  <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color }}>
                    {pct}%
                  </span>
                </div>

                {/* Metadata row */}
                <div className="flex items-center gap-2 text-tiny text-text-tertiary">
                  <span className="flex items-center gap-1">
                    <ListTodo className="w-3 h-3" />
                    <span>{project.taskCount} tasks</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{project.completedCount} done</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{project.deadline ? `Due ${new Date(project.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "No deadline"}</span>
                  </span>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </section>
  )
}
