"use client"

import { motion } from "framer-motion"
import { Zap, Timer, Flame, Trophy } from "lucide-react"

const rewards = [
  {
    icon: Zap,
    amount: "+10 XP",
    label: "Habit Execution",
    description: "Every completed habit earns experience points.",
  },
  {
    icon: Timer,
    amount: "+20 XP",
    label: "Focus Block",
    description: "Finish a full Pomodoro session for bonus XP.",
  },
  {
    icon: Flame,
    amount: "Streak",
    label: "Heatmap",
    description: "Visual activity grid that tracks your daily consistency.",
  },
  {
    icon: Trophy,
    amount: "Rank",
    label: "Tiers",
    description: "Level up from Novice to Elite as XP accumulates.",
  },
]

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
}

const itemAnim = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const } },
}

export function GamificationSection() {
  return (
    <section id="gamification" className="py-24 sm:py-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-text tracking-tight">
            Dopamine for Discipline
          </h2>
          <p className="mt-4 text-base text-text-secondary max-w-2xl mx-auto">
            Completed actions contribute to visible progress. Gamification stays integrated with your productivity, not separate from it.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {rewards.map((reward) => {
            const Icon = reward.icon
            return (
              <motion.div
                key={reward.label}
                variants={itemAnim}
                className="p-6 rounded-xl bg-card border border-border hover:border-primary-light/30 transition-all duration-300 text-center"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-5 h-5 text-primary-light" />
                </div>
                <div className="text-2xl font-bold text-text mb-1">{reward.amount}</div>
                <div className="text-sm font-medium text-primary-light mb-2">{reward.label}</div>
                <p className="text-xs text-text-secondary leading-relaxed">{reward.description}</p>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
