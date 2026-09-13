import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"
import { QueryProvider } from "@/lib/query/provider"
import { ToastProvider } from "@/components/ui/toast-provider"
import logo from "@/assets/flowspace-logo.png"
import "./globals.css"

export const metadata: Metadata = {
  title: "FlowSpace, Personal Productivity Workspace",
  description:
    "A modern productivity workspace combining tasks, projects, notes, habits, focus sessions, and AI planning.",
  icons: {
    icon: logo.src,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FlowSpace",
  },
}

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-background text-text font-sans overflow-x-hidden">
        <Script id="sw-register" strategy="afterInteractive">
          {`if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js');
            });
          }`}
        </Script>
        <QueryProvider>
          {children}
        </QueryProvider>
        <ToastProvider />
        <Analytics />
      </body>
    </html>
  )
}
