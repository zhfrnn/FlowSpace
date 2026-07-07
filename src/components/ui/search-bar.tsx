"use client"

import { useRef, useEffect, type InputHTMLAttributes } from "react"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"

interface SearchBarProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  containerClassName?: string
  showShortcut?: boolean
  onKeyboardShortcut?: () => void
}

export function SearchBar({
  containerClassName,
  showShortcut = true,
  onKeyboardShortcut,
  placeholder = "Search...",
  ...props
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        if (onKeyboardShortcut) {
          onKeyboardShortcut()
        } else {
          inputRef.current?.focus()
        }
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [onKeyboardShortcut])

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-5 h-12 w-full rounded-xl",
        "bg-white/[0.04] border border-border/60",
        "focus-within:border-primary-light/40 focus-within:bg-white/[0.06]",
        "hover:border-border-light",
        "transition-all duration-200",
        containerClassName
      )}
    >
      <Search className="w-[18px] h-[18px] text-text-secondary/40 shrink-0" />
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        className="flex-1 h-full bg-transparent border-none outline-none text-sm text-text placeholder:text-white/35"
        {...props}
      />
      {showShortcut && (
        <div className="flex items-center justify-center h-6 px-1.5 rounded-md bg-white/[0.07] border border-border/40 shrink-0">
          <span className="text-[11px] text-text-secondary/40 font-medium leading-none">⌘K</span>
        </div>
      )}
    </div>
  )
}
