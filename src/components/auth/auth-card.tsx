"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { Loader2, Mail, Lock, Eye, EyeOff } from "lucide-react"
import { signInWithGoogle, signInWithEmail, signUp, forgotPassword } from "@/lib/auth/actions"

const itemAnim = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] as const } },
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.15 },
  },
}

const inputBase =
  "w-full h-11 rounded-md bg-background border text-sm text-text placeholder:text-text-secondary/30 focus:outline-none focus:border-primary-light/50 focus:ring-1 focus:ring-primary-light/25 transition-all duration-150"

export function AuthCard() {
  const searchParams = useSearchParams()
  const [isSignUp, setIsSignUp] = useState(searchParams.get("mode") === "signup")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [resent, setResent] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  // ponytail: visual only; Supabase sessions persist by default
  const [remember, setRemember] = useState(true)
  const [forgotMsg, setForgotMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)
  const [sendingReset, setSendingReset] = useState(false)

  const inputBorder = error ? "border-danger/50" : "border-border"

  async function handleEmailAction(formData: FormData) {
    setError(null)
    setForgotMsg(null)
    setSubmitting(true)
    try {
      const result = isSignUp
        ? await signUp(formData)
        : await signInWithEmail(formData)
      if (result?.error) {
        setError(result.error)
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleForgotPassword() {
    const emailInput = document.getElementById("email") as HTMLInputElement
    const email = emailInput?.value
    setSendingReset(true)
    setForgotMsg(null)
    try {
      const result = await forgotPassword(email || "")
      if (result.error) {
        setForgotMsg({ type: "err", text: result.error })
      } else {
        setForgotMsg({ type: "ok", text: result.success || "Check your email for a reset link." })
      }
    } finally {
      setSendingReset(false)
    }
  }

  async function handleResendConfirmation() {
    const emailInput = document.getElementById("email") as HTMLInputElement
    const email = emailInput?.value
    if (!email) {
      setError("Enter your email above, then click Resend confirmation.")
      return
    }
    setSubmitting(true)
    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()
      const { error } = await supabase.auth.resend({ type: "signup", email })
      if (error) {
        setError(error.message)
      } else {
        setResent(true)
        setError(null)
      }
    } finally {
      setSubmitting(false)
    }
  }

  function toggleMode() {
    setIsSignUp(!isSignUp)
    setError(null)
    setResent(false)
    setForgotMsg(null)
  }

  return (
    <div className="w-full max-w-[480px] mx-auto">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6"
      >
        {/* Header */}
        <div className="flex flex-col">
          <motion.h1 variants={itemAnim} className="text-xl font-semibold text-text tracking-tight">
            {isSignUp ? "Get started" : "Welcome back"}
          </motion.h1>
          <motion.p variants={itemAnim} className="mt-1.5 text-sm text-text-secondary leading-relaxed">
            {isSignUp
              ? "Create your academic workspace account in seconds."
              : "Log in to your academic workspace and daily focus hub"}
          </motion.p>
        </div>

        {/* Email & password form */}
        <motion.div variants={itemAnim}>
          <form action={handleEmailAction} className="flex flex-col gap-3">
            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-xs text-text-secondary font-medium">
                University or Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="marcus.vance@stanford.edu"
                  className={`${inputBase} ${inputBorder} pl-10 pr-4`}
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="password" className="text-xs text-text-secondary font-medium">
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={sendingReset}
                    className="text-xs text-primary-light hover:text-primary-lighter font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {sendingReset ? "Sending..." : "Forgot password?"}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder={isSignUp ? "Create a password" : "academicResearch2025!"}
                  className={`${inputBase} ${inputBorder} pl-10 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-text-tertiary hover:text-text transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember + Encrypted */}
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded accent-primary-light cursor-pointer"
                />
                <span className="text-xs text-text-secondary">Remember this device for 30 days</span>
              </label>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-medium text-primary-light shrink-0">
                <Lock className="w-2.5 h-2.5" />
                Encrypted
              </span>
            </div>

            {/* Forgot password feedback */}
            {forgotMsg && (
              <p
                className={`text-xs px-3 py-2 rounded-lg leading-relaxed ${
                  forgotMsg.type === "ok"
                    ? "text-primary-light bg-primary-light/10"
                    : "text-danger bg-danger/10"
                }`}
              >
                {forgotMsg.text}
              </p>
            )}

            {/* Error */}
            {error && (
              <div className="space-y-2">
                <p className="text-xs text-danger bg-danger/10 px-3 py-2 rounded-lg leading-relaxed">
                  {error}
                </p>
                {error.includes("Email not confirmed") && !resent && (
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={submitting}
                    className="text-xs text-primary-light hover:text-primary-lighter transition-colors cursor-pointer font-medium disabled:opacity-50"
                  >
                    Resend confirmation email
                  </button>
                )}
                {resent && (
                  <p className="text-xs text-primary-light bg-primary-light/10 px-3 py-2 rounded-lg">
                    Confirmation email sent! Check your inbox.
                  </p>
                )}
              </div>
            )}

            {/* CTA */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-md bg-primary-light text-background text-sm font-semibold hover:bg-primary-light/90 transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isSignUp ? "Creating account..." : "Logging in..."}
                </>
              ) : (
                <>
                  {isSignUp ? "Create account" : "Log In to Workspace"}
                  <span aria-hidden>&rarr;</span>
                </>
              )}
            </button>

            {isSignUp && (
              <p className="text-center text-xs text-text-tertiary">
                Password must be at least 6 characters.
              </p>
            )}
          </form>
        </motion.div>

        {/* Divider */}
        <motion.div variants={itemAnim} className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-card px-3 text-text-tertiary">or</span>
          </div>
        </motion.div>

        {/* Google */}
        <motion.div variants={itemAnim}>
          <form action={signInWithGoogle}>
            <button
              type="submit"
              disabled={submitting}
              className="group relative w-full flex items-center justify-center gap-3 px-4 h-11 rounded-md border border-border bg-background text-text text-sm font-medium hover:bg-card-hover hover:border-border-light transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </form>
        </motion.div>

        {/* Register link */}
        <motion.div variants={itemAnim}>
          <p className="text-center text-sm text-text-secondary">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              disabled={submitting}
              onClick={toggleMode}
              className="text-primary-light hover:text-primary-lighter transition-colors cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSignUp ? "Sign in" : "Create account / Get Started Free"}
            </button>
            {!isSignUp && <span className="text-primary-light"> &#8599;</span>}
          </p>
        </motion.div>
      </motion.div>
    </div>
  )
}
