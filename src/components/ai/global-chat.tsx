"use client"

import { useEffect, useRef, useState } from "react"
import { Sparkles, Send, Bot, User, Loader2, RotateCcw, X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { useQuery } from "@tanstack/react-query"
import { cn } from "@/lib/utils"
import { queryKeys } from "@/lib/query/keys"
import { fetchDashboardData } from "@/lib/query/hooks"
import { chatWithAI, type UserContext } from "@/lib/ai/chat"
import { buildWorkspaceContext } from "@/lib/ai/context"
import { renderAiText } from "@/lib/ai/format"
import { AI_CHAT_OPEN, type AiChatOpenDetail } from "@/lib/ai/chat-event"

type Message = { role: "user" | "assistant"; text: string }

// ponytail: cap client history + API window so memory/token cost stays bounded
const AI_HISTORY_LIMIT = 50
const AI_SEND_WINDOW = 10

const CHIPS = [
  "What should I study today?",
  "Upcoming exams?",
  "What should I work on next?",
  "Focus summary?",
]

function capHistory(list: Message[]): Message[] {
  return list.length > AI_HISTORY_LIMIT ? list.slice(-AI_HISTORY_LIMIT) : list
}

export function GlobalChatPopup() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [override, setOverride] = useState<AiChatOpenDetail>({})
  const listRef = useRef<HTMLDivElement>(null)
  const loadingRef = useRef(loading)
  loadingRef.current = loading

  const { data: dash } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: fetchDashboardData,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })

  const context: UserContext = override.context ?? (dash ? buildWorkspaceContext(dash) : {
    activeTasks: 0, habitStreak: 0, upcomingDeadlines: 0, focusMinutesToday: 0,
  })
  const brief = override.brief

  const send = async (text: string) => {
    if (!text.trim() || loadingRef.current) return
    const userMsg: Message = { role: "user", text: text.trim() }
    const next = capHistory([...messages, userMsg])
    setMessages(next)
    setInput("")
    setLoading(true)

    const history = next.slice(-AI_SEND_WINDOW)
    const payload = history.map((m, i) => ({
      role: m.role,
      content:
        i === history.length - 1 && brief && m.role === "user"
          ? `${brief} Question: ${m.text}`
          : m.text,
    }))

    const result = await chatWithAI(payload, context)
    setLoading(false)
    const replyText = "reply" in result ? result.reply : result.error
    setMessages((prev) => capHistory([...prev, { role: "assistant", text: replyText }]))
  }

  const reset = () => {
    if (loadingRef.current) return
    setMessages([])
    setOverride({})
    setInput("")
  }

  // open event from any page
  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<AiChatOpenDetail>).detail ?? {}
      setOverride(detail)
      setOpen(true)
      if (detail.prompt) {
        // let panel mount before auto-send
        setTimeout(() => send(detail.prompt!), 0)
      }
    }
    window.addEventListener(AI_CHAT_OPEN, onOpen)
    return () => window.removeEventListener(AI_CHAT_OPEN, onOpen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brief])

  // Esc to close
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  // auto-scroll chat box only
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, loading])

  return (
    <>
      {/* FAB */}
      <motion.button
        type="button"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close AI chat" : "Open AI chat"}
        className={cn(
          "fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-primary text-background shadow-elevated flex items-center justify-center hover:scale-105 transition-transform cursor-pointer",
          open && "max-md:hidden"
        )}
      >
        {open ? <X className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop */}
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden animate-fade-in"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={cn(
                // mobile: bottom sheet
                "fixed inset-x-0 bottom-0 z-50 w-full max-h-[85dvh] rounded-t-2xl border-t border-border bg-card shadow-elevated flex flex-col pb-[max(0.75rem,env(safe-area-inset-bottom))]",
                // desktop: floating card above FAB
                "md:inset-x-auto md:bottom-24 md:right-6 md:w-[380px] md:h-[min(560px,calc(100dvh-8rem))] md:max-h-[85dvh] md:rounded-2xl md:border md:pb-0"
              )}
            >
              {/* drag handle mobile */}
              <div className="md:hidden flex justify-center pt-2 pb-1" aria-hidden>
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>

              {/* Header */}
              <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40">
                <Sparkles className="w-4 h-4 text-primary-light shrink-0" />
                <span className="text-sm font-semibold text-text">FlowSpace AI</span>
                <button
                  type="button"
                  onClick={reset}
                  disabled={loading || messages.length === 0}
                  className="ml-auto flex items-center gap-1.5 text-tiny text-text-tertiary hover:text-text transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Reset chat"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1 rounded-lg text-text-secondary hover:text-text hover:bg-border/30 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center py-6 text-center">
                    <div className="w-12 h-12 rounded-xl bg-primary-light/10 flex items-center justify-center mb-3">
                      <Sparkles className="w-6 h-6 text-primary-light opacity-60" />
                    </div>
                    <p className="text-sm text-text-secondary">Ask about your workspace</p>
                    <p className="text-tiny text-text-tertiary mt-1">
                      {brief ? "AI has context on this project" : "AI has context on your tasks, exams, and focus"}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4 justify-center">
                      {CHIPS.map((c) => (
                        <button
                          key={c}
                          onClick={() => send(c)}
                          disabled={loading}
                          className="text-tiny px-3 py-1.5 rounded-lg bg-primary-light/8 hover:bg-primary-light/15 text-text-tertiary hover:text-primary-light transition-all duration-200 cursor-pointer border border-border/30 hover:border-primary-light/20 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((m, i) => (
                      <div key={i} className={cn("flex items-start gap-2.5", m.role === "user" ? "flex-row-reverse" : "")}>
                        <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center shrink-0", m.role === "assistant" ? "bg-primary-light/10" : "bg-border/40")}>
                          {m.role === "assistant" ? (
                            <Bot className="w-3.5 h-3.5 text-primary-light" />
                          ) : (
                            <User className="w-3.5 h-3.5 text-text-secondary" />
                          )}
                        </div>
                        <div className={cn(
                          "max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed whitespace-pre-wrap",
                          m.role === "assistant" ? "bg-border/10 text-text-secondary" : "bg-primary-light/10 text-text"
                        )}>
                          {m.role === "assistant" ? renderAiText(m.text) : m.text}
                        </div>
                      </div>
                    ))}
                    {loading && (
                      <div className="flex items-start gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-primary-light/10 flex items-center justify-center shrink-0">
                          <Bot className="w-3.5 h-3.5 text-primary-light" />
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-border/10 text-text-secondary text-xs">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking...
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-border/40 px-4 py-3 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ask anything..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) send(input)
                  }}
                  disabled={loading}
                  className="flex-1 bg-transparent text-sm text-text placeholder:text-text-tertiary/40 focus:outline-none disabled:opacity-50 min-w-0"
                />
                <button
                  type="button"
                  onClick={() => send(input)}
                  disabled={!input.trim() || loading}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-light/10 hover:bg-primary-light/20 text-primary-light disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer shrink-0"
                  aria-label="Send"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
