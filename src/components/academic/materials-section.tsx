"use client"

import { useState, useCallback } from "react"
import { BookOpen, Video, Sparkles } from "lucide-react"
import { DocumentUpload } from "@/components/documents/document-upload"
import { DocumentList } from "@/components/documents/document-list"
import type { Document } from "@/lib/documents/types"

interface Props {
  subjectId: string
  initialDocuments: Document[]
  onDocumentsChange?: (docs: Document[]) => void
}

export function MaterialsSection({ subjectId, initialDocuments, onDocumentsChange }: Props) {
  const [documents, setDocuments] = useState(initialDocuments)

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/documents?subjectId=${subjectId}`)
    const json = await res.json()
    const docs = json.documents ?? []
    setDocuments(docs)
    onDocumentsChange?.(docs)
  }, [subjectId, onDocumentsChange])

  // ponytail: optimistic insert — show docs as "processing" immediately
  const handleUploadStart = useCallback((fileNames: string[]) => {
    const placeholders: Document[] = fileNames.map((name, i) => ({
      id: `temp-${Date.now()}-${i}`,
      user_id: "",
      subject_id: subjectId,
      file_name: name,
      file_type: "",
      file_size: null,
      status: "processing" as const,
      page_count: null,
      error_message: null,
      source_url: null,
      thumbnail_url: null,
      channel_name: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))
    setDocuments((prev) => [...placeholders, ...prev])
  }, [subjectId])

  const hasDocuments = documents.length > 0

  return (
    <div className="space-y-4">
      {/* Guide message - only shows when no documents */}
      {!hasDocuments && (
        <div className="rounded-xl border border-dashed border-border bg-surface p-6 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-accent" />
          </div>
          <div>
            <p className="text-sm font-medium text-text">Upload study materials</p>
            <p className="text-xs text-text-secondary mt-1">
              Upload PDFs, Word docs, Excel sheets, PowerPoint, text files, or paste YouTube links to enable Quiz and Flashcards.
            </p>
          </div>
          <div className="flex items-center justify-center gap-4 text-xs text-text-tertiary flex-wrap">
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              PDF / Word / Text
            </span>
            <span className="flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5" />
              YouTube Video
            </span>
          </div>
        </div>
      )}

      <DocumentUpload subjectId={subjectId} onUploaded={refresh} onUploadStart={handleUploadStart} />
      <DocumentList documents={documents} onRefresh={refresh} />
    </div>
  )
}
