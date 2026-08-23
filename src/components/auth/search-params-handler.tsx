"use client"

import { useSearchParams } from "next/navigation"
import { Mail } from "lucide-react"

export function SearchParamsMessage() {
  const searchParams = useSearchParams()
  const message = searchParams.get("message")

  if (!message) return null

  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-primary-light/10 border border-primary-light/20 text-sm text-primary-light mb-4">
      <Mail className="w-4 h-4 shrink-0" />
      <p>{message}</p>
    </div>
  )
}
