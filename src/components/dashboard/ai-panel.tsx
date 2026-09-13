"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Sparkles, ListTodo, Timer, Target, Send, Bot, User, ArrowRight, BarChart3, Loader2, RotateCcw } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { chatWithAI } from "@/lib/ai/chat"
import type { UserContext } from "@/lib/ai/chat"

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

interface AIPanelProps {
  context: UserContext
}

export function AIPanel({ context }: AIPanelProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [chatOpen, setChatOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  const newSession = () => setMessages([])

  const handleSend = async (text: string) => {
    if (!text.trim() || loading) return
    const userMsg: Message = { role: "user", text: text.trim() }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setLoading(true)

    const result = await chatWithAI(
      [...messages, userMsg].map((m) => ({ role: m.role, content: m.text })),
      context
    )

    setLoading(false)
    if ("reply" in result) {
      setMessages((prev) => [...prev, { role: "assistant", text: result.reply }])
    } else {
      setMessages((prev) => [...prev, { role: "assistant", text: result.error }])
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-title text-text">Command Center</h2>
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

        {/* Academic quick suggestions */}
        {context.exams && context.exams.length > 0 && (
          <div className="px-3 pb-2 pt-1 border-t border-border/30">
            <p className="text-[10px] text-text-tertiary mb-1.5">Quick questions</p>
            <div className="flex flex-wrap gap-1">
              {[
                "What should I study today?",
                "Which exam needs more prep?",
                "Create a task for me",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => handleSend(q)}
                  className="text-[10px] px-2 py-1 rounded-full bg-border/20 text-text-secondary hover:bg-border/40 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat Toggle */}
        <div className="flex items-center gap-2 w-full px-5 py-3.5 border-t border-border/50 bg-gradient-to-b from-transparent to-white/[0.01] hover:to-white/[0.03] transition-all duration-200 cursor-pointer group">
          <button
            onClick={() => setChatOpen(!chatOpen)}
            className="flex items-center gap-2 flex-1 cursor-pointer"
          >
            <Bot className="w-4 h-4 text-text-tertiary group-hover:text-primary-light transition-colors" />
            <span className="text-xs text-text-tertiary group-hover:text-text-secondary transition-colors">
              {chatOpen ? "Close chat" : "Ask AI anything..."}
            </span>
          </button>
          {messages.length > 0 && (
            <button
              onClick={newSession}
              className="flex items-center gap-1 text-tiny text-text-tertiary/50 hover:text-text-secondary transition-colors cursor-pointer"
              title="New session"
            >
              <RotateCcw className="w-3 h-3" />
              New
            </button>
          )}
          <kbd className="text-[10px] text-text-tertiary/40 bg-white/[0.05] px-1.5 py-0.5 rounded-md border border-border/40 font-mono group-hover:border-border/60 transition-colors">
            /
          </kbd>
        </div>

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
                {loading && (
                  <div className="flex items-start gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5 text-primary-light" />
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-border/10 text-text-secondary">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            {messages.length === 0 && (
              <div className="px-5 py-4 flex flex-wrap gap-2">
                {["What's my schedule?", "Upcoming exams?", "What should I study first?", "Focus summary?"].map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSend(s)}
                    disabled={loading}
                    className="text-tiny px-3 py-1.5 rounded-lg bg-primary-light/8 hover:bg-primary-light/15 text-text-tertiary hover:text-primary-light transition-all duration-200 cursor-pointer border border-border/30 hover:border-primary-light/20 disabled:opacity-40 disabled:cursor-not-allowed"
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
                onKeyDown={(e) => { if (e.key === "Enter") handleSend(input) }}
                disabled={loading}
                className="flex-1 bg-transparent text-sm text-text placeholder:text-text-tertiary/30 focus:outline-none disabled:opacity-50"
              />
              <button
                onClick={() => handleSend(input)}
                disabled={!input.trim() || loading}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-light/10 hover:bg-primary-light/20 text-primary-light disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer shrink-0 hover:scale-105"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}
