"use client"

import Link from "next/link"
import { Sparkles, ListTodo, FileText, Layers, FileQuestion, Bot } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { openAiChat } from "@/lib/ai/chat-event"

const quickActions = [
  { label: "Generate Quiz", icon: FileQuestion, href: "/academic", color: "text-primary-light", bg: "bg-primary-light/8", border: "hover:border-primary-light/30", hoverBg: "hover:bg-primary-light/5", desc: "Test your knowledge" },
  { label: "Create Flashcards", icon: Layers, href: "/academic", color: "text-info", bg: "bg-info/8", border: "hover:border-info/30", hoverBg: "hover:bg-info/5", desc: "Spaced repetition" },
  { label: "Summarize Notes", icon: FileText, href: "/notes", color: "text-warning", bg: "bg-warning/8", border: "hover:border-warning/30", hoverBg: "hover:bg-warning/5", desc: "Condense lecture notes" },
  { label: "Plan My Day", icon: ListTodo, href: "/ai-planner", color: "text-text-secondary", bg: "bg-border/20", border: "hover:border-text-tertiary/20", hoverBg: "hover:bg-white/[0.02]", desc: "AI daily schedule" },
]

export function AIPanel() {
  return (
    <section>
      <div className="flex items-center justify-between mb-1">
        <div>
          <h2 className="text-section-title text-text">AI Study Coach</h2>
          <p className="text-tiny text-text-tertiary mt-0.5">Study smarter with AI assistance</p>
        </div>
        <Sparkles className="w-3.5 h-3.5 text-primary-light" />
      </div>

      <Card className="shadow-sm">
        {/* Quick Actions Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1">
          {quickActions.map((action) => {
            const Icon = action.icon
            return (
              <Link
                key={action.label}
                href={action.href}
                className={cn("group flex flex-col items-start gap-1.5 p-3 rounded-xl border border-border/50 transition-all duration-200", action.border, action.hoverBg, "hover:shadow-sm hover:scale-[1.03]")}
              >
                <div className={`w-8 h-8 rounded-lg ${action.bg} flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className={`w-4 h-4 ${action.color}`} />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary group-hover:text-text transition-colors">
                    {action.label}
                  </p>
                  <p className="text-tiny text-text-tertiary mt-0.5">{action.desc}</p>
                </div>
              </Link>
            )
          })}
        </div>

        {/* Open global chat */}
        <button
          type="button"
          onClick={() => openAiChat()}
          className="flex items-center gap-2 w-full px-5 py-3.5 border-t border-border/50 bg-gradient-to-b from-transparent to-white/[0.01] hover:to-white/[0.03] transition-all duration-200 cursor-pointer group"
        >
          <Bot className="w-4 h-4 text-text-tertiary group-hover:text-primary-light transition-colors" />
          <span className="text-xs text-text-tertiary group-hover:text-text-secondary transition-colors">
            Ask AI anything...
          </span>
          <Sparkles className="w-3 h-3 text-primary-light ml-auto opacity-60" />
        </button>
      </Card>
    </section>
  )
}
