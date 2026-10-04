"use client"

import { useState } from "react"
import { AcademicTabs } from "@/components/academic/academic-tabs"
import { PasswordChange } from "./password-change"
import { NotificationSettings } from "./notification-settings"
import { ExportSection } from "./export-section"
import { ProfileIdentity, type ProfileIdentityProps } from "./profile-identity"
import type { NotificationPreference } from "@/types/database"

const TABS = [
  { id: "profile", label: "Profile & Identity" },
  { id: "security", label: "Security" },
  { id: "notifications", label: "Notifications" },
  { id: "export", label: "Export" },
]

interface SettingsTabsProps {
  identity: ProfileIdentityProps
  notifPrefs: NotificationPreference | null
}

export function SettingsTabs({ identity, notifPrefs }: SettingsTabsProps) {
  const [activeTab, setActiveTab] = useState("profile")

  return (
    <div className="flex flex-col gap-5">
      <AcademicTabs
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        layoutId="settings-tab-indicator"
      />

      {activeTab === "profile" && <ProfileIdentity {...identity} />}

      {activeTab === "security" && (
        <div className="flex flex-col gap-4 max-w-lg">
          <PasswordChange />
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="max-w-lg">
          <NotificationSettings initialPrefs={notifPrefs} />
        </div>
      )}

      {activeTab === "export" && <ExportSection />}
    </div>
  )
}
