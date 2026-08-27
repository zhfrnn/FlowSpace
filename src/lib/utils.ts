import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * cn() — Combines Tailwind classes without conflicts.
 * 
 * Cara kerja:
 * 1. clsx() menggabungkan semua class (termasuk conditional)
 * 2. twMerge() menyelesaikan konflik (misal "px-4 px-6" → "px-6")
 * 
 * Contoh:
 * cn("px-4 py-2", isActive && "bg-primary", className)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Parse "YYYY-MM-DD" as LOCAL midnight (new Date("YYYY-MM-DD") parses as UTC → off-by-one in countdowns). */
export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** Local date key "YYYY-MM-DD" from any Date (locale-proof, no UTC offset). */
export function formatDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/** Backward compat — same as formatDateKey. */
export const todayDateStr = formatDateKey

/** "Aug 27" */
export function formatDateShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

/** "Wed, Aug 27" */
export function formatDateWeekday(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
}

/** "August" */
export function formatMonthShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short" })
}

/** "Wednesday, August 27, 2026" */
export function formatDateFull(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
}

/** "2:30 PM" */
export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

/** "Aug 27, 2:30 PM" */
export function formatDateTime(dateStr: string): string {
  return `${formatDateShort(dateStr)}, ${formatTime(dateStr)}`
}
