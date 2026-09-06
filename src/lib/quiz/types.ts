export interface Quiz {
  id: string
  user_id: string
  subject_id: string
  title: string
  quiz_type: "multiple_choice" | "true_false" | "short_answer" | "fill_blank" | "matching"
  mode: "practice" | "exam"
  question_count: number
  difficulty: string
  created_at: string
}

export interface QuizQuestion {
  id: string
  quiz_id: string
  question_index: number
  question: string
  options: string[] | null
  correct_answer: string
  explanation: string | null
  topic: string | null
  difficulty: string
}

export interface QuizAttempt {
  id: string
  user_id: string
  quiz_id: string
  score: number
  total_questions: number
  answers: QuizAnswer[]
  completed_at: string
}

export interface QuizAnswer {
  question_id: string
  user_answer: string
  is_correct: boolean
}

export interface QuizWithQuestions extends Quiz {
  questions: QuizQuestion[]
  attempt_count?: number
  last_score?: number | null
}

export interface GenerateQuizInput {
  subject_id: string
  quiz_type: Quiz["quiz_type"]
  mode: Quiz["mode"]
  question_count: number
  difficulty: string
  document_ids?: string[]
}

export interface GeneratedQuestion {
  question: string
  type: string
  options: string[] | null
  correct_answer: string
  explanation: string
  topic: string
  difficulty: string
}
