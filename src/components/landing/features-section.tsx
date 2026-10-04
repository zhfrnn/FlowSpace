"use client"

import { motion } from "framer-motion"
import { ClipboardList, BookOpen, Flame, Timer, CalendarDays, Sparkles, Check } from "lucide-react"

const features = [
  {
    icon: ClipboardList,
    title: "Unified Assignment Boards",
    description: "Track every assignment across all courses with due dates, weights, and priority levels.",
    value: "Never miss a deadline",
  },
  {
    icon: BookOpen,
    title: "Notes & RAG Knowledge Base",
    description: "Upload syllabi, lecture notes, and readings. Ask questions grounded in your own materials.",
    value: "AI that knows your course",
  },
  {
    icon: Flame,
    title: "Habit & XP Streak Tracker",
    description: "Build daily study habits with streak tracking, XP rewards, and visual progress heatmaps.",
    value: "Consistency becomes visible",
  },
  {
    icon: Timer,
    title: "Pomodoro Deep Focus Cycles",
    description: "Structured focus sessions with timers, task linking, and automatic session logging.",
    value: "Deep work, measured",
  },
  {
    icon: CalendarDays,
    title: "Smart Academic Calendar",
    description: "All deadlines, exams, and study sessions unified in one adaptive calendar view.",
    value: "See your semester at a glance",
  },
  {
    icon: Sparkles,
    title: "Context-Aware AI Tutor",
    description: "Generate quizzes, flashcards, and study plans from your actual course materials.",
    value: "Study smarter, not harder",
  },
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

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 sm:py-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-text tracking-tight">
            Architectural Foundation
          </h2>
          <p className="mt-4 text-base text-text-secondary max-w-2xl mx-auto">
            Six interconnected systems that form a complete academic productivity workspace.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                variants={itemAnim}
                className="group p-6 rounded-xl bg-card border border-border hover:border-primary-light/30 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
              >
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-light/20 to-primary-light/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-all duration-300">
                  <Icon className="w-5 h-5 text-primary-light" />
                </div>
                <h3 className="text-sm font-semibold text-text mb-2">{feature.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{feature.description}</p>
                <div className="mt-4 pt-3 border-t border-border/50 flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 text-primary-light" />
                  </div>
                  <span className="text-xs text-primary-light font-medium">{feature.value}</span>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
