"use client"

import { motion } from "framer-motion"
import { ListTodo, Timer, Target, Flame, Sparkles, ChevronRight } from "lucide-react"

export function ProductPreview() {
  return (
    <div className="relative rounded-xl border border-border bg-card/80 backdrop-blur-xl shadow-elevated overflow-hidden">
      {/* Window chrome */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-card-hover/50">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-danger/60" />
          <span className="w-3 h-3 rounded-full bg-warning/60" />
          <span className="w-3 h-3 rounded-full bg-success/60" />
        </div>
        <span className="hidden sm:block text-xs text-text-tertiary">FlowSpace Workspace</span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
          <span className="w-1.5 h-1.5 rounded-full bg-primary-light animate-pulse" />
          <span className="hidden sm:inline text-[10px] font-medium text-primary-light">Session 25:00</span>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Deep Focus Cycle */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
                <Timer className="w-3.5 h-3.5 text-primary-light" />
              </div>
              <span className="text-xs font-medium text-text-secondary">Deep Focus Cycle</span>
            </div>
            <div className="text-2xl font-bold text-text font-mono">24:37</div>
            <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary-light"
                initial={{ width: "0%" }}
                animate={{ width: "18%" }}
                transition={{ duration: 2, ease: "easeOut" }}
              />
            </div>
            <div className="mt-1.5 text-[10px] text-text-tertiary">Pomodoro 1 of 4</div>
          </div>

          {/* Today's Prioritized Work */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-md bg-info/10 flex items-center justify-center">
                <ListTodo className="w-3.5 h-3.5 text-info" />
              </div>
              <span className="text-xs font-medium text-text-secondary">Today&apos;s Work</span>
            </div>
            <div className="space-y-2">
              {[
                { task: "Hash Table Analysis", tag: "urgent", done: false },
                { task: "Lab Report Draft", tag: "high", done: false },
                { task: "Review Ch. 7 Notes", tag: "medium", done: true },
              ].map((item) => (
                <div key={item.task} className="flex items-center gap-2">
                  <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                    item.done ? "bg-primary-light border-primary-light" : "border-border-light"
                  }`}>
                    {item.done && (
                      <svg className="w-2.5 h-2.5 text-background" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className={`text-xs truncate ${item.done ? "text-text-tertiary line-through" : "text-text"}`}>
                    {item.task}
                  </span>
                  <ChevronRight className="w-3 h-3 text-text-tertiary shrink-0 ml-auto" />
                </div>
              ))}
            </div>
          </div>

          {/* Exam Countdown */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-md bg-warning/10 flex items-center justify-center">
                <Target className="w-3.5 h-3.5 text-warning" />
              </div>
              <span className="text-xs font-medium text-text-secondary">Exam Countdown</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text">Data Structures</span>
                <span className="text-xs font-bold text-danger">3d</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-text">Organic Chem</span>
                <span className="text-xs font-bold text-warning">7d</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-text">Linear Algebra</span>
                <span className="text-xs font-bold text-text-secondary">14d</span>
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-border/40">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-tertiary">Readiness</span>
                <span className="text-[10px] font-medium text-primary-light">78%</span>
              </div>
              <div className="mt-1 h-1 rounded-full bg-border overflow-hidden">
                <div className="h-full w-[78%] rounded-full bg-primary-light" />
              </div>
            </div>
          </div>

          {/* Daily Discipline Streak */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-md bg-danger/10 flex items-center justify-center">
                <Flame className="w-3.5 h-3.5 text-danger" />
              </div>
              <span className="text-xs font-medium text-text-secondary">Daily Discipline</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-text">12</span>
              <span className="text-xs text-text-secondary">day streak</span>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className={`aspect-square rounded-sm ${
                    i < 5 ? "bg-primary-light/60" : i === 5 ? "bg-primary-light/30" : "bg-border/40"
                  }`}
                />
              ))}
            </div>
            <div className="mt-2 text-[10px] text-text-tertiary">156 XP this week</div>
          </div>

          {/* Progress Overview */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
                <Target className="w-3.5 h-3.5 text-primary-light" />
              </div>
              <span className="text-xs font-medium text-text-secondary">Course Progress</span>
            </div>
            <div className="space-y-2.5">
              {[
                { name: "Data Structures", pct: 65, color: "bg-primary-light" },
                { name: "Organic Chemistry", pct: 42, color: "bg-warning" },
                { name: "Linear Algebra", pct: 88, color: "bg-info" },
              ].map((course) => (
                <div key={course.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-text-secondary truncate">{course.name}</span>
                    <span className="text-[10px] text-text-tertiary">{course.pct}%</span>
                  </div>
                  <div className="h-1 rounded-full bg-border overflow-hidden">
                    <div className={`h-full rounded-full ${course.color}`} style={{ width: `${course.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Syllabus Grounded AI */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-md bg-accent-purple/10 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-accent-purple" />
              </div>
              <span className="text-xs font-medium text-text-secondary">Syllabus AI</span>
            </div>
            <div className="space-y-2">
              <div className="px-2.5 py-1.5 rounded-md bg-border/30 text-xs text-text-secondary max-w-[85%]">
                Explain R vs S configuration in ch.7
              </div>
              <div className="px-2.5 py-1.5 rounded-md bg-primary/10 border border-primary/15 text-xs text-text ml-auto max-w-[85%]">
                Based on your uploaded notes: R-configuration has counterclockwise priority...
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1">
              <span className="text-[10px] text-text-tertiary">Source:</span>
              <span className="text-[10px] text-primary-light">Stereochemistry.pdf</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
