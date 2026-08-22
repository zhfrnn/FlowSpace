import type { Metadata } from "next"
import { QueryProvider } from "@/lib/query/provider"
import logo from "@/assets/flowspace-logo.png"
import "./globals.css"

export const metadata: Metadata = {
  title: "FlowSpace · Personal Productivity Workspace",
  description:
    "A modern productivity workspace combining tasks, projects, notes, habits, focus sessions, and AI planning.",
  icons: {
    icon: logo.src,
  },
  themeColor: "#0A0A0A",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FlowSpace",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-background text-text font-sans overflow-x-hidden">
        <QueryProvider>
          {children}
        </QueryProvider>
      </body>
    </html>
  )
}
