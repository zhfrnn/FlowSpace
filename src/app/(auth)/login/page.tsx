"use client"

import { Suspense } from "react"
import { AuthCard } from "@/components/auth/auth-card"
import { AuthHeader } from "@/components/auth/auth-header"
import { AuthFooter } from "@/components/auth/auth-footer"
import { SearchParamsMessage } from "@/components/auth/search-params-handler"

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AuthHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-4">
        <div className="w-full max-w-[480px]">
          <Suspense>
            <SearchParamsMessage />
            <AuthCard />
          </Suspense>
        </div>
      </main>
      <AuthFooter />
    </div>
  )
}
