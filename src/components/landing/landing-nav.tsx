"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import { Logo } from "@/components/ui/logo"
import { Button } from "@/components/ui/button"

const InstallButton = dynamic(() => import("@/components/pwa/install-button").then(m => ({ default: m.InstallButton })), { ssr: false })

export function LandingNav() {
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Logo variant="icon" size="sm" />
          <span className="text-sm font-semibold text-text">FlowSpace</span>
        </Link>
        <div className="flex items-center gap-2">
          <InstallButton variant="ghost" size="sm" className="hidden sm:flex" />
          <Link href="/login">
            <Button variant="ghost" size="sm">Login</Button>
          </Link>
          <Link href="/login?mode=signup">
            <Button variant="primary" size="sm">Sign Up</Button>
          </Link>
        </div>
      </div>
    </nav>
  )
}
