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
      label: "Today's Deadline",
      description: "Notify when task deadline is today",
      icon: Bell,
    },
    {
      key: "deadline_tomorrow",
      label: "Tomorrow's Deadline",
      description: "Reminder for tasks due tomorrow",
      icon: Bell,
    },
    {
      key: "deadline_overdue",
      label: "Overdue Deadline",
      description: "Notify for overdue tasks",
      icon: Bell,
    },
    {
      key: "deadline_this_week",
      label: "This Week's Deadline",
      description: "Reminder for tasks due this week",
      icon: Bell,
    },
    {
      key: "habit_reminders",
      label: "Habit Reminders",
      description: "Reminders for daily/weekly habits",
      icon: Bell,
    },
    {
      key: "desktop_notifications",
      label: "Desktop Notifications",
      description: "Send notifications to browser (push notification)",
      icon: Monitor,
    },
    {
      key: "email_notifications",
      label: "Email Notifications",
      description: "Send notifications via email",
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
          <p className="text-xs text-text-tertiary">Choose which notifications you want to receive</p>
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
            <p className="text-sm text-text">Habit Reminder Time</p>
            <p className="text-xs text-text-tertiary">Send habit reminders at</p>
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

      <p className="text-tiny text-text-tertiary flex items-center gap-1">
        <Save className="w-3 h-3" />
        Changes saved automatically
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
