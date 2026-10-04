"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown } from "lucide-react"

const faqs = [
  {
    question: "What is FlowSpace?",
    answer:
      "FlowSpace is an AI-powered academic productivity workspace. It combines task management, note-taking, habit tracking, focus sessions, and AI-assisted learning into a single platform designed for students.",
  },
  {
    question: "Who is FlowSpace for?",
    answer:
      "FlowSpace is built for school and college students who need to manage multiple courses, assignments, exams, and study schedules. It also works for high school students preparing for entrance exams and anyone who wants a structured study system.",
  },
  {
    question: "How does the AI work?",
    answer:
      "FlowSpace uses Retrieval-Augmented Generation (RAG). You upload your own course materials such as lecture notes, textbooks, and syllabi. The AI answers questions based on your documents, not generic internet knowledge. Every answer includes source citations from your materials.",
  },
  {
    question: "Can I upload my own learning materials?",
    answer:
      "Yes. FlowSpace supports PDF uploads, URL imports, and YouTube transcript extraction. Your materials are processed, chunked, and indexed for retrieval. You can upload syllabi, lecture slides, textbook chapters, and research papers.",
  },
  {
    question: "Can FlowSpace manage tasks and projects?",
    answer:
      "Yes. FlowSpace includes a full task management system with priorities, due dates, status tracking, and project grouping. Tasks can be linked to specific courses and study goals for academic context.",
  },
  {
    question: "Does FlowSpace support habits and focus sessions?",
    answer:
      "Yes. FlowSpace includes a Pomodoro-style focus timer with multiple duration presets, automatic session logging, and completion chimes. Habit tracking includes daily and weekly habits with streaks, heatmaps, and XP rewards.",
  },
  {
    question: "Is FlowSpace available on multiple devices?",
    answer:
      "Yes. FlowSpace is a Progressive Web App (PWA). You can install it on your phone, tablet, or desktop. Core features like tasks, notes, and habits work offline. AI features require an internet connection.",
  },
  {
    question: "What does the free plan include?",
    answer:
      "FlowSpace is currently free for all users. This includes all features: tasks, projects, notes, habits, focus sessions, academic tracking, AI chat, RAG document processing, quizzes, flashcards, and the AI planner.",
  },
]

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="rounded-lg bg-card border border-border/60 mb-2 overflow-hidden hover:border-border-light transition-colors">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-5 py-4 flex items-center justify-between text-left cursor-pointer group"
      >
        <span className="text-sm font-medium text-text group-hover:text-primary-light transition-colors pr-4">
          {question}
        </span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="shrink-0"
        >
          <ChevronDown className="w-4 h-4 text-text-secondary" />
        </motion.div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-4 text-sm text-text-secondary leading-relaxed">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function FAQSection() {
  return (
    <section className="py-20 sm:py-24">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-text tracking-tight">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-text-secondary">
            Everything you need to know about FlowSpace.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {faqs.map((faq) => (
            <FAQItem
              key={faq.question}
              question={faq.question}
              answer={faq.answer}
            />
          ))}
        </motion.div>
      </div>
    </section>
  )
}
