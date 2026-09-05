"use client"

import { useState, useCallback } from "react"
import { BookOpen, Video, Sparkles } from "lucide-react"
import { DocumentUpload } from "@/components/documents/document-upload"
import { DocumentList } from "@/components/documents/document-list"
import type { Document } from "@/lib/documents/types"

interface Props {
  subjectId: string
  initialDocuments: Document[]
}

export function MaterialsSection({ subjectId, initialDocuments }: Props) {
  const [documents, setDocuments] = useState(initialDocuments)

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/documents?subjectId=${subjectId}`)
    const json = await res.json()
    setDocuments(json.documents ?? [])
  }, [subjectId])

  const hasDocuments = documents.length > 0

  return (
    <div className="space-y-4">
      {/*引导 Message - hanya muncul jika belum ada documents */}
      {!hasDocuments && (
        <div className="rounded-xl border border-dashed border-border bg-surface p-6 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-accent" />
          </div>
          <div>
            <p className="text-sm font-medium text-text">Mulai dengan upload materi</p>
            <p className="text-xs text-text-secondary mt-1">
              Upload PDF atau paste link YouTube untuk mengaktifkan fitur Quiz dan Flashcards.
            </p>
          </div>
          <div className="flex items-center justify-center gap-6 text-xs text-text-tertiary">
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              PDF Dokumen
            </span>
            <span className="flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5" />
              YouTube Video
            </span>
          </div>
        </div>
      )}

      <DocumentUpload subjectId={subjectId} onUploaded={refresh} />
      <DocumentList documents={documents} onRefresh={refresh} />
    </div>
  )
}
