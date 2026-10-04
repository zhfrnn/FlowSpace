"use server"

import { createActionClient } from "@/lib/supabase/server"
import { generateFlashcards } from "./generate"
import { calculateSM2 } from "./repetition"
import { formatDateKey } from "@/lib/utils"
import { groqChatJSON } from "@/lib/ai/client"
import type { Flashcard, FlashcardReview, GenerateFlashcardInput, GeneratedFlashcard } from "./types"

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function insertGeneratedCards(supabase: any, userId: string, cards: GeneratedFlashcard[], subjectId: string, documentIds?: string[]) {
  const { data: inserted, error } = await supabase
    .from("flashcards")
    .insert(
      cards.map((card) => ({
        user_id: userId,
        subject_id: subjectId,
        front: card.front,
        back: card.back,
        topic: card.topic,
        difficulty: card.difficulty,
        next_review: formatDateKey(),
        interval_days: 1,
        ease_factor: 2.5,
        review_count: 0,
        source_doc_ids: documentIds ?? null,
      }))
    )
    .select("*")

  if (error) return { error: `Failed to save flashcards: ${error.message}` }
  return { flashcards: (inserted as Flashcard[]) ?? [] }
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

  const saved = await insertGeneratedCards(supabase, userId, generated, input.subject_id, input.document_ids)
  if (saved.error) return { error: saved.error }

  return { count: generated.length, flashcards: saved.flashcards }
}

/**
 * generateFlashcardsFromText — Flashcard langsung dari teks bebas (mis. isi note),
 * bypass RAG dokumen subject.
 */
export async function generateFlashcardsFromText(input: {
  subject_id: string
  text: string
  count: number
}): Promise<{ count?: number; subject_id?: string; error?: string }> {
  const { supabase, userId } = await getSupabaseAndUser()
  if (!userId) return { error: "Not authenticated" }
  if (!input.text.trim()) return { error: "No text to generate from." }

  const count = Math.min(Math.max(input.count, 1), 30)
  const context = input.text.slice(0, 8000)

  const result = await groqChatJSON<{ flashcards: GeneratedFlashcard[] }>(
    [
      {
        role: "system",
        content: `You are an expert flashcard generator. Generate exactly ${count} flashcards.

LANGUAGE RULE (strict): Detect the dominant language of the context below. ALL output fields — front, back, topic — must be in that single language only. ZERO mixing.

You MUST return valid JSON with this EXACT structure:
{
  "flashcards": [
    {
      "front": "Apa itu fotosintesis?",
      "back": "Fotosintesis adalah proses tanaman mengubah cahaya matahari menjadi energi.",
      "topic": "Biologi",
      "difficulty": "medium"
    }
  ]
}

FIELD RULES:
- "front": The question or term. Concise, 1-2 sentences.
- "back": The answer or definition. Must contain the actual answer with real content. NEVER empty.
- "topic": A relevant topic name.
- "difficulty": "medium"

DO NOT use any other field names. Every flashcard MUST have all 4 fields with non-empty string values.`,
      },
      { role: "user", content: `Generate ${count} flashcards from this material:\n\n${context}` },
    ],
    { temperature: 0.7, maxTokens: 4096 }
  )

  if ("error" in result) return { error: result.error }

  const cards = (result.flashcards ?? [])
    .filter((c) => c.front?.trim() && c.back?.trim())
    .slice(0, count)

  if (cards.length === 0) return { error: "AI returned no usable flashcards. Try again." }

  const saved = await insertGeneratedCards(supabase, userId, cards, input.subject_id)
  if (saved.error) return { error: saved.error }

  return { count: cards.length, subject_id: input.subject_id }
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