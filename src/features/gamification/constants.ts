export const XP_REWARDS = {
  HABIT_COMPLETION: 10,
  TASK_COMPLETION: 15,
  FOCUS_SESSION: 20,
  STREAK_BONUS_PER_DAY: 2,
} as const

export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500]

export const LEVEL_LABELS = ["", "Novice", "Apprentice", "Scholar", "Expert", "Master", "Sage", "Legend", "Mythic", "Transcendent"]

export function getLevelLabel(level: number): string {
  return LEVEL_LABELS[Math.min(level, LEVEL_LABELS.length - 1)] || "Champion"
}

export function getLevelInfo(totalXp: number): { level: number; current: number; next: number } {
  let level = 0
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalXp >= LEVEL_THRESHOLDS[i]) { level = i + 1; break }
  }
  const current = level > 0 ? totalXp - LEVEL_THRESHOLDS[level - 1] : totalXp
  const next = level < LEVEL_THRESHOLDS.length ? LEVEL_THRESHOLDS[level] - (level > 0 ? LEVEL_THRESHOLDS[level - 1] : 0) : current
  return { level, current, next }
}

export interface Achievement {
  id: string
  label: string
  desc: string
  icon: string
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first",        label: "First Step",      desc: "Complete your first habit",         icon: "star" },
  { id: "streak-3",     label: "Getting Started", desc: "3-day streak on any habit",         icon: "flame" },
  { id: "week",         label: "Week Warrior",    desc: "7-day streak on any habit",          icon: "flame" },
  { id: "perfect-week", label: "Perfect Week",    desc: "Complete every habit for 7 days",   icon: "award" },
  { id: "streak-30",    label: "Monthly Master",  desc: "30-day streak on any habit",        icon: "trophy" },
  { id: "active-30",    label: "Dedicated",       desc: "Active every day for 30 days",      icon: "zap" },
  { id: "all-today",    label: "All In",          desc: "Complete all habits in a single day", icon: "check" },
  { id: "level-5",      label: "Rising Star",     desc: "Reach Level 5",                     icon: "sparkles" },
]
