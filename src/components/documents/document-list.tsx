"use client"

import { useState } from "react"
import { FileText, Trash2, Calendar, Hash, Play, FileSpreadsheet, Presentation, FileType } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DocumentStatus } from "./document-status"
import { toast } from "sonner"
import type { Document } from "@/lib/documents/types"

interface Props {
  documents: Document[]
  onRefresh: () => void
}

export function DocumentList({ documents, onRefresh }: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (doc: Document) => {
    if (!confirm(`Delete "${doc.file_name}"? This cannot be undone.`)) return
    setDeletingId(doc.id)

    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" })
      const data = await res.json()

      if (res.ok && data.success) {
        toast.success("Document deleted")
        onRefresh()
      } else {
        toast.error(data.error || "Failed to delete")
      }
    } catch {
      toast.error("Failed to delete")
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

  const formatSize = (bytes: number | null) => {
    if (!bytes) return ""
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  }

  const getFileIcon = (fileType: string | null) => {
    if (!fileType) return { icon: FileText, color: "text-primary-light" }
    if (fileType.includes("spreadsheet") || fileType.includes("excel")) return { icon: FileSpreadsheet, color: "text-emerald-500" }
    if (fileType.includes("presentation") || fileType.includes("powerpoint")) return { icon: Presentation, color: "text-orange-500" }
    if (fileType.includes("wordprocessing") || fileType.includes("word")) return { icon: FileType, color: "text-blue-500" }
    if (fileType === "text/plain") return { icon: FileText, color: "text-text-tertiary" }
    return { icon: FileText, color: "text-primary-light" }
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-8">
        <FileText className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
        <p className="text-sm text-text-secondary">No materials uploaded yet</p>
        <p className="text-xs text-text-tertiary mt-1">Upload files or YouTube videos to get started</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center gap-3 px-4 py-3 rounded-xl bg-card border border-border hover:border-border/80 transition-colors"
        >
          {doc.thumbnail_url ? (
            <div className="w-16 h-9 rounded-lg overflow-hidden bg-border/30 shrink-0 relative">
              <img src={doc.thumbnail_url} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <Play className="w-3.5 h-3.5 text-white fill-white" />
              </div>
            </div>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
              {(() => {
                const { icon: Icon, color } = getFileIcon(doc.file_type)
                return <Icon className={`w-4.5 h-4.5 ${color}`} />
              })()}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text truncate">{doc.file_name}</p>
            <div className="flex items-center gap-3 mt-0.5">
              {doc.channel_name && (
                <span className="text-xs text-text-tertiary truncate">{doc.channel_name}</span>
              )}
              <span className="text-xs text-text-tertiary flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {formatDate(doc.created_at)}
              </span>
              {doc.file_size && (
                <span className="text-xs text-text-tertiary">{formatSize(doc.file_size)}</span>
              )}
            </div>
          </div>

          <DocumentStatus status={doc.status} />

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => handleDelete(doc)}
            disabled={deletingId === doc.id}
            className="text-text-tertiary hover:text-danger shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ))}
    </div>
  )
}
