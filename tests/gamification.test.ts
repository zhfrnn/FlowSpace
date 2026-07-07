import { describe, it, expect } from "vitest"
import { getLevelInfo, LEVEL_THRESHOLDS } from "@/features/gamification/constants"

describe("getLevelInfo", () => {
  it("returns level 1 at 0 XP", () => {
    const result = getLevelInfo(0)
    expect(result.level).toBe(1)
    expect(result.current).toBe(0)
    expect(result.next).toBe(100)
  })

  it("returns level 1 at 99 XP", () => {
    const result = getLevelInfo(99)
    expect(result.level).toBe(1)
    expect(result.current).toBe(99)
    expect(result.next).toBe(100)
  })

  it("returns level 2 at 100 XP", () => {
    const result = getLevelInfo(100)
    expect(result.level).toBe(2)
    expect(result.current).toBe(0)
    expect(result.next).toBe(200)
  })

  it("returns level 6 at 1500 XP (threshold boundary)", () => {
    const result = getLevelInfo(1500)
    expect(result.level).toBe(6)
    expect(result.current).toBe(0)
    expect(result.next).toBe(600)
  })

  it("returns max level for very high XP", () => {
    const result = getLevelInfo(100000)
    expect(result.level).toBe(LEVEL_THRESHOLDS.length)
    expect(result.current).toBe(100000 - LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1])
    expect(result.next).toBe(result.current)
  })
})
