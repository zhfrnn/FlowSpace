"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Loader2, Lock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { AuthHeader } from "@/components/auth/auth-header"
import { AuthFooter } from "@/components/auth/auth-footer"

const inputBase =
  "w-full h-11 rounded-md bg-background border border-border text-sm text-text placeholder:text-text-secondary/30 focus:outline-none focus:border-primary-light/50 focus:ring-1 focus:ring-primary-light/25 transition-all duration-150"

function ResetForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<"loading" | "ready" | "invalid">("loading")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false

    async function init() {
      const code = searchParams.get("code")
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (cancelled) return
        if (error) {
          setStatus("invalid")
          return
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (cancelled) return
      setStatus(session ? "ready" : "invalid")
    }

    init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) {
        setStatus("ready")
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [searchParams])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
      return
    }
    if (password !== confirm) {
      setError("Passwords do not match.")
      return
    }
    setSubmitting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setError(error.message)
        return
      }
      router.push("/dashboard")
      router.refresh()
    } finally {
      setSubmitting(false)
    }
  }

  if (status === "loading") {
    return (
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6 flex items-center justify-center gap-3 h-48">
        <Loader2 className="w-4 h-4 animate-spin text-primary-light" />
        <span className="text-sm text-text-secondary">Verifying reset link...</span>
      </div>
    )
  }

  if (status === "invalid") {
    return (
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6 text-center">
        <div className="w-10 h-10 rounded-lg bg-danger/10 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5 text-danger" />
        </div>
        <h1 className="text-lg font-semibold text-text">Reset link invalid or expired</h1>
        <p className="mt-2 text-sm text-text-secondary leading-relaxed">
          This password reset link is no longer valid. Request a new one from the login page.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center justify-center gap-2 w-full h-11 rounded-md bg-primary-light text-background text-sm font-semibold hover:bg-primary-light/90 transition-all duration-150 active:scale-[0.98]"
        >
          Back to login <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
        <Lock className="w-5 h-5 text-primary-light" />
      </div>
      <h1 className="text-xl font-semibold text-text tracking-tight">Set a new password</h1>
      <p className="mt-1.5 text-sm text-text-secondary">Choose a strong password for your workspace.</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-password" className="text-xs text-text-secondary font-medium">
            New password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
            <input
              id="new-password"
              type={show ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className={`${inputBase} pl-10 pr-10`}
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-text-tertiary hover:text-text transition-colors cursor-pointer"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirm-password" className="text-xs text-text-secondary font-medium">
            Confirm password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
            <input
              id="confirm-password"
              type={show ? "text" : "password"}
              required
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat the new password"
              className={`${inputBase} pl-10 pr-4`}
            />
          </div>
        </div>

        {error && (
          <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg leading-relaxed">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-md bg-primary-light text-background text-sm font-semibold hover:bg-primary-light/90 transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-1"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              Update password <span aria-hidden>&rarr;</span>
            </>
          )}
        </button>
      </form>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AuthHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-4">
        <div className="w-full max-w-[480px]">
          <Suspense
            fallback={
              <div className="rounded-lg border border-border bg-card p-5 sm:p-6 flex items-center justify-center gap-3 h-48">
                <Loader2 className="w-4 h-4 animate-spin text-primary-light" />
              </div>
            }
          >
            <ResetForm />
          </Suspense>
        </div>
      </main>
      <AuthFooter />
    </div>
  )
}
