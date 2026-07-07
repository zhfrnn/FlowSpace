"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

export function HeroSection({ displayName: _initialName }: { displayName: string | null }) {
  const [greeting, setGreeting] = useState("")
  const [name, setName] = useState("")

  useEffect(() => {
    const hour = new Date().getHours()
    const g = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
    setGreeting(g)

    async function fetchUser() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const fullName = user?.user_metadata?.full_name as string | undefined
      setName(fullName?.split(" ")[0] || "there")
    }
    fetchUser()
  }, [])

  if (!greeting) return null

  return (
    <div className="page-header">
      <h1 className="text-hero font-semibold text-text tracking-tight">
        {greeting}, {name}
      </h1>
      <p className="text-sm text-text-secondary mt-1">
        Here&apos;s your productivity overview.
      </p>
    </div>
  )
}
