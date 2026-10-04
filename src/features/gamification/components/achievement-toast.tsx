"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ACHIEVEMENTS, type Achievement } from "../constants"
import { AchievementIcon } from "./achievement-icon"

interface AchievementToastProps {
  achievementId: string
  onDismiss: () => void
}

export function AchievementToast({ achievementId, onDismiss }: AchievementToastProps) {
  const [visible, setVisible] = useState(true)
  const achievement = ACHIEVEMENTS.find((a) => a.id === achievementId)

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false)
      onDismiss()
    }, 4000)
    return () => clearTimeout(timer)
  }, [onDismiss])

  if (!achievement) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className="fixed bottom-24 right-6 z-50 flex items-center gap-3 rounded-xl bg-card border border-border px-5 py-4 shadow-lg max-md:bottom-24 max-md:right-4"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light/10">
            <AchievementIcon achievementId={achievement.id} iconId={achievement.icon} />
          </div>
          <div>
            <p className="text-sm font-semibold text-text">Achievement Unlocked!</p>
            <p className="text-sm text-text-secondary">{achievement.label}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
