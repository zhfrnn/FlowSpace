"use client"

import { Check, ChevronDown } from "lucide-react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { cn } from "@/lib/utils"

// ponytail: built on installed Radix dropdown-menu; add searchable/multi-select only when needed

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  name?: string
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function Select({ value, onChange, options, name, placeholder, disabled, className }: SelectProps) {
  const selected = options.find((o) => o.value === value)
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild disabled={disabled}>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
            className
          )}
        >
          <span className="truncate">{selected ? selected.label : placeholder}</span>
          <ChevronDown className="w-4 h-4 shrink-0 opacity-60" />
        </button>
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          sideOffset={4}
          align="start"
          className="z-50 min-w-[var(--radix-dropdown-menu-trigger-width)] max-h-64 overflow-y-auto rounded-xl bg-card border border-border shadow-elevated p-1 data-[state=open]:animate-scale-in"
        >
          {options.map((o) => (
            <DropdownMenuPrimitive.Item
              key={o.value}
              onSelect={() => onChange(o.value)}
              className={cn(
                "relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none transition-colors",
                o.value === value
                  ? "text-text bg-border/60"
                  : "text-text-secondary hover:text-text hover:bg-border"
              )}
            >
              <span className="flex-1 truncate">{o.label}</span>
              {o.value === value && <Check className="w-4 h-4 text-primary-light shrink-0" />}
            </DropdownMenuPrimitive.Item>
          ))}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
      {name && <input type="hidden" name={name} value={value} />}
    </DropdownMenuPrimitive.Root>
  )
}
