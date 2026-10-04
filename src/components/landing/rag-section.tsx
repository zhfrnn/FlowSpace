"use client"

import { motion } from "framer-motion"
import { MessageSquareQuote, Layers, CalendarRange, Upload, FileText, Sparkles, Check } from "lucide-react"

const capabilities = [
  {
    icon: MessageSquareQuote,
    title: "Document-Based Q&A",
    description: "Upload course materials and ask questions. Answers are grounded in your own documents, not generic knowledge.",
  },
  {
    icon: Layers,
    title: "AI Quiz & SM-2 Flashcards",
    description: "Auto-generate quizzes and spaced-repetition flashcards from your notes using the SM-2 algorithm.",
  },
  {
    icon: CalendarRange,
    title: "3-Block Daily Planner",
    description: "AI schedules your day based on deadlines, energy levels, and study goals.",
  },
]

export function RAGSection() {
  return (
    <section id="ai" className="py-24 sm:py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/3 via-transparent to-primary/3 pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-[11px] uppercase tracking-[0.18em] text-primary-light font-medium">
              Retrieval-Augmented Intelligence
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-text tracking-tight">
              AI That Reads Your Syllabus
            </h2>
            <p className="mt-4 text-base text-text-secondary leading-relaxed max-w-lg">
              FlowSpace AI works with the materials you provide. Upload your readings, lecture notes, and textbooks. Get answers sourced directly from your course content.
            </p>

            <div className="mt-8 space-y-6">
              {capabilities.map((cap) => {
                const Icon = cap.icon
                return (
                  <div key={cap.title} className="flex gap-4">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4.5 h-4.5 text-primary-light" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-text mb-1">{cap.title}</h3>
                      <p className="text-sm text-text-secondary leading-relaxed">{cap.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>

          {/* Right: RAG Assistant Mockup */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="rounded-xl border border-border bg-card shadow-elevated overflow-hidden">
              {/* Header */}
              <div className="px-4 py-3 border-b border-border/60 bg-card-hover/50 flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-primary-light" />
                </div>
                <span className="text-xs font-medium text-text">FlowSpace RAG Assistant</span>
              </div>

              <div className="p-4 space-y-3">
                {/* Upload step */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background/60 border border-border/40">
                  <Upload className="w-3.5 h-3.5 text-text-tertiary" />
                  <span className="text-xs text-text-secondary">Stereochemistry_Ch7.pdf</span>
                  <Check className="w-3.5 h-3.5 text-primary-light ml-auto" />
                </div>

                {/* Processing */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background/60 border border-border/40">
                  <FileText className="w-3.5 h-3.5 text-text-tertiary" />
                  <span className="text-xs text-text-secondary">Processing document...</span>
                  <div className="ml-auto flex gap-0.5">
                    <span className="w-1 h-1 rounded-full bg-primary-light animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1 h-1 rounded-full bg-primary-light animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1 h-1 rounded-full bg-primary-light animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>

                {/* User question */}
                <div className="flex justify-end">
                  <div className="px-3 py-2 rounded-lg bg-border/40 text-xs text-text max-w-[80%]">
                    What&apos;s the difference between R and S configurations?
                  </div>
                </div>

                {/* AI answer with source */}
                <div className="px-3 py-2.5 rounded-lg bg-primary/8 border border-primary/15 text-xs text-text leading-relaxed">
                  R-configuration has counterclockwise priority order of substituents, while S-configuration is clockwise. Based on your uploaded notes, the Cahn-Ingold-Prelog rules determine this...
                </div>

                {/* Source citation */}
                <div className="flex items-center gap-1.5 px-3">
                  <span className="text-[10px] text-text-tertiary">Source:</span>
                  <span className="text-[10px] text-primary-light font-medium">Stereochemistry_Ch7.pdf, p.42</span>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-border/40">
                  <button className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-[11px] font-medium text-primary-light hover:bg-primary/15 transition-colors">
                    Generate Flashcards
                  </button>
                  <button className="px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-[11px] font-medium text-primary-light hover:bg-primary/15 transition-colors">
                    Create Quiz
                  </button>
                  <button className="px-3 py-1.5 rounded-lg bg-border/40 text-[11px] font-medium text-text-secondary hover:bg-border/60 transition-colors">
                    Save
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
