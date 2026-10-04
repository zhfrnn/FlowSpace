"use client"

import { Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { openAiChat } from "@/lib/ai/chat-event"

export function AskAiButton({ prompt, className }: { prompt: string; className?: string }) {
  return (
    <Button
      type="button"
      variant="secondary"
      className={className ? `gap-2 ${className}` : "gap-2"}
      onClick={() => openAiChat({ prompt })}
    >
      <Sparkles className="w-4 h-4" />
      Ask AI
    </Button>
  )
}
