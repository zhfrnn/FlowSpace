"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Loader2, Mail } from "lucide-react"
import { signInWithGoogle, signInWithEmail, signUp } from "@/lib/auth/actions"
import { Logo } from "@/components/ui/logo"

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

export function AuthCard() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [resent, setResent] = useState(false)

  async function handleEmailAction(formData: FormData) {
    setError(null)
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

  return (
    <div className="w-full max-w-[520px] mx-auto">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 sm:p-8 lg:p-10"
      >
        {/* Section 1 + 2: Logo, Title, Subtitle */}
        <div className="flex flex-col gap-5">
          <motion.div variants={itemAnim}>
            <Logo variant="icon" size="md" />
          </motion.div>
          <div className="flex flex-col gap-2">
            <motion.h2 variants={itemAnim} className="text-xl font-semibold text-text tracking-tight">
              {isSignUp ? "Get started" : "Welcome back"}
            </motion.h2>
            <motion.p variants={itemAnim} className="text-sm text-text-secondary">
              {isSignUp
                ? "Create an account to start organizing your work."
                : "Sign in to continue where you left off."}
            </motion.p>
          </div>
        </div>

        {/* Section 3: Google Button */}
        <motion.div variants={itemAnim}>
          <form action={signInWithGoogle}>
            <button
              type="submit"
              disabled={submitting}
              className="group relative w-full flex items-center justify-center gap-3 px-4 h-11 rounded-xl border border-border bg-background text-text text-sm font-medium hover:bg-card hover:border-border-light transition-all duration-200 cursor-pointer overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </form>
        </motion.div>

        {/* Section 4: Divider */}
        <motion.div variants={itemAnim} className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-card px-3 text-text-secondary/50">or continue with email</span>
          </div>
        </motion.div>

        {/* Sections 5–9: Email Form */}
        <motion.div variants={itemAnim}>
          <form action={handleEmailAction} className="flex flex-col gap-5">
            {/* Section 5 + 6: Email + Password Fields */}
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <label htmlFor="email" className="text-xs text-text-secondary font-medium">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="w-full h-11 px-4 rounded-xl bg-background border border-border text-sm text-text placeholder:text-text-secondary/30 focus:outline-none focus:border-primary-light/40 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="password" className="text-xs text-text-secondary font-medium">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    placeholder="Enter your password"
                    className="w-full h-11 px-4 rounded-xl bg-background border border-border text-sm text-text placeholder:text-text-secondary/30 focus:outline-none focus:border-primary-light/40 focus:ring-1 focus:ring-primary-light/20 transition-all duration-200"
                  />
                </div>
              </div>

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
                    <p className="text-xs text-green-400 bg-green-500/10 px-3 py-2 rounded-lg">
                      Confirmation email sent! Check your inbox.
                    </p>
                  )}
                </div>
              )}

              {/* Section 7: Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-primary-light text-white text-sm font-medium hover:bg-primary-light/90 transition-all duration-200 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isSignUp ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  isSignUp ? "Create account" : "Sign in"
                )}
              </button>
            </div>

              {/* Section 8 + 9: Sign Up Link + Terms */}
              <div className="flex flex-col gap-4">
                <p className="text-center text-sm text-text-secondary">
                  {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => { setIsSignUp(!isSignUp); setError(null); setResent(false) }}
                    className="text-primary-light hover:text-primary-lighter transition-colors cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSignUp ? "Sign in" : "Sign up"}
                  </button>
                </p>
                {isSignUp && (
                  <p className="text-center text-xs text-text-secondary/40">
                    Password must be at least 6 characters.
                  </p>
                )}
                <p className="text-center text-xs text-text-secondary/40 leading-relaxed">
                  By continuing, you agree to our{" "}
                  <span className="underline underline-offset-2 cursor-default">Terms of Service</span>{" "}
                  and{" "}
                  <span className="underline underline-offset-2 cursor-default">Privacy Policy</span>.
                </p>
              </div>
          </form>
        </motion.div>
      </motion.div>
    </div>
  )
}
