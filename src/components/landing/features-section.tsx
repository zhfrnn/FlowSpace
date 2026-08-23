"use client"

import { motion } from "framer-motion"
import { ListTodo, FolderKanban, FileText, Target, Timer, Sparkles } from "lucide-react"

const features = [
  {
    icon: ListTodo,
    title: "Task Management",
    description: "Organize tasks with priorities, due dates, and project links.",
  },
  {
    icon: FolderKanban,
    title: "Project Tracking",
    description: "Track progress across multiple projects with status updates.",
  },
  {
    icon: FileText,
    title: "Rich Notes",
    description: "Capture ideas with a powerful note editor and organize by project.",
  },
  {
    icon: Target,
    title: "Habit Building",
    description: "Build daily & weekly habits with streak tracking and analytics.",
  },
  {
    icon: Timer,
    title: "Focus Sessions",
    description: "Deep work sessions with timer, goals, and productivity analytics.",
  },
  {
    icon: Sparkles,
    title: "AI Planning",
    description: "Let AI create your optimal daily schedule based on your tasks.",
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
    <section className="py-24 sm:py-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-text tracking-tight">
            Everything you need
          </h2>
          <p className="mt-4 text-lg text-text-secondary max-w-2xl mx-auto">
            A complete productivity workspace designed to help you stay focused and organized.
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
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-light/20 to-primary-light/5 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:from-primary-light/30 group-hover:to-primary-light/10 transition-all duration-300">
                  <Icon className="w-5 h-5 text-primary-light" />
                </div>
                <h3 className="text-sm font-semibold text-text mb-2">{feature.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{feature.description}</p>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
