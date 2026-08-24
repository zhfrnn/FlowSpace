"use client"

import { useState, useRef } from "react"
import { motion } from "framer-motion"
import { Mail, Calendar, Save, Upload, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { updateProfile } from "@/components/settings/settings-actions"
import { uploadAvatar } from "@/lib/storage/actions"
import { exportToJSON, exportToCSV } from "@/lib/export"
import { createClient } from "@/lib/supabase/client"

interface SettingsFormProps {
  profile: {
    id: string
    email: string | null
    display_name: string | null
    avatar_url: string | null
    created_at: string
  }
}

export function SettingsForm({ profile }: SettingsFormProps) {
  const [displayName, setDisplayName] = useState(profile.display_name || "")
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "")
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const memberSince = new Date(profile.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  async function handleAvatarUpload(file: File) {
    setUploading(true)
    const formData = new FormData()
    formData.set("avatar", file)
    const result = await uploadAvatar(formData)
    setUploading(false)
    if (result?.avatarUrl) {
      setAvatarUrl(result.avatarUrl)
    }
  }

  async function handleSubmit(formData: FormData) {
    setSaving(true)
    setSaved(false)
    formData.set("display_name", displayName)
    formData.set("avatar_url", avatarUrl)
    const result = await updateProfile(formData)
    setSaving(false)
    if (!result?.error) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="max-w-lg"
    >
      <h1 className="text-page-title font-semibold text-text mb-6">Settings</h1>

      {/* Account Info */}
      <div className="rounded-lg bg-card border border-border px-5 py-5 mb-6">
        <h2 className="text-section-title uppercase tracking-wider text-text-secondary font-semibold mb-4">
          Account
        </h2>

        <div className="space-y-3">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-border/20">
            <Mail className="w-4 h-4 text-text-secondary shrink-0" />
            <div>
              <p className="text-xs text-text-secondary">Email</p>
              <p className="text-sm text-text">{profile.email || "No email"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-border/20">
            <Calendar className="w-4 h-4 text-text-secondary shrink-0" />
            <div>
              <p className="text-xs text-text-secondary">Member since</p>
              <p className="text-sm text-text">{memberSince}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <form
        action={handleSubmit}
        className="rounded-lg bg-card border border-border px-5 py-5 space-y-4"
      >
        <h2 className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
          Profile
        </h2>

        <div className="space-y-1.5">
          <Label htmlFor="display_name" className="text-xs text-text-secondary">Display Name</Label>
          <Input
            id="display_name"
            name="display_name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-text-secondary">Avatar</Label>
          <div className="flex items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleAvatarUpload(file)
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="gap-2"
            >
              <Upload className="w-4 h-4" />
              {uploading ? "Uploading…" : "Upload"}
            </Button>
            <Input
              id="avatar_url"
              name="avatar_url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="Or paste image URL"
              className="flex-1"
            />
          </div>
          {avatarUrl && (
            <div className="flex items-center gap-2 mt-2">
              <img
                src={avatarUrl}
                alt=""
                className="w-8 h-8 rounded-full object-cover border border-border"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
              />
              <span className="text-xs text-text-secondary">Preview</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-text-secondary">
            {saving ? "Saving…" : saved ? "Saved" : ""}
          </span>
          <Button type="submit" variant="primary" disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>

      {/* Export Data */}
      <div className="rounded-lg bg-card border border-border px-5 py-5 mt-6">
        <h2 className="text-section-title uppercase tracking-wider text-text-secondary font-semibold mb-4">
          Export Data
        </h2>
        <p className="text-xs text-text-secondary mb-4">Download your data as JSON or CSV files.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return
            const { data } = await supabase.from("tasks").select("*").eq("user_id", user.id)
            if (data) exportToJSON(data, "flowspace-tasks")
          }}>
            <Download className="w-4 h-4" /> Tasks
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return
            const { data } = await supabase.from("tasks").select("*").eq("user_id", user.id)
            if (data) exportToCSV(data, "flowspace-tasks")
          }}>
            <Download className="w-4 h-4" /> Tasks (CSV)
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return
            const { data } = await supabase.from("notes").select("*").eq("user_id", user.id)
            if (data) exportToJSON(data, "flowspace-notes")
          }}>
            <Download className="w-4 h-4" /> Notes
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return
            const { data } = await supabase.from("habits").select("*").eq("user_id", user.id)
            if (data) exportToJSON(data, "flowspace-habits")
          }}>
            <Download className="w-4 h-4" /> Habits
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
