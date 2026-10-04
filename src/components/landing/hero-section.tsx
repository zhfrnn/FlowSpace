"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { ProductPreview } from "./product-preview"

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
}

const itemAnim = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const } },
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-20">
      <div className="absolute -top-48 -right-32 w-96 h-96 rounded-full bg-primary/10 blur-[80px] opacity-40" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-primary-light/5 blur-[60px] opacity-20" />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
      >
        <motion.div variants={itemAnim}>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-medium text-primary-light">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-light animate-pulse" />
            Free &amp; Open for Students
          </span>
        </motion.div>

        <motion.h1
          variants={itemAnim}
          className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-bold text-text tracking-tight leading-[1.1]"
        >
          The AI-Powered Operating System
          <br />
          for <span className="text-primary-light">Academic Excellence </span> &amp; Deep Focus
        </motion.h1>

        <motion.p
          variants={itemAnim}
          className="mt-6 text-base sm:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed"
        >
          Connect assignment deadlines, syllabus notes, exam readiness, Pomodoro focus cycles, and context-aware RAG AI learning in one workspace.
        </motion.p>

        <motion.div variants={itemAnim} className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login?mode=signup">
            <Button variant="primary" size="lg" className="w-full sm:w-auto">
              Start For Free
            </Button>
          </Link>
          <a href="#features">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Explore Interactive Demo
            </Button>
          </a>
        </motion.div>

        <motion.p variants={itemAnim} className="mt-4 text-xs text-text-tertiary">
          No credit card required &middot; Free while in beta
        </motion.p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
        className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-16"
      >
        <ProductPreview />
      </motion.div>
    </section>
  )
}
