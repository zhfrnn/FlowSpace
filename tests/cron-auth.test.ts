import { describe, it, expect, vi, beforeEach } from "vitest"
import { GET } from "@/app/api/cron/check-reminders/route"

vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: () => ({ select: async () => ({ data: [] }) }),
  }),
}))

const call = (headers: Record<string, string> = {}, query = "") =>
  GET(new Request(`http://localhost/api/cron/check-reminders${query}`, { headers }))

beforeEach(() => {
  process.env.CRON_SECRET = "test-secret"
})

describe("cron auth", () => {
  it("rejects missing secret", async () => {
    expect((await call()).status).toBe(401)
  })

  it("accepts Vercel bearer header", async () => {
    expect((await call({ authorization: "Bearer test-secret" })).status).toBe(200)
  })

  it("accepts query secret for cron-job.org", async () => {
    expect((await call({}, "?cron_secret=test-secret")).status).toBe(200)
  })
})
