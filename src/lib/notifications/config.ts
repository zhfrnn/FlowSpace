import { ListTodo, FolderKanban, Target, Timer, Sparkles, Settings } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export const typeConfig: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  task: { icon: ListTodo, color: "text-primary-light", bg: "bg-primary-light/10" },
  project: { icon: FolderKanban, color: "text-info", bg: "bg-info/10" },
  habit: { icon: Target, color: "text-warning", bg: "bg-warning/10" },
  focus: { icon: Timer, color: "text-accent-purple", bg: "bg-accent-purple/10" },
  system: { icon: Settings, color: "text-text-tertiary", bg: "bg-text-tertiary/10" },
  ai: { icon: Sparkles, color: "text-[#EC4899]", bg: "bg-[#EC4899]/10" },
}

export function timeAgo(dateStr: string): string {
  const now = Date.now()
  const diff = now - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
