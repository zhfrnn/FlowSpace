"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import * as Tooltip from "@radix-ui/react-tooltip"
import {
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  FileText,
  Target,
  Timer,
  CalendarDays,
  GraduationCap,
  Sparkles,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { signOut } from "@/lib/auth/actions"
import { Logo } from "@/components/ui/logo"

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: ListTodo, label: "Tasks", href: "/tasks" },
  { icon: CalendarDays, label: "Calendar", href: "/calendar" },
  { icon: Sparkles, label: "Day Planner", href: "/ai-planner" },
  { icon: FolderKanban, label: "Projects", href: "/projects" },
  { icon: FileText, label: "Notes", href: "/notes" },
  { icon: GraduationCap, label: "Academic", href: "/academic" },
  { icon: Target, label: "Habits", href: "/habits" },
  { icon: Timer, label: "Focus", href: "/focus" },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  isMobile: boolean
  isTablet?: boolean
  mobileOpen: boolean
  onMobileClose: () => void
}

function NavItem({
  item,
  isActive,
  collapsed,
  isMobile,
  onClose,
}: {
  item: (typeof navItems)[number]
  isActive: boolean
  collapsed: boolean
  isMobile: boolean
  onClose: () => void
}) {
  const Icon = item.icon
  const content = (
    <Link
      href={item.href}
      onClick={onClose}
      className={cn(
        "relative flex items-center w-full rounded-xl text-sm font-medium transition-all duration-150 group",
        collapsed && !isMobile ? "justify-center h-11 w-11 mx-auto" : "gap-3.5 px-5 h-11"
      )}
    >
      {isActive && (
        <motion.div
          layoutId="activeIndicator"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-primary-light shadow-glow"
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
        />
      )}
      {isActive && collapsed && !isMobile && (
        <div className="absolute inset-0 rounded-xl bg-primary-light/[0.08]" />
      )}

      <div
        className={cn(
          "flex items-center justify-center w-5 h-5 shrink-0 transition-colors",
          isActive ? "text-primary-light" : "text-text-tertiary group-hover:text-text"
        )}
      >
        <Icon className="w-full h-full" />
      </div>

      <AnimatePresence>
        {(!collapsed || isMobile) && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={cn(
              "truncate text-sm",
              isActive ? "text-text font-semibold" : "text-text-secondary group-hover:text-text"
            )}
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  )

  if (collapsed && !isMobile) {
    return (
      <Tooltip.Provider delayDuration={200}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>{content}</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              side="right"
              sideOffset={12}
              className="z-[100] px-3 py-1.5 rounded-xl bg-tooltip border border-border text-[13px] text-text shadow-elevated select-none animate-scale-in origin-left"
            >
              {item.label}
              <Tooltip.Arrow className="fill-[var(--color-tooltip)]" />
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
    )
  }

  return content
}

export function Sidebar({ collapsed, onToggle, isMobile, mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMounted(true) }, [])

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center h-16 px-7 border-b border-border shrink-0">
        <div className={cn("flex items-center", collapsed && !isMobile && "mx-auto")}>
          <Logo variant="icon" size="sm" />
          <AnimatePresence>
            {(!collapsed || isMobile) && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="ml-3 text-base font-bold text-text tracking-tight"
              >
                FlowSpace
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {isMobile && (
          <button
            onClick={onMobileClose}
            className="ml-auto p-1.5 rounded-md hover:bg-border/30 text-text-secondary hover:text-text transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-6 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {(!collapsed || isMobile) && <div className="text-tiny font-semibold text-text-tertiary/50 uppercase tracking-widest px-6 mb-2">Menu</div>}
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <NavItem
              key={item.href}
              item={item}
              isActive={isActive}
              collapsed={collapsed}
              isMobile={isMobile}
              onClose={isMobile ? onMobileClose : () => {}}
            />
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-border/50 py-2 px-6 space-y-0.5">
        {(!collapsed || isMobile) && <div className="text-tiny font-semibold text-text-tertiary/50 uppercase tracking-widest px-6 mb-2">Workspace</div>}
        <Link
          href="/settings"
          onClick={isMobile ? onMobileClose : undefined}
          className={cn(
            "relative flex items-center w-full rounded-xl text-sm font-medium transition-all duration-150 group",
        collapsed && !isMobile ? "justify-center h-11 w-11 mx-auto" : "gap-3.5 px-5 h-11"
          )}
        >
          <Settings className="w-5 h-5 shrink-0 text-text-tertiary group-hover:text-text transition-colors" />
          <AnimatePresence>
            {(!collapsed || isMobile) && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="truncate text-sm text-text-secondary group-hover:text-text"
              >
                Settings
              </motion.span>
            )}
          </AnimatePresence>
        </Link>

        {!isMobile && (
          <button
            onClick={onToggle}
            className="flex items-center justify-center w-full h-11 rounded-xl text-text-tertiary hover:text-text hover:bg-border/20 transition-all duration-150 cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}

        <form action={signOut}>
          <button
            type="submit"
            className={cn(
              "flex items-center w-full h-11 rounded-xl text-text-tertiary hover:text-danger hover:bg-danger/5 transition-all duration-150 cursor-pointer",
              collapsed && !isMobile ? "justify-center" : "gap-3.5 px-5"
            )}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <AnimatePresence>
              {(!collapsed || isMobile) && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-sm"
                >
                  Sign out
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </form>
      </div>
    </div>
  )

  if (isMobile) {
    return (
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-30 bg-black/70"
              onClick={onMobileClose}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] as const }}
              className="fixed left-0 top-0 z-40 h-screen w-[260px] border-r border-border bg-sidebar flex flex-col shadow-elevated"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    )
  }

  if (!mounted) {
    return (
      <aside className="h-screen border-r border-border bg-sidebar flex flex-col w-[260px] shrink-0" />
    )
  }

  const sidebarWidth = collapsed ? 72 : 260

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarWidth }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] as const }}
      className="h-screen border-r border-border bg-sidebar flex flex-col shrink-0 z-30"
    >
      {sidebarContent}
    </motion.aside>
  )
}