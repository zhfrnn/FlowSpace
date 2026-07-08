"use client"

import { useState } from "react"
import Link from "next/link"
import { Sparkles, ListTodo, Timer, Target, Send, Bot, User, ArrowRight, Zap, Brain, BarChart3 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Message = {
  role: "user" | "assistant"
  text: string
}

const quickActions = [
  { label: "Plan My Day", icon: ListTodo, href: "/ai-planner", color: "text-primary-light", bg: "bg-primary-light/8", border: "hover:border-primary-light/30", hoverBg: "hover:bg-primary-light/5", desc: "Daily task planning" },
  { label: "Focus Session", icon: Timer, href: "/focus", color: "text-info", bg: "bg-info/8", border: "hover:border-info/30", hoverBg: "hover:bg-info/5", desc: "25min deep work" },
  { label: "Review Tasks", icon: Target, href: "/tasks", color: "text-warning", bg: "bg-warning/8", border: "hover:border-warning/30", hoverBg: "hover:bg-warning/5", desc: "Priorities & overdue" },
  { label: "Analytics", icon: BarChart3, href: "/dashboard", color: "text-text-secondary", bg: "bg-border/20", border: "hover:border-text-tertiary/20", hoverBg: "hover:bg-white/[0.02]", desc: "Your productivity stats" },
]

export function AIPanel() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [chatOpen, setChatOpen] = useState(false)

  const handleSend = () => {
    if (!input.trim()) return
    setMessages((prev) => [...prev, { role: "user", text: input.trim() }])
    setInput("")
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "I'm analyzing your workspace. I'll have smarter insights soon!" },
      ])
    }, 600)
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-section-title text-text">Command Center</h2>
        <Sparkles className="w-3.5 h-3.5 text-primary-light" />
      </div>

      <Card className="shadow-sm">
        {/* Quick Actions Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5">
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

        {/* Chat Toggle */}
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className="flex items-center gap-2 w-full px-5 py-3.5 border-t border-border/50 bg-gradient-to-b from-transparent to-white/[0.01] hover:to-white/[0.03] transition-all duration-200 cursor-pointer group"
        >
          <Bot className="w-4 h-4 text-text-tertiary group-hover:text-primary-light transition-colors" />
          <span className="text-xs text-text-tertiary group-hover:text-text-secondary transition-colors">
            {chatOpen ? "Close chat" : "Ask AI anything..."}
          </span>
          <kbd className="ml-auto text-[10px] text-text-tertiary/40 bg-white/[0.05] px-1.5 py-0.5 rounded-md border border-border/40 font-mono group-hover:border-border/60 transition-colors">
            /
          </kbd>
        </button>

        {/* Chat Panel */}
        {chatOpen && (
          <div className="border-t border-border/50">
            {messages.length > 0 && (
              <div className="max-h-[180px] overflow-y-auto px-5 py-4 space-y-3">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      msg.role === "assistant" ? "bg-primary-light/10" : "bg-border/40"
                    }`}>
                      {msg.role === "assistant" ? (
                        <Bot className="w-3.5 h-3.5 text-primary-light" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-text-secondary" />
                      )}
                    </div>
                    <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                      msg.role === "assistant"
                        ? "bg-border/10 text-text-secondary"
                        : "bg-primary-light/10 text-text"
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {messages.length === 0 && (
              <div className="px-5 py-4 flex flex-wrap gap-2">
                {["What's my schedule?", "Overdue tasks?", "Focus summary?"].map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setMessages((prev) => [...prev, { role: "user", text: s }])
                      setTimeout(() => {
                        setMessages((prev) => [
                          ...prev,
                          { role: "assistant", text: "Great question! I'm still learning. Check back soon for smarter replies." },
                        ])
                      }, 600)
                    }}
                    className="text-[11px] px-3 py-1.5 rounded-lg bg-primary-light/8 hover:bg-primary-light/15 text-text-tertiary hover:text-primary-light transition-all duration-200 cursor-pointer border border-border/30 hover:border-primary-light/20"
                  >
                    <Sparkles className="w-3 h-3 inline mr-1 opacity-60" />
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div className="border-t border-border/50 px-5 py-3.5 flex items-center gap-2 bg-white/[0.01]">
              <input
                type="text"
                placeholder="Ask anything..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSend() }}
                className="flex-1 bg-transparent text-sm text-text placeholder:text-text-tertiary/30 focus:outline-none"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-light/10 hover:bg-primary-light/20 text-primary-light disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer shrink-0 hover:scale-105"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}
