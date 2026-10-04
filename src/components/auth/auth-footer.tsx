import { ShieldCheck, Lock, BadgeCheck } from "lucide-react"

const badges = [
  { icon: ShieldCheck, label: "End-to-end encrypted academic data" },
  { icon: Lock, label: "Local RAG privacy preservation" },
  { icon: BadgeCheck, label: "SOC2 Type II Certified" },
]

const links = ["Privacy Policy", "Terms of Service", "Documentation", "Help Center"]

export function AuthFooter() {
  return (
    <footer className="border-t border-border/50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="hidden sm:flex flex-wrap items-center justify-start gap-x-4 gap-y-1.5">
          {badges.map((badge) => {
            const Icon = badge.icon
            return (
              <span key={badge.label} className="flex items-center gap-1.5 text-[11px] text-text-tertiary">
                <Icon className="w-3 h-3 shrink-0 text-primary-light/70" />
                {badge.label}
              </span>
            )
          })}
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          {links.map((label) => (
            <a
              key={label}
              href="#"
              className="text-tiny text-text-secondary hover:text-primary-light transition-colors"
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
