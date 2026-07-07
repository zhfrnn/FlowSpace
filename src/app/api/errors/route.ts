import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { rateLimit } from "@/lib/rate-limit"
import type { ErrorLog, Json } from "@/types/database"

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const result = rateLimit({ key: `errors:${ip}`, max: 20, windowMs: 60_000 })

  if (!result.success) {
    return NextResponse.json(
      { ok: false, error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(Math.ceil((result.resetAt - Date.now()) / 1000)) } }
    )
  }

  try {
    const body: Record<string, unknown> = await request.json()
    const supabase = createServiceClient()

    const { error } = await supabase.from("error_logs").insert({
      message: String(body.message ?? "Unknown error"),
      stack_trace: body.stack != null ? String(body.stack) : null,
      severity: (body.severity as ErrorLog["severity"]) ?? "error",
      url: body.url != null ? String(body.url) : null,
      user_agent: request.headers.get("user-agent") ?? null,
      context: body.context != null ? (body.context as Json) : null,
    } as never)

    if (error) {
      console.error("[Error API] Supabase insert failed:", error.message)
      return NextResponse.json({ ok: false }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
