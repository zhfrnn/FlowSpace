"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface Tab {
  id: string
  label: string
  count?: number
}

interface AcademicTabsProps {
  tabs: Tab[]
  activeTab: string
  onTabChange: (id: string) => void
  layoutId?: string
}

export function AcademicTabs({ tabs, activeTab, onTabChange, layoutId = "academic-tab-indicator" }: AcademicTabsProps) {
  return (
    <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none border-b border-border">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap cursor-pointer",
              isActive
                ? "text-text"
                : "text-text-tertiary hover:text-text-secondary"
            )}
          >
            {isActive && (
              <motion.div
                layoutId={layoutId}
                className="absolute bottom-0 left-0 right-0 h-[3px] bg-primary-light rounded-full"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            {tab.label}
            {tab.count !== undefined && (
              <span className={cn(
                "text-xs px-1.5 py-0.5 rounded-md",
                isActive ? "bg-primary-light/10 text-primary-light" : "bg-border/50 text-text-tertiary"
              )}>
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
