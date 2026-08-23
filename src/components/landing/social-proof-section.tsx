"use client"

import { motion } from "framer-motion"

const stats = [
  {
    value: "100%",
    label: "Free Trial",
    description: "Currently free for all users",
  },
  {
    value: "Private",
    label: "Your Data",
    description: "Stored securely in your own database",
  },
  {
    value: "PWA",
    label: "Works Offline",
    description: "Install on any device, use anywhere",
  },
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
}

const itemAnim = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
}

export function SocialProofSection() {
  return (
    <section className="py-20 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/3 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-text tracking-tight">
            Built for personal use
          </h2>
          <p className="mt-3 text-text-secondary">
            No tracking, no ads, no nonsense.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-8"
        >
          {stats.map((stat) => (
            <motion.div
              key={stat.label}
              variants={itemAnim}
              className="text-center"
            >
              <div className="text-3xl sm:text-4xl font-bold text-primary-light mb-2">
                {stat.value}
              </div>
              <div className="text-sm font-medium text-text mb-1">
                {stat.label}
              </div>
              <div className="text-xs text-text-secondary">
                {stat.description}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
