"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { usePWAInstall } from "@/hooks/use-pwa-install"
import { cn } from "@/lib/utils"

interface InstallButtonProps {
  variant?: "ghost" | "primary" | "secondary"
  size?: "sm" | "lg"
  className?: string
}

export function InstallButton({ variant = "ghost", size = "sm", className }: InstallButtonProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall()

  if (isInstalled || !isInstallable) return null

  return (
    <Button
      variant={variant}
      size={size}
      onClick={install}
      className={cn("gap-2", className)}
    >
      <Download className="w-4 h-4" />
      Install App
    </Button>
  )
}
