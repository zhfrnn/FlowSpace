import "server-only"

import { createServiceClient } from "@/lib/supabase/service"
import type { ErrorLog, Json } from "@/types/database"

export type LogSeverity = "debug" | "info" | "warning" | "error" | "fatal"

export interface LogContext {
  [key: string]: unknown
  userId?: string
  url?: string
}

export function captureError(error: unknown, context?: LogContext) {
  const message = error instanceof Error ? error.message : String(error)
  const stack = error instanceof Error ? error.stack : undefined
  return logToSupabase({ message, stack, severity: "error", context })
}

export function captureMessage(
  message: string,
  severity: LogSeverity = "info",
  context?: LogContext
) {
  return logToSupabase({ message, severity, context })
}

type LogEntry = {
  message: string
  stack?: string
  severity: LogSeverity
  context?: LogContext
}

async function logToSupabase(entry: LogEntry) {
  try {
    const supabase = createServiceClient()
    const { error } = await supabase.from("error_logs").insert({
      message: entry.message,
      stack_trace: entry.stack ?? null,
      severity: entry.severity,
      url: (entry.context?.url as string | undefined) ?? null,
      user_id: (entry.context?.userId as string | undefined) ?? null,
      context: (entry.context ?? null) as Json | null,
    } as never)
    if (error) {
      console.error("[Logger] Supabase insert failed:", error.message)
    }
  } catch (err) {
    console.error("[Logger] Failed to log error:", err)
  }
}
