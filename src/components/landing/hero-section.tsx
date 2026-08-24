"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"

const InstallButton = dynamic(() => import("@/components/pwa/install-button").then(m => ({ default: m.InstallButton })), { ssr: false })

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
    <section className="relative overflow-hidden py-24 sm:py-32 lg:py-40">
      {/* Decorative blobs */}
      <div className="absolute -top-48 -right-32 w-96 h-96 rounded-full bg-primary/10 blur-[80px] opacity-40" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-primary-light/5 blur-[60px] opacity-20" />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
      >
        <motion.h1
          variants={itemAnim}
          className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text tracking-tight leading-[1.1]"
        >
          Organize your work.
          <br />
          <span className="text-primary-light">Build momentum.</span>
        </motion.h1>

        <motion.p
          variants={itemAnim}
          className="mt-6 text-lg sm:text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed"
        >
          Manage tasks, projects, notes, habits, and focus sessions in one beautiful workspace.
          Designed for personal productivity.
        </motion.p>

        <motion.div variants={itemAnim} className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login?mode=signup">
            <Button variant="primary" size="lg" className="w-full sm:w-auto">
              Get Started
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Sign In
            </Button>
          </Link>
        </motion.div>

        {/* Mobile install hint — minimal */}
        <motion.div variants={itemAnim} className="mt-4 lg:hidden flex items-center justify-center gap-2">
          <InstallButton variant="ghost" size="sm" className="text-xs h-7 px-2" />
          <span className="text-xs text-text-tertiary">Free · Install as app</span>
        </motion.div>

        {/* Dashboard Preview — uncomment when ready to add image:
        <motion.div
          variants={itemAnim}
          className="mt-16 mx-auto max-w-4xl"
        >
          <div className="relative rounded-2xl border border-white/10 bg-card/50 backdrop-blur-xl shadow-2xl shadow-primary/10 overflow-hidden">
            <Image
              src="/dashboard-preview.png"
              alt="FlowSpace Dashboard Preview"
              width={1200}
              height={800}
              priority
              className="w-full h-auto"
            />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
          </div>
        </motion.div>
        */}
      </motion.div>
    </section>
  )
}
