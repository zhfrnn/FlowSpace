"use client"

import { Suspense } from "react"
import { AuthCard } from "@/components/auth/auth-card"
import { SearchParamsMessage } from "@/components/auth/search-params-handler"

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-[520px]">
        <Suspense>
          <SearchParamsMessage />
        </Suspense>
        <AuthCard />
      </div>
    </div>
  )
}
