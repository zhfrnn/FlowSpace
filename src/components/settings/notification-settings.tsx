"use client"

import { useState } from "react"
import { Bell, Clock, Monitor, Mail, Loader2, Save } from "lucide-react"
import { cn } from "@/lib/utils"
import type { NotificationPreference } from "@/types/database"

interface NotificationSettingsProps {
  initialPrefs: NotificationPreference | null
}

export function NotificationSettings({ initialPrefs }: NotificationSettingsProps) {
  const [prefs, setPrefs] = useState<NotificationPreference | null>(initialPrefs)
  const [saving, setSaving] = useState(false)

  async function handleToggle(key: keyof NotificationPreference) {
    if (!prefs) return
    setSaving(true)
    const newValue = !prefs[key]
    const prev = prefs
    setPrefs({ ...prefs, [key]: newValue } as NotificationPreference)

    try {
      const { updateNotificationPrefs } = await import("@/lib/reminders/server-actions")
      const result = await updateNotificationPrefs({ [key]: newValue })
      if (result) setPrefs(result as unknown as NotificationPreference)
    } catch {
      setPrefs(prev)
    } finally {
      setSaving(false)
    }
  }

  async function handleTimeChange(time: string) {
    if (!prefs) return
    setSaving(true)
    const prev = prefs
    setPrefs({ ...prefs, habit_reminder_time: time })

    try {
      const { updateNotificationPrefs } = await import("@/lib/reminders/server-actions")
      const result = await updateNotificationPrefs({ habit_reminder_time: time })
      if (result) setPrefs(result as unknown as NotificationPreference)
    } catch {
      setPrefs(prev)
    } finally {
      setSaving(false)
    }
  }

  if (!prefs) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-text-tertiary" />
      </div>
    )
  }

  const toggles: Array<{
    key: keyof NotificationPreference
    label: string
    description: string
    icon: typeof Bell
  }> = [
    {
      key: "deadline_today",
      label: "Deadline Hari Ini",
      description: "Notifikasi ketika task deadline hari ini",
      icon: Bell,
    },
    {
      key: "deadline_tomorrow",
      label: "Deadline Besok",
      description: "Pengingat task yang deadline besok",
      icon: Bell,
    },
    {
      key: "deadline_overdue",
      label: "Overdue Deadline",
      description: "Notifikasi task yang sudah lewat deadline",
      icon: Bell,
    },
    {
      key: "deadline_this_week",
      label: "Deadline Minggu Ini",
      description: "Pengingat task deadline minggu ini",
      icon: Bell,
    },
    {
      key: "habit_reminders",
      label: "Pengingat Habit",
      description: "Notifikasi untuk mengingatkan habit harian/mingguan",
      icon: Bell,
    },
    {
      key: "desktop_notifications",
      label: "Notifikasi Desktop",
      description: "Kirim notifikasi ke browser (push notification)",
      icon: Monitor,
    },
    {
      key: "email_notifications",
      label: "Notifikasi Email",
      description: "Kirim notifikasi via email",
      icon: Mail,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary-light/10 flex items-center justify-center">
          <Bell className="w-4.5 h-4.5 text-primary-light" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-text">Notification Preferences</h3>
          <p className="text-xs text-text-tertiary">Atur notifikasi yang ingin kamu terima</p>
        </div>
        {saving && <Loader2 className="w-4 h-4 animate-spin text-text-tertiary ml-auto" />}
      </div>

      <div className="space-y-1">
        {toggles.map(({ key, label, description, icon: Icon }) => {
          if (key === "desktop_notifications" || key === "email_notifications") return null
          return (
            <ToggleItem
              key={key}
              label={label}
              description={description}
              icon={Icon}
              checked={!!(prefs as any)[key]}
              onChange={() => handleToggle(key)}
            />
          )
        })}
      </div>

      {/* Habit reminder time */}
      <div className="flex items-center justify-between py-4 px-4 rounded-xl bg-white/[0.02] border border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary-light/10 flex items-center justify-center">
            <Clock className="w-4 h-4 text-primary-light" />
          </div>
          <div>
            <p className="text-sm text-text">Waktu Pengingat Habit</p>
            <p className="text-xs text-text-tertiary">Kirim pengingat habit setiap jam</p>
          </div>
        </div>
        <input
          type="time"
          value={prefs.habit_reminder_time || "09:00"}
          onChange={(e) => handleTimeChange(e.target.value)}
          className="bg-transparent border border-border/60 rounded-lg px-3 py-1.5 text-sm text-text focus:outline-none focus:border-primary-light transition-colors"
        />
      </div>

      {/* Desktop & email */}
      <div className="space-y-1">
        {toggles.map(({ key, label, description, icon: Icon }) => {
          if (key !== "desktop_notifications" && key !== "email_notifications") return null
          return (
            <ToggleItem
              key={key}
              label={label}
              description={description}
              icon={Icon}
              checked={!!(prefs as any)[key]}
              onChange={() => handleToggle(key)}
            />
          )
        })}
      </div>

      <p className="text-[11px] text-text-tertiary flex items-center gap-1">
        <Save className="w-3 h-3" />
        Perubahan disimpan otomatis
      </p>
    </div>
  )
}

function ToggleItem({
  label,
  description,
  icon: Icon,
  checked,
  onChange,
}: {
  label: string
  description: string
  icon: typeof Bell
  checked: boolean
  onChange: () => void
}) {
  return (
    <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-white/[0.02] border border-border/50 hover:bg-white/[0.03] transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-white/[0.04] flex items-center justify-center">
          <Icon className="w-4 h-4 text-text-secondary" />
        </div>
        <div>
          <p className="text-sm text-text">{label}</p>
          <p className="text-xs text-text-tertiary">{description}</p>
        </div>
      </div>
      <button
        onClick={onChange}
        className={cn(
          "relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0",
          checked ? "bg-primary-light" : "bg-white/[0.1]"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform",
            checked && "translate-x-5"
          )}
        />
      </button>
    </div>
  )
}
