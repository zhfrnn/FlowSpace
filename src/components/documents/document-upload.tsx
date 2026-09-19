"use client"

import { useState, useRef, useCallback } from "react"
import { Upload, FileText, X, Loader2, Link, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
]

const ACCEPT_EXT = ".pdf,.docx,.xlsx,.pptx,.txt"

interface Props {
  subjectId: string
  onUploaded: () => void
  onUploadStart?: (fileNames: string[]) => void
}

export function DocumentUpload({ subjectId, onUploaded, onUploadStart }: Props) {
  const [mode, setMode] = useState<"file" | "youtube">("file")
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [youtubeUrl, setYoutubeUrl] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback((files: FileList | File[]) => {
    const supported = Array.from(files).filter((f) => ALLOWED_MIME_TYPES.includes(f.type))
    if (supported.length === 0) {
      toast.error("Only PDF, Word, Excel, PowerPoint, and Text files are allowed")
      return
    }
    const oversized = supported.filter((f) => f.size > 10 * 1024 * 1024)
    if (oversized.length > 0) {
      toast.error(`${oversized.length} file(s) exceed 10MB limit`)
      return
    }
    setSelectedFiles((prev) => [...prev, ...supported])
  }, [])

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return
    setIsUploading(true)
    onUploadStart?.(selectedFiles.map((f) => f.name))

    try {
      const formData = new FormData()
      formData.append("subjectId", subjectId)
      for (const file of selectedFiles) {
        formData.append("files", file)
      }

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Upload failed")
        return
      }

      if (data.documentIds?.length > 0) {
        toast.success(`${data.documentIds.length} file(s) uploaded and processed successfully`)
        onUploaded()
      }

      if (data.errors?.length > 0) {
        for (const err of data.errors) {
          toast.error(`${err.file}: ${err.error}`)
        }
      }
    } catch {
      toast.error("Upload failed")
    } finally {
      setIsUploading(false)
      setSelectedFiles([])
    }
  }

  const handleYouTubeSubmit = async () => {
    if (!youtubeUrl.trim()) return
    setIsUploading(true)

    try {
      const res = await fetch("/api/documents/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, url: youtubeUrl.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || "Failed to process YouTube video")
        return
      }

      toast.success("YouTube video processed successfully")
      setYoutubeUrl("")
      onUploaded()
    } catch {
      toast.error("Failed to process YouTube video")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="space-y-3">
      {/* Mode Toggle */}
      <div className="flex gap-1 p-1 rounded-lg bg-border/30">
        <button
          onClick={() => setMode("file")}
          className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
            mode === "file"
              ? "bg-card text-text shadow-sm"
              : "text-text-tertiary hover:text-text-secondary"
          }`}
        >
          <FileText className="w-4 h-4" />
          File
        </button>
        <button
          onClick={() => setMode("youtube")}
          className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
            mode === "youtube"
              ? "bg-card text-text shadow-sm"
              : "text-text-tertiary hover:text-text-secondary"
          }`}
        >
          <Video className="w-4 h-4" />
          YouTube
        </button>
      </div>

      {mode === "file" ? (
        <>
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              handleFiles(e.dataTransfer.files)
            }}
            onClick={() => inputRef.current?.click()}
            className={`flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
              isDragging
                ? "border-primary-light bg-primary-light/5"
                : "border-border hover:border-border/80 hover:bg-border/5"
            }`}
          >
            <Upload className="w-8 h-8 text-text-tertiary" />
            <p className="text-sm text-text-secondary">
              Drop files here or <span className="text-primary-light font-medium">browse</span>
            </p>
            <p className="text-xs text-text-tertiary">PDF, Word, Excel, PowerPoint, Text (max 10MB)</p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_EXT}
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleFiles(e.target.files)
              e.target.value = ""
            }}
          />

          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              {selectedFiles.map((file, i) => (
                <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border">
                  <FileText className="w-4 h-4 text-text-tertiary shrink-0" />
                  <span className="text-sm text-text truncate flex-1">{file.name}</span>
                  <span className="text-xs text-text-tertiary shrink-0">
                    {(file.size / 1024).toFixed(0)}KB
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile(i) }}
                    className="p-1 rounded hover:bg-border/30 text-text-tertiary hover:text-text transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <Button
                onClick={handleUpload}
                disabled={isUploading}
                variant="primary"
                size="sm"
                className="w-full gap-2"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading & processing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Upload {selectedFiles.length} file(s)
                  </>
                )}
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="space-y-3">
            <div className="relative">
              <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
              <input
                type="url"
                placeholder="YouTube URL or video ID"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleYouTubeSubmit()}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-card border border-border text-text text-sm placeholder:text-text-tertiary focus:outline-none focus:border-primary-light/50"
              />
            </div>

            <Button
              onClick={handleYouTubeSubmit}
              disabled={isUploading || !youtubeUrl.trim()}
              variant="primary"
              size="sm"
              className="w-full gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Video className="w-4 h-4" />
                  Add YouTube Video
                </>
              )}
            </Button>

            <p className="text-xs text-text-tertiary text-center">
              Transcript will be extracted automatically from the video
            </p>
          </div>
        </>
      )}
    </div>
  )
}
