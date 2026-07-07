import Image from "next/image"
import { cn } from "@/lib/utils"
import logoIcon from "@/assets/flowspace-logo.png"
import logoFull from "@/assets/flowspace-full.png"

const sizeMap = {
  icon: { sm: 28, md: 36, lg: 44 },
  full: { sm: 100, md: 140, lg: 180 },
}

interface LogoProps {
  variant?: "icon" | "full"
  size?: "sm" | "md" | "lg"
  className?: string
}

export function Logo({ variant = "icon", size = "md", className }: LogoProps) {
  const isIcon = variant === "icon"
  const dim = sizeMap[variant][size]

  return (
    <Image
      src={isIcon ? logoIcon : logoFull}
      alt="FlowSpace"
      width={dim}
      height={dim}
      className={cn(
        "object-contain shrink-0",
        isIcon && "rounded-lg",
        className
      )}
      priority
    />
  )
}
