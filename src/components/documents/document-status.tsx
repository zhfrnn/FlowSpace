import { FileText, CheckCircle, Loader2, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type Status = "uploaded" | "processing" | "ready" | "failed"

const statusConfig: Record<Status, { label: string; icon: typeof CheckCircle; color: string }> = {
  uploaded: { label: "Pending", icon: FileText, color: "text-text-tertiary" },
  processing: { label: "Processing", icon: Loader2, color: "text-yellow-500" },
  ready: { label: "Ready", icon: CheckCircle, color: "text-green-500" },
  failed: { label: "Failed", icon: AlertCircle, color: "text-red-500" },
}

export function DocumentStatus({ status }: { status: Status }) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", config.color)}>
      <Icon className={cn("w-3.5 h-3.5", status === "processing" && "animate-spin")} />
      {config.label}
    </span>
  )
}
