"use client"

import { useSearchParams } from "next/navigation"
import { Mail } from "lucide-react"

export function SearchParamsMessage() {
  const searchParams = useSearchParams()
  const message = searchParams.get("message")
  const error = searchParams.get("error")

  if (error === "auth_failed") {
    return (
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-danger/10 border border-danger/20 text-sm text-danger mb-3">
        <Mail className="w-4 h-4 shrink-0" />
        <p>Authentication failed. Please try again.</p>
      </div>
    )
  }

  if (!message) return null

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-primary-light/10 border border-primary-light/20 text-sm text-primary-light mb-3">
      <Mail className="w-4 h-4 shrink-0" />
      <p>{message}</p>
    </div>
  )
}
