import { LandingNav } from "./landing-nav"
import { HeroSection } from "./hero-section"
import { FeaturesSection } from "./features-section"
import { WorkflowSection } from "./workflow-section"
import { AcademicSection } from "./academic-section"
import { RAGSection } from "./rag-section"
import { GamificationSection } from "./gamification-section"
import { FAQSection } from "./faq-section"
import { CTASection } from "./cta-section"
import { Footer } from "./footer"

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main>
        <HeroSection />
        <FeaturesSection />
        <WorkflowSection />
        <AcademicSection />
        <RAGSection />
        <GamificationSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}
