"use client"

import { useState } from "react"
import { Sparkles, ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { openAiChat } from "@/lib/ai/chat-event"
import { toast } from "sonner"

export function FocusInsights() {
  const [analyzing, setAnalyzing] = useState(false)

  const handleAnalyze = async () => {
    if (analyzing) return
    setAnalyzing(true)
    try {
      const { getFocusSummary } = await import("@/components/focus/focus-actions")
      const result = await getFocusSummary()
      if (result.error || !result.summary) {
        toast.error(result.error || "Analysis failed")
        return
      }
      openAiChat({ prompt: result.summary })
    } catch {
      toast.error("Analysis failed")
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <section className="rounded-xl border border-primary/40 bg-primary/[0.03] p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-primary-light shrink-0" />
          <h3 className="text-xs font-semibold text-text uppercase tracking-wider">Flowspace AI Focus Insights</h3>
        </div>
        <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary-light/10 text-primary-light border border-primary-light/20 uppercase tracking-wider">
          Deep Focus
        </span>
      </div>

      <p className="text-sm text-text-secondary leading-relaxed">
        Run a 30-day scan of your sessions, or ask for a reflection and your next block — all
        answered in the FlowSpace AI chat.
      </p>

      <Button
        onClick={() => void handleAnalyze()}
        disabled={analyzing}
        variant="outline"
        className="w-full mt-4 gap-2"
      >
        <Sparkles className="w-3.5 h-3.5" />
        {analyzing ? "Gathering data..." : "Analyze Patterns"}
      </Button>

      {/* Quick AI actions — kirim prompt, 0 token sampai diklik user di popup */}
      <div className="grid grid-cols-2 gap-2 mt-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 justify-start text-xs h-auto py-2.5"
          onClick={() =>
            openAiChat({
              prompt:
                "Generate a post-session reflection for my focus work: what went well, what drifted, and one adjustment for next time.",
            })
          }
        >
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Session Reflection</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 justify-start text-xs h-auto py-2.5"
          onClick={() =>
            openAiChat({
              prompt:
                "Optimize my next focus block: recommend duration, break length, and the single task I should pick.",
            })
          }
        >
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Optimize Next Block</span>
        </Button>
      </div>
    </section>
  )
}
