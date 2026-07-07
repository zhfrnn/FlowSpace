"use client"

import { BrandShowcase } from "@/components/auth/brand-showcase"
import { AuthCard } from "@/components/auth/auth-card"

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 sm:px-6 lg:px-12">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col lg:grid lg:grid-cols-2 gap-8 lg:gap-16 py-8 sm:py-12 lg:py-16">
        <div className="flex items-center justify-center lg:justify-start">
          <BrandShowcase />
        </div>
        <div className="flex items-center justify-center">
          <AuthCard />
        </div>
      </div>
    </div>
  )
}
