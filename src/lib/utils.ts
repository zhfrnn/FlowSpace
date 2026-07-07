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
