"use client"

import { useState } from "react"
import { Lock, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"

export function PasswordChange() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("All fields are required")
      return
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters")
      return
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setSaving(true)
    const supabase = createClient()

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: (await supabase.auth.getUser()).data.user?.email ?? "",
      password: currentPassword,
    })
    if (signInError) {
      setError("Current password is incorrect")
      setSaving(false)
      return
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    })
    setSaving(false)
    if (updateError) {
      setError(updateError.message)
      return
    }

    setSuccess(true)
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    setTimeout(() => setSuccess(false), 3000)
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg bg-card border border-border px-5 py-5 space-y-4">
      <h2 className="text-section-title uppercase tracking-wider text-text-secondary font-semibold">
        Change Password
      </h2>

      <div className="space-y-1.5">
        <Label htmlFor="current_password" className="text-xs text-text-secondary">Current Password</Label>
        <Input
          id="current_password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Enter current password"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="new_password" className="text-xs text-text-secondary">New Password</Label>
        <Input
          id="new_password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="At least 6 characters"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm_password" className="text-xs text-text-secondary">Confirm New Password</Label>
        <Input
          id="confirm_password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
        />
      </div>

      {error && (
        <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-md">{error}</p>
      )}
      {success && (
        <p className="text-xs text-success bg-success/10 px-3 py-2 rounded-md">
          Password updated successfully
        </p>
      )}

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-text-secondary">&nbsp;</span>
        <Button type="submit" variant="primary" disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Saving…" : "Update Password"}
        </Button>
      </div>
    </form>
  )
}
