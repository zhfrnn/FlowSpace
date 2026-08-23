import { LandingNav } from "./landing-nav"
import { HeroSection } from "./hero-section"
import { FeaturesSection } from "./features-section"
import { SocialProofSection } from "./social-proof-section"
import { FAQSection } from "./faq-section"
import { CTASection } from "./cta-section"

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main>
        <HeroSection />
        <FeaturesSection />
        <SocialProofSection />
        <FAQSection />
        <CTASection />
      </main>
      <footer className="py-8 border-t border-border/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-text-secondary/50">
            FlowSpace, Personal Productivity Workspace
          </p>
          <div className="flex items-center gap-4">
            <a href="/privacy" className="text-xs text-text-secondary/50 hover:text-text-secondary transition-colors">
              Privacy Policy
            </a>
            <a href="/terms" className="text-xs text-text-secondary/50 hover:text-text-secondary transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
