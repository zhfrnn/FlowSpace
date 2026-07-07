"use client"

import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

interface StatsCardProps {
  icon: React.ElementType
  title: string
  value: React.ReactNode
  accentColor: string
  iconBg?: string
  iconBgStyle?: React.CSSProperties
  iconColor?: string
  valueColor?: string
  gradient?: string
}

export function StatsCard({
  icon: Icon,
  title,
  value,
  accentColor,
  iconBg = "bg-border/20",
  iconBgStyle,
  iconColor = "text-text-secondary",
  valueColor = "text-text",
  gradient,
}: StatsCardProps) {
  const grad = gradient ?? `linear-gradient(135deg, ${accentColor}22, transparent)`

  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="group relative rounded-xl glass border border-border/20 overflow-hidden cursor-default shadow-sm"
    >
      <div
        className="absolute inset-0 opacity-[0.06] group-hover:opacity-[0.12] transition-opacity duration-500 rounded-xl pointer-events-none"
        style={{ background: grad }}
      />

      {/* Mobile/tablet layout: compact, value centered */}
      <div className="flex flex-col p-2 min-h-[90px] lg:hidden relative z-[1]">
        <div className="flex items-center gap-1.5">
          <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center shrink-0", iconBg)} style={iconBgStyle}>
            <Icon className={cn("w-3 h-3", iconColor)} />
          </div>
          <span className="text-[10px] font-medium text-text-secondary truncate">{title}</span>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <span className={cn("text-2xl font-bold text-text tabular-nums leading-none tracking-tight", valueColor)}>
            {value}
          </span>
        </div>
        <div
          className="h-[3px] rounded-full opacity-20 shrink-0"
          style={{ backgroundColor: accentColor }}
        />
      </div>

      {/* Desktop layout: compact horizontal */}
      <div className="hidden lg:flex items-center gap-3 p-4 relative z-[1]">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", iconBg)} style={iconBgStyle}>
          <Icon className={cn("w-4 h-4", iconColor)} />
        </div>
        <div className="min-w-0">
          <span className={cn("text-lg font-bold text-text tabular-nums leading-none", valueColor)}>
            {value}
          </span>
          <p className="text-[10px] text-text-tertiary mt-0.5 truncate">{title}</p>
        </div>
      </div>
    </motion.div>
  )
}
