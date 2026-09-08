export interface Flashcard {
  id: string
  user_id: string
  subject_id: string
  front: string
  back: string
  topic: string | null
  difficulty: string
  next_review: string
  interval_days: number
  ease_factor: number
  review_count: number
  source_doc_ids: string[] | null
  created_at: string
}

export interface FlashcardReview {
  id: string
  flashcard_id: string
  quality: number
  reviewed_at: string
}

export interface GenerateFlashcardInput {
  subject_id: string
  count: number
  difficulty: string
  document_ids?: string[]
}

export interface GeneratedFlashcard {
  front: string
  back: string
  topic: string
  difficulty: string
}
