import type { Metadata, Viewport } from "next"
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
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js');
            });
          }
        ` }} />
      </head>
      <body className="min-h-full bg-background text-text font-sans overflow-x-hidden">
        <QueryProvider>
          {children}
        </QueryProvider>
        <ToastProvider />
      </body>
    </html>
  )
}
