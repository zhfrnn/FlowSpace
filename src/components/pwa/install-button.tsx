"use client"

import { useState } from "react"
import { Download, Share, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { usePWAInstall } from "@/hooks/use-pwa-install"
import { cn } from "@/lib/utils"

interface InstallButtonProps {
  variant?: "ghost" | "primary" | "secondary"
  size?: "sm" | "lg"
  className?: string
}

export function InstallButton({ variant = "ghost", size = "sm", className }: InstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, canInstallManually, install } = usePWAInstall()
  const [showIOSModal, setShowIOSModal] = useState(false)

  if (isInstalled) return null

  // Android/Chrome: trigger beforeinstallprompt
  if (isInstallable) {
    return (
      <Button variant={variant} size={size} onClick={install} className={cn("gap-1.5", className)}>
        <Download className="w-3.5 h-3.5" />
        Install
      </Button>
    )
  }

  // iOS / no beforeinstallprompt: show manual instructions
  if (canInstallManually) {
    return (
      <>
        <Button variant={variant} size={size} onClick={() => setShowIOSModal(true)} className={cn("gap-1.5", className)}>
          <Download className="w-3.5 h-3.5" />
          Install
        </Button>

        {showIOSModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => setShowIOSModal(false)}>
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
            <div
              className="relative z-10 w-full max-w-sm rounded-2xl bg-card border border-border p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowIOSModal(false)}
                className="absolute top-3 right-3 p-1 rounded-lg hover:bg-border/30 text-text-tertiary hover:text-text cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-text">Install FlowSpace</h3>
                  <p className="text-sm text-text-secondary mt-1">
                    {isIOS
                      ? "Add to your Home Screen for quick access:"
                      : "Install this app on your device:"}
                  </p>
                </div>

                {isIOS ? (
                  <div className="space-y-3">
                    <Step num={1} text="Tap the Share button below" icon={<Share className="w-4 h-4" />} />
                    <Step num={2} text='Scroll down and tap "Add to Home Screen"' />
                    <Step num={3} text='Tap "Add" in the top right' />
                    <div className="rounded-lg bg-border/20 p-3 text-xs text-text-secondary">
                      <p>The Share button looks like a square with an arrow pointing up, at the bottom of Safari.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Step num={1} text="Open this site in Chrome or Edge" />
                    <Step num={2} text='Tap the three-dot menu → "Install app" or "Add to Home screen"' />
                    <Step num={3} text="Confirm the installation" />
                  </div>
                )}

                <Button variant="primary" size="sm" className="w-full" onClick={() => setShowIOSModal(false)}>
                  Got it
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  // Not installable (e.g. already installed, or unsupported browser)
  return null
}

function Step({ num, text, icon }: { num: number; text: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-6 h-6 rounded-full bg-primary-light/15 flex items-center justify-center shrink-0 mt-0.5">
        {icon || <span className="text-xs font-semibold text-primary-light">{num}</span>}
      </div>
      <p className="text-sm text-text leading-snug">{text}</p>
    </div>
  )
}
