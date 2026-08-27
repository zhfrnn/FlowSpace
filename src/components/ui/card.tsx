"use client"

import { forwardRef } from "react"
import { cn } from "@/lib/utils"

const spacingMap = {
  sm: "p-1",
  md: "p-1",
  lg: "p-2",
  xl: "p-3",
} as const

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  spacing?: "sm" | "md" | "lg" | "xl"
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, spacing = "md", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-xl bg-card border border-border",
        spacingMap[spacing],
        className
      )}
      {...props}
    />
  )
)
Card.displayName = "Card"

const CardHeader = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex flex-col gap-1 px-1 pt-1 pb-0.5", className)}
      {...props}
    />
  )
)
CardHeader.displayName = "CardHeader"

const CardBody = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex flex-col gap-1 px-1 py-0.5", className)}
      {...props}
    />
  )
)
CardBody.displayName = "CardBody"

const CardTitle = forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn("text-sm font-semibold text-text tracking-tight", className)}
      {...props}
    />
  )
)
CardTitle.displayName = "CardTitle"

const CardDescription = forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p
      ref={ref}
      className={cn("text-xs text-text-secondary", className)}
      {...props}
    />
  )
)
CardDescription.displayName = "CardDescription"

const CardContent = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("px-1 py-0.5", className)}
      {...props}
    />
  )
)
CardContent.displayName = "CardContent"

const CardFooter = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex items-center gap-2 px-1 pt-0.5 pb-1", className)}
      {...props}
    />
  )
)
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardBody, CardTitle, CardDescription, CardContent, CardFooter }
export type { CardProps }
