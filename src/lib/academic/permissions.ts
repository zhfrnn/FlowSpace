import "server-only"

import { createClient } from "@/lib/supabase/server"

export type PricingTier = "free" | "student" | "pro"

export const LIMITS = {
  free: { goals: 1, exams: 3, subjects: 10, assignmentsPerSubject: 10 },
  student: { goals: 100, exams: 100, subjects: 100, assignmentsPerSubject: 100 },
  pro: { goals: 9999, exams: 9999, subjects: 9999, assignmentsPerSubject: 9999 },
}

export async function getUserTier(userId: string): Promise<PricingTier> {
  // ponytail: hardcoded free for now; read from profiles.subscription_tier when Stripe is wired
  return "free"
}

export async function checkLimit(
  userId: string,
  resource: "goals" | "exams" | "subjects"
): Promise<{ allowed: boolean; current: number; limit: number }> {
  const supabase = await createClient()
  const tier = await getUserTier(userId)
  const limit = LIMITS[tier][resource]

  const { count } = await supabase
    .from(resource === "goals" ? "study_goals" : resource)
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)

  return {
    allowed: (count ?? 0) < limit,
    current: count ?? 0,
    limit,
  }
}
