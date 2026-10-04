"use client"

import { motion } from "framer-motion"
import { ListTodo, FolderKanban, CalendarDays, Timer, Flame, BookOpen, Sparkles } from "lucide-react"
import { Logo } from "@/components/ui/logo"

const topModules = [
  { icon: ListTodo, label: "Tasks", caption: "capture", tint: "bg-info/10", iconColor: "text-info" },
  { icon: FolderKanban, label: "Projects", caption: "organize", tint: "bg-primary/10", iconColor: "text-primary-light" },
  { icon: CalendarDays, label: "Calendar", caption: "schedule", tint: "bg-warning/10", iconColor: "text-warning" },
]

const bottomModules = [
  { icon: Timer, label: "Focus", caption: "concentrate", tint: "bg-primary/10", iconColor: "text-primary-light" },
  { icon: Flame, label: "Habits", caption: "repeat", tint: "bg-danger/10", iconColor: "text-danger" },
  { icon: BookOpen, label: "Knowledge", caption: "retain", tint: "bg-accent-purple/10", iconColor: "text-accent-purple" },
  { icon: Sparkles, label: "AI", caption: "generate", tint: "bg-primary-light/10", iconColor: "text-primary-light" },
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
}

const itemAnim = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
}

const hubAnim = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
}

function ModuleCard({ mod }: { mod: (typeof topModules)[number] }) {
  const Icon = mod.icon
  return (
    <div className="w-32 lg:w-36 flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border hover:border-primary-light/30 hover:-translate-y-0.5 transition-all text-center group">
      <div className={`w-8 h-8 rounded-lg ${mod.tint} flex items-center justify-center`}>
        <Icon className={`w-4 h-4 ${mod.iconColor} group-hover:scale-110 transition-transform`} />
      </div>
      <span className="text-xs font-semibold text-text">{mod.label}</span>
      <span className="text-[9px] uppercase tracking-[0.14em] text-text-tertiary">{mod.caption}</span>
    </div>
  )
}

function FlowTrack({ widthClass, position }: { widthClass: string; position: "top" | "bottom" }) {
  const linePos = position === "top" ? "top-0" : "bottom-0"
  const dotStart = position === "top" ? "0%" : "100%"
  const dotEnd = position === "top" ? "100%" : "0%"
  return (
    <div className={`hidden lg:block relative ${widthClass} h-6`}>
      <div className={`absolute ${linePos} left-[72px] right-[72px] h-px bg-primary/25`}>
        <motion.span
          className="absolute top-1/2 w-1.5 h-1.5 rounded-full bg-primary-light shadow-[0_0_6px_var(--color-primary-light)]"
          initial={{ left: dotStart, opacity: 0, x: "-50%", y: "-50%" }}
          animate={{ left: [dotStart, dotEnd], opacity: [0, 1, 1, 0], x: "-50%", y: "-50%" }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "linear", delay: position === "top" ? 0 : 1.2 }}
        />
      </div>
      <div className={`absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-primary/25`} />
    </div>
  )
}

function VerticalFlow({ direction }: { direction: "down" | "up" }) {
  const start = direction === "down" ? "0%" : "100%"
  const end = direction === "down" ? "100%" : "0%"
  return (
    <div className="lg:hidden relative w-px h-8 bg-primary/25">
      <motion.span
        className="absolute left-1/2 w-1.5 h-1.5 rounded-full bg-primary-light shadow-[0_0_6px_var(--color-primary-light)]"
        initial={{ top: start, opacity: 0, x: "-50%" }}
        animate={{ top: [start, end], opacity: [0, 1, 1, 0], x: "-50%" }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      />
    </div>
  )
}

export function WorkflowSection() {
  return (
    <section className="py-20 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/3 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <span className="text-[11px] uppercase tracking-[0.18em] text-primary-light font-medium">
            Unified System
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-text tracking-tight">
            One Connected Workspace
          </h2>
          <p className="mt-4 text-base text-text-secondary max-w-2xl mx-auto">
            Information and actions flow between every part of FlowSpace. Not separate tools, one system.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-50px" }}
          className="flex flex-col items-center gap-3 lg:gap-0"
        >
          {/* Top modules */}
          <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
            {topModules.map((mod) => (
              <motion.div key={mod.label} variants={itemAnim} className="flex flex-col items-center">
                <ModuleCard mod={mod} />
                <div className="hidden lg:block w-px h-6 bg-primary/25" />
              </motion.div>
            ))}
          </div>

          {/* Mobile flow: top → hub */}
          <VerticalFlow direction="down" />

          {/* Converge bar */}
          <FlowTrack widthClass="w-[464px]" position="top" />

          {/* Hub */}
          <motion.div variants={hubAnim} className="relative">
            <div className="absolute -inset-6 bg-primary/10 blur-2xl rounded-full pointer-events-none" />
            <div className="relative rounded-2xl bg-card border border-primary/30 shadow-glow px-8 py-6 text-center">
              <div className="flex items-center justify-center gap-2.5">
                <Logo variant="icon" size="sm" />
                <span className="text-base font-bold text-text">FlowSpace</span>
              </div>
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-primary-light font-medium">
                One system
              </p>
            </div>
          </motion.div>

          {/* Diverge bar */}
          <FlowTrack widthClass="w-[624px]" position="bottom" />

          {/* Mobile flow: hub → bottom */}
          <VerticalFlow direction="up" />

          {/* Bottom modules */}
          <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
            {bottomModules.map((mod) => (
              <motion.div key={mod.label} variants={itemAnim} className="flex flex-col items-center">
                <div className="hidden lg:block w-px h-6 bg-primary/25" />
                <ModuleCard mod={mod} />
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
