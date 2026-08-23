"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"

export function CTASection() {
  return (
    <section className="py-24 sm:py-32 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-primary/3 to-transparent pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
        className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-text tracking-tight">
          Ready to take control?
        </h2>
        <p className="mt-4 text-lg text-text-secondary">
          Start building momentum today. It&apos;s personal and private.
        </p>
        <div className="mt-10">
          <Link href="/login?mode=signup">
            <Button variant="primary" size="lg">
              Get Started
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>
  )
}
