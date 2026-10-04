"use client"

import Link from "next/link"
import { Logo } from "@/components/ui/logo"
import { Button } from "@/components/ui/button"
import { InstallButton } from "@/components/pwa/install-button"

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "Academic Hub", href: "#academic" },
  { label: "AI Tools", href: "#ai" },
  { label: "Gamification", href: "#gamification" },
  { label: "Pricing", href: "#cta" },
]

export function LandingNav() {
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Logo variant="icon" size="sm" />
          <span className="text-sm font-semibold text-text">FlowSpace</span>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="px-3 py-2 text-sm text-text-secondary hover:text-primary-light transition-colors rounded-lg hover:bg-primary/5"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link href="/login" className="hidden sm:inline-flex">
            <Button variant="ghost" size="sm">Log In</Button>
          </Link>
          <InstallButton variant="ghost" size="sm" />
          <Link href="/login?mode=signup">
            <Button variant="primary" size="sm">Get Started Free</Button>
          </Link>
        </div>
      </div>
    </nav>
  )
}
