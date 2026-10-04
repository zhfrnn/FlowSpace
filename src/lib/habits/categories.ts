// Kategori habit — dipakai dialog, filter chips, dan Discipline Distribution.
// Value disimpan di kolom habits.category (TEXT, default 'routine').

export const HABIT_CATEGORIES = [
  { value: "routine", label: "Routine & Planning", color: "var(--color-primary-light)" },
  { value: "academic", label: "Academic & Study", color: "var(--color-info)" },
  { value: "health", label: "Health & Wellness", color: "var(--color-warning)" },
] as const

export type HabitCategoryValue = (typeof HABIT_CATEGORIES)[number]["value"]

export function categoryLabel(value: string): string {
  return HABIT_CATEGORIES.find((c) => c.value === value)?.label ?? "Other"
}

export function categoryColor(value: string): string {
  return HABIT_CATEGORIES.find((c) => c.value === value)?.color ?? "var(--color-text-tertiary)"
}

export function categoryChipClass(value: string): string {
  switch (value) {
    case "academic": return "bg-info/10 text-info"
    case "health": return "bg-warning/10 text-warning"
    default: return "bg-primary-light/10 text-primary-light"
  }
}
