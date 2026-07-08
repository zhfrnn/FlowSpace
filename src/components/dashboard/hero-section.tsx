"use client"

import { useEffect, useState } from "react"

export function HeroSection({ displayName }: { displayName: string | null }) {
  const [greeting, setGreeting] = useState("")

  useEffect(() => {
    const hour = new Date().getHours()
    setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening")
  }, [])

  if (!greeting) return null

  return (
    <div className="page-header">
      <h1 className="text-hero font-semibold text-text tracking-tight">
        {greeting}, {displayName || "there"}
      </h1>
      <p className="text-sm text-text-secondary mt-1">
        Here&apos;s your productivity overview.
      </p>
    </div>
  )
}
