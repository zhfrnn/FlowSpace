"use server"

import { createActionClient } from "@/lib/supabase/server"
import { generateFlashcards } from "./generate"
import { calculateSM2 } from "./repetition"
import { formatDateKey } from "@/lib/utils"
import type { Flashcard, FlashcardReview, GenerateFlashcardInput } from "./types"

async function getSupabaseAndUser() {
  const supabase = await createActionClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, userId: user?.id ?? null }
}

export async function getFlashcardsBySubject(subjectId: string): Promise<Flashcard[]> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return []

  const { data } = await (supabase as any)
    .from("flashcards")
    .select("*")
    .eq("user_id", userId)
    .eq("subject_id", subjectId)
    .order("created_at", { ascending: false })

  return (data as Flashcard[]) ?? []
}

export async function getDueFlashcards(subjectId: string): Promise<Flashcard[]> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return []

  const today = formatDateKey()

  const { data } = await (supabase as any)
    .from("flashcards")
    .select("*")
    .eq("user_id", userId)
    .eq("subject_id", subjectId)
    .lte("next_review", today)
    .order("next_review", { ascending: true })

  return (data as Flashcard[]) ?? []
}

export async function createFlashcards(input: GenerateFlashcardInput): Promise<{ count?: number; flashcards?: Flashcard[]; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { error: "Not authenticated" }

  let generated
  try {
    generated = await generateFlashcards(input, { supabase, userId })
  } catch (err) {
    console.error(`[flashcard] createFlashcards error:`, err)
    return { error: err instanceof Error ? err.message : "Failed to generate flashcards" }
  }

  console.log(`[flashcard] createFlashcards: ${generated.length} cards generated`)
  if (generated.length === 0) {
    return { error: "No flashcards could be generated" }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: inserted, error } = await (supabase as any)
    .from("flashcards")
    .insert(
      generated.map((card) => ({
        user_id: userId,
        subject_id: input.subject_id,
        front: card.front,
        back: card.back,
        topic: card.topic,
        difficulty: card.difficulty,
        next_review: formatDateKey(),
        interval_days: 1,
        ease_factor: 2.5,
        review_count: 0,
        source_doc_ids: input.document_ids ?? null,
      }))
    )
    .select("*")

  if (error) return { error: `Failed to save flashcards: ${error.message}` }

  return { count: generated.length, flashcards: (inserted as Flashcard[]) ?? [] }
}

export async function reviewFlashcard(
  flashcardId: string,
  quality: number
): Promise<{ flashcard?: Flashcard; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { error: "Not authenticated" }

  // Get current card
  const { data: card } = await (supabase as any)
    .from("flashcards")
    .select("*")
    .eq("id", flashcardId)
    .eq("user_id", userId)
    .single()

  if (!card) return { error: "Flashcard not found" }

  const sm2 = calculateSM2(quality, card.interval_days, card.ease_factor, card.review_count)

  // Update card
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: updated, error: updateError } = await (supabase as any)
    .from("flashcards")
    .update({
      interval_days: sm2.interval_days,
      ease_factor: sm2.ease_factor,
      review_count: sm2.review_count,
      next_review: sm2.next_review,
    })
    .eq("id", flashcardId)
    .select("*")
    .single()

  if (updateError) return { error: `Failed to update card: ${updateError.message}` }

  // Save review history
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any)
    .from("flashcard_reviews")
    .insert({
      flashcard_id: flashcardId,
      quality,
    })

  return { flashcard: updated as Flashcard }
}

export async function deleteFlashcard(flashcardId: string): Promise<{ success: boolean; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { success: false, error: "Not authenticated" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("flashcards")
    .delete()
    .eq("id", flashcardId)
    .eq("user_id", userId)

  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function deleteAllFlashcardsBySubject(subjectId: string): Promise<{ success: boolean; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { success: false, error: "Not authenticated" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("flashcards")
    .delete()
    .eq("user_id", userId)
    .eq("subject_id", subjectId)

  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function resetFlashcardsBySubject(subjectId: string): Promise<{ success: boolean; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { success: false, error: "Not authenticated" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("flashcards")
    .update({
      next_review: formatDateKey(),
      ease_factor: 2.5,
      review_count: 0,
      source_doc_ids: null,
    })
    .eq("user_id", userId)
    .eq("subject_id", subjectId)

  if (error) return { success: false, error: error.message }
  return { success: true }
}