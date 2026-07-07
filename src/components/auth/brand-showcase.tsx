"use client"

import { motion } from "framer-motion"
import { Check } from "lucide-react"
import { Logo } from "@/components/ui/logo"

const features = [
  "Task Management",
  "Project Tracking",
  "Rich Notes",
  "Habit Building",
  "AI Planning",
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.3 },
  },
}

const itemAnim = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
}

export function BrandShowcase() {
  return (
    <div className="relative overflow-hidden w-full max-w-md lg:max-w-none">
      {/* Decorative blobs */}
      <div className="absolute -top-48 -right-32 w-96 h-96 rounded-full bg-primary/10 blur-[60px] opacity-40" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-primary-light/5 blur-[50px] opacity-20" />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 flex flex-col gap-8 sm:gap-10 lg:gap-12"
      >
        {/* Logo */}
        <motion.div variants={itemAnim}>
          <Logo variant="full" size="md" />
        </motion.div>

        {/* Headline */}
        <motion.h1
          variants={itemAnim}
          className="text-[1.75rem] leading-[1.2] sm:text-[2rem] lg:text-[2.25rem] font-semibold text-text tracking-tight"
        >
          Organize your work.
          <br />
          <span className="text-primary-light">Build momentum.</span>
        </motion.h1>

        {/* Description */}
        <motion.p
          variants={itemAnim}
          className="text-sm sm:text-base text-text-secondary leading-relaxed"
        >
          Manage tasks, projects, notes, habits, and focus sessions in one beautiful workspace.
        </motion.p>

        {/* Features */}
        <motion.div variants={itemAnim} className="flex flex-col gap-4">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-3">
              <div className="flex items-center justify-center w-5 h-5 rounded-full bg-primary-light/15 shrink-0">
                <Check className="w-3 h-3 text-primary-light" />
              </div>
              <span className="text-sm text-text-secondary">{feature}</span>
            </div>
          ))}
        </motion.div>

        {/* Bottom line */}
        <motion.div
          variants={itemAnim}
          className="h-px w-16 bg-gradient-to-r from-primary-light to-transparent"
        />
      </motion.div>
    </div>
  )
}
