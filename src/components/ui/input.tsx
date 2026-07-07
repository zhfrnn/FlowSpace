import { forwardRef } from "react"
import { cn } from "@/lib/utils"

const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-xl bg-card border border-border px-4 py-2 text-sm text-text placeholder:text-text-secondary/40 focus:outline-none focus:border-primary-light/30 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Input.displayName = "Input"

export { Input }
