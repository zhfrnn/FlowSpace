import { describe, it, expect } from "vitest"
import { computeRiskScore, riskLevel } from "@/lib/academic/risk"

const now = new Date("2026-08-10T12:00:00")
const A = (due_date: string | null, priority = "medium", status = "todo"): any => ({ due_date, priority, status })
const E = (exam_date: string, readiness_level = "medium"): any => ({ exam_date, readiness_level })
const S = (started_at: string, duration_minutes: number, is_completed = true): any => ({ started_at, duration_minutes, is_completed })

describe("computeRiskScore", () => {
  it("returns 0 with no deadlines, exams, or study history", () => {
    expect(computeRiskScore([], [], [], now)).toBe(0)
  })

  it("scores medium with an overdue urgent task", () => {
    const score = computeRiskScore([A("2026-08-05", "urgent")], [], [], now)
    expect(score).toBeGreaterThanOrEqual(33)
    expect(score).toBeLessThan(66)
    expect(riskLevel(score)).toBe("medium")
  })

  it("ignores done assignments and task-less sessions", () => {
    const base = computeRiskScore([A("2026-08-05", "urgent", "done")], [], [S("2026-08-09", 30)], now)
    expect(base).toBeLessThan(33)
  })

  it("scores at least medium with an exam in 1 day at low readiness", () => {
    const score = computeRiskScore([], [E("2026-08-11", "low")], [], now)
    expect(score).toBeGreaterThanOrEqual(33)
  })

  it("returns 0 when the only exam is far away with high readiness", () => {
    const score = computeRiskScore([], [E("2026-09-20", "high")], [], now)
    expect(score).toBe(0)
  })

  it("momentum: 210 minutes studied this week lowers the score vs not studying", () => {
    const base = [E("2026-08-15", "medium")]
    const calm = computeRiskScore([], base, [], now)
    const studied = computeRiskScore([], base, [S("2026-08-09", 120), S("2026-08-08", 90)], now)
    expect(studied).toBeLessThan(calm)
  })

  it("riskLevel boundaries", () => {
    expect(riskLevel(0)).toBe("low")
    expect(riskLevel(32)).toBe("low")
    expect(riskLevel(33)).toBe("medium")
    expect(riskLevel(65)).toBe("medium")
    expect(riskLevel(66)).toBe("high")
  })
})
