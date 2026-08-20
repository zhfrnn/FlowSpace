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

/** Local date string "YYYY-MM-DD" (locale-proof). */
export function todayDateStr(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
