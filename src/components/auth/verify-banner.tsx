"use client"

import { useState } from "react"
import { GraduationCap } from "lucide-react"

export function VerifyBanner() {
  const [note, setNote] = useState(false)

  return (
    <div className="mt-4 rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-text-secondary">
          Are you an enrolled student or faculty member?
        </p>
        <button
          type="button"
          onClick={() => setNote(true)}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 h-8 rounded-md bg-primary-light text-background text-xs font-semibold hover:bg-primary-light/90 transition-all duration-150 active:scale-[0.97] cursor-pointer"
        >
          <GraduationCap className="w-3.5 h-3.5" />
          Verify .edu <span aria-hidden>&rarr;</span>
        </button>
      </div>
      {note && (
        <p className="mt-2 text-xs text-text-tertiary">Verification opens soon.</p>
      )}
    </div>
  )
}
