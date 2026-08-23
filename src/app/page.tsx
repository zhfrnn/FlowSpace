import { LandingPage } from "@/components/landing/landing-page"

/**
 * Root Page (/) — Landing Page.
 *
 * Halaman publik yang menjelaskan FlowSpace.
 * User bisa login atau sign up dari sini.
 * Jika sudah login, proxy akan redirect ke /dashboard.
 */
export default function Home() {
  return <LandingPage />
}
