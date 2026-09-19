import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function parseDateOnly(value: string): Date {
  const datePart = value.split(/[T ]/)[0]
  const [y, m, d] = datePart.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function formatDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

export function todayDateStr(): string {
  return formatDateKey()
}

export function formatDateShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function formatDateWeekday(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
}

export function formatMonthShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short" })
}

export function formatDateFull(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
}

export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

export function formatDateTime(dateStr: string): string {
  return `${formatDateShort(dateStr)}, ${formatTime(dateStr)}`
}
