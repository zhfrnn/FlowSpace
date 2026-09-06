export interface Document {
  id: string
  user_id: string
  subject_id: string
  file_name: string
  file_type: string
  file_size: number | null
  status: "uploaded" | "processing" | "ready" | "failed"
  page_count: number | null
  error_message: string | null
  source_url: string | null
  thumbnail_url: string | null
  channel_name: string | null
  created_at: string
  updated_at: string
}

export interface DocumentChunk {
  id: string
  document_id: string
  chunk_index: number
  content: string
  page_number: number | null
  section: string | null
  heading: string | null
  token_count: number | null
  embedding: number[] | null
  created_at: string
}

export interface DocumentWithChunks extends Document {
  chunks: DocumentChunk[]
}
