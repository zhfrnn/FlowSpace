"use client"

import { AlertCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <div className="w-14 h-14 rounded-xl bg-danger/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-7 h-7 text-danger" />
      </div>
      <h2 className="text-lg font-semibold text-text mb-1">Something went wrong</h2>
      <p className="text-sm text-text-tertiary max-w-sm mb-6">
        The dashboard encountered an error. Please try again.
      </p>
      <Button variant="primary" onClick={reset}>
        <RefreshCw className="w-4 h-4 mr-1.5" />
        Try again
      </Button>
    </div>
  )
}
