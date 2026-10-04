"use client"

import Link from "next/link"
import { Logo } from "@/components/ui/logo"

const productLinks = [
  { label: "Product Architecture", href: "#features" },
  { label: "Academic Hub", href: "#academic" },
  { label: "AI Research Assistant", href: "#ai" },
  { label: "Gamified Workspaces", href: "#gamification" },
  { label: "Pricing Plans", href: "#cta" },
]

const resourceLinks = [
  { label: "Documentation", href: "#" },
  { label: "Student Discounts", href: "#" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Security Architecture", href: "#" },
]

export function Footer() {
  return (
    <footer className="border-t border-border/50 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between gap-10 mb-10">
          {/* Brand */}
          <div className="max-w-xs">
            <Link href="/" className="flex items-center gap-2 mb-3">
              <Logo variant="icon" size="sm" />
              <span className="text-sm font-semibold text-text">FlowSpace</span>
            </Link>
            <p className="text-meta text-text-secondary leading-relaxed">
              AI-powered academic productivity workspace. One connected system for tasks, focus, habits, and intelligent learning.
            </p>
          </div>

          {/* Link columns */}
          <div className="flex flex-col sm:flex-row gap-8 sm:gap-16">
            <div>
              <h4 className="text-meta font-semibold text-text mb-3 uppercase tracking-wider">Product</h4>
              <ul className="space-y-2">
                {productLinks.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-meta text-text-secondary hover:text-primary-light transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-meta font-semibold text-text mb-3 uppercase tracking-wider">Resources</h4>
              <ul className="space-y-2">
                {resourceLinks.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("/") ? (
                      <Link
                        href={link.href}
                        className="text-meta text-text-secondary hover:text-primary-light transition-colors"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-meta text-text-secondary hover:text-primary-light transition-colors"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-meta text-text-tertiary">
            &copy; {new Date().getFullYear()} FlowSpace. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-light" />
            <span className="text-meta text-text-tertiary">All Systems Operational</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
