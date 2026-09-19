import { formatDateKey } from "@/lib/utils"

export interface SM2Result {
  interval_days: number
  ease_factor: number
  review_count: number
  next_review: string
}

export function calculateSM2(
  quality: number,
  currentInterval: number,
  currentEase: number,
  currentReviewCount: number
): SM2Result {
  // quality: 1-5 (1=blackout, 5=perfect)
  // If quality < 3: reset
  let newInterval: number
  let newEase: number
  let newReviewCount: number

  if (quality < 3) {
    // Failed: reset
    newInterval = 1
    newReviewCount = 0
    newEase = Math.max(1.3, currentEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
  } else {
    // Passed
    newReviewCount = currentReviewCount + 1
    if (newReviewCount === 1) {
      newInterval = 1
    } else if (newReviewCount === 2) {
      newInterval = 6
    } else {
      newInterval = Math.round(currentInterval * currentEase)
    }
    newEase = Math.max(1.3, currentEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
  }

  const nextReview = new Date()
  nextReview.setDate(nextReview.getDate() + newInterval)

  return {
    interval_days: newInterval,
    ease_factor: Math.round(newEase * 100) / 100,
    review_count: newReviewCount,
    next_review: formatDateKey(nextReview),
  }
}
