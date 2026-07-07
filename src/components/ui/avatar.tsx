"use client"

import { forwardRef } from "react"
import { cn } from "@/lib/utils"

const Avatar = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    src?: string
    alt?: string
    fallback?: string
  }
>(({ className, src, alt, fallback, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-primary-light to-primary overflow-hidden text-white text-xs font-semibold flex-shrink-0",
        className
      )}
      {...props}
    >
      {src ? (
        <img
          src={src}
          alt={alt || ""}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{fallback || "?"}</span>
      )}
    </div>
  )
})
Avatar.displayName = "Avatar"

export { Avatar }
