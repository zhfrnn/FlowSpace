"use client"

import Link from "next/link"
import { Logo } from "@/components/ui/logo"

export function AuthHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Logo variant="icon" size="sm" />
          <span className="text-sm font-semibold text-text">FlowSpace</span>
          <span className="w-1.5 h-1.5 rounded-full bg-primary-light animate-pulse" aria-hidden />
        </Link>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-xs text-text-tertiary">
            Academic &amp; Personal Productivity
          </span>
          <Link
            href="/"
            className="text-sm text-text-secondary hover:text-primary-light transition-colors"
          >
            <span aria-hidden>&larr;</span> Back to Flowspace
          </Link>
        </div>
      </div>
    </header>
  )
}
