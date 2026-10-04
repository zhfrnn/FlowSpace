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
  ChevronDown,
  LogOut,
  X,
  Plus,
  CircleHelp,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { signOut } from "@/lib/auth/actions"
import { Logo } from "@/components/ui/logo"
import { Avatar } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useGamification } from "@/features/gamification/hooks"
import { getLevelLabel } from "@/features/gamification/constants"

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: ListTodo, label: "Tasks", href: "/tasks" },
  { icon: FolderKanban, label: "Projects", href: "/projects" },
  { icon: FileText, label: "Notes", href: "/notes" },
  { icon: Target, label: "Habits", href: "/habits" },
  { icon: Timer, label: "Focus", href: "/focus" },
  { icon: CalendarDays, label: "Calendar", href: "/calendar" },
  { icon: GraduationCap, label: "Academic", href: "/academic" },
  { icon: Sparkles, label: "AI Planner", href: "/ai-planner" },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  isMobile: boolean
  isTablet?: boolean
  mobileOpen: boolean
  onMobileClose: () => void
  user: {
    id?: string
    display_name?: string | null
    avatar_url?: string | null
    email?: string | null
  }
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

export function Sidebar({ collapsed, onToggle, isMobile, mobileOpen, onMobileClose, user }: SidebarProps) {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const { data: gamification } = useGamification(user.id ?? "")

  const initials = (user.display_name || user.email || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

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

      {/* New Focus Session */}
      <div className={cn("pt-4 pb-1 shrink-0", collapsed && !isMobile ? "px-3" : "px-6")}>
        <Link
          href="/focus"
          onClick={isMobile ? onMobileClose : undefined}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl bg-primary-light/10 border border-primary-light/25 text-primary-light text-sm font-semibold hover:bg-primary-light/15 transition-all duration-150",
            collapsed && !isMobile ? "h-11 w-11 mx-auto" : "h-11 w-full"
          )}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>New Focus Session</span>}
        </Link>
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

      {/* Bottom — single profile bar: dropdown holds Settings / Help / Sign out */}
      <div className="border-t border-border/50 py-2 px-4">
        <div className={cn("flex items-center gap-1", collapsed && !isMobile && "flex-col")}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex items-center rounded-xl hover:bg-border/20 transition-all duration-150 cursor-pointer min-w-0",
                  collapsed && !isMobile ? "justify-center w-11 h-11 mx-auto" : "gap-3 flex-1 px-2 py-2"
                )}
              >
                <Avatar
                  src={user.avatar_url || undefined}
                  fallback={initials}
                  className="w-8 h-8 shrink-0"
                />
                {(!collapsed || isMobile) && (
                  <>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="text-sm font-medium text-text truncate leading-tight">
                        {user.display_name || "User"}
                      </p>
                      <p className="text-tiny text-text-tertiary truncate leading-tight mt-0.5">
                        Level {gamification?.currentLevel ?? 1} {getLevelLabel(gamification?.currentLevel ?? 1)}
                      </p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side={collapsed && !isMobile ? "right" : "top"}
              align="start"
              className="w-56"
            >
              <div className="px-3 py-2 font-normal">
                <p className="text-sm font-medium text-text">{user.display_name || "User"}</p>
                <p className="text-xs text-text-secondary mt-0.5">{user.email || ""}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link
                  href="/settings"
                  onClick={isMobile ? onMobileClose : undefined}
                  className="w-full text-sm cursor-pointer"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Link>
              </DropdownMenuItem>
              {/* ponytail: no help page yet */}
              <DropdownMenuItem asChild>
                <a href="#" className="w-full text-sm cursor-pointer">
                  <CircleHelp className="w-4 h-4 mr-2" />
                  Help &amp; Support
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <form action={signOut} className="w-full">
                  <button type="submit" className="w-full text-sm text-danger cursor-pointer flex items-center">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </button>
                </form>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {!isMobile && (
            <button
              onClick={onToggle}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "flex items-center justify-center rounded-xl text-text-tertiary hover:text-text hover:bg-border/20 transition-all duration-150 cursor-pointer shrink-0",
                collapsed ? "w-11 h-11" : "w-9 h-9"
              )}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>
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
      // ponytail: CSS-gate dgn breakpoint md (768px) = threshold isMobile —
      // tanpa ini, SSR/mobile selalu render aside 260px dulu → konten
      // utama terdorong ke kanan setengah layar sampai hydration selesai
      <aside className="hidden md:flex h-screen border-r border-border bg-sidebar flex-col w-[260px] shrink-0" />
    )
  }

  const sidebarWidth = collapsed ? 72 : 260

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarWidth }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] as const }}
      className="hidden md:flex h-screen border-r border-border bg-sidebar flex-col shrink-0 z-30"
    >
      {sidebarContent}
    </motion.aside>
  )
}