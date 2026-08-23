"use client"

import { Suspense } from "react"
import { BrandShowcase } from "@/components/auth/brand-showcase"
import { AuthCard } from "@/components/auth/auth-card"
import { SearchParamsMessage } from "@/components/auth/search-params-handler"

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 sm:px-6 lg:px-12">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col lg:grid lg:grid-cols-2 gap-8 lg:gap-16 py-8 sm:py-12 lg:py-16">
        <div className="flex items-center justify-center lg:justify-start">
          <BrandShowcase />
        </div>
        <div className="flex items-center justify-center flex-col">
          <Suspense>
            <SearchParamsMessage />
          </Suspense>
          <AuthCard />
        </div>
      </div>
    </div>
  )
}
