"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"

export function CTASection() {
  return (
    <section id="cta" className="py-24 sm:py-32">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="relative rounded-2xl border border-primary/30 bg-card p-8 sm:p-12 text-center overflow-hidden"
        >
          {/* Subtle green glow */}
          <div className="absolute inset-0 bg-gradient-to-b from-primary/8 via-transparent to-primary/5 pointer-events-none" />
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-primary/10 blur-[60px] pointer-events-none" />

          <div className="relative z-10">
            <span className="text-xs font-medium text-primary-light">
              Ready to transform your academic workflow?
            </span>
            <h2 className="mt-4 text-2xl sm:text-3xl font-bold text-text tracking-tight">
              Start building momentum
            </h2>
            <p className="mt-4 text-base text-text-secondary max-w-lg mx-auto">
              Join students who replaced scattered tools with one connected workspace.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/login?mode=signup">
                <Button variant="primary" size="lg" className="w-full sm:w-auto">
                  Get Started for Free
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  Log in with School Email
                </Button>
              </Link>
            </div>

            <p className="mt-4 text-xs text-text-tertiary">
              No credit card required
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
