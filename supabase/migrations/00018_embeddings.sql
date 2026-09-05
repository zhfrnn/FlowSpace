-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column to document_chunks (Gemini embedding-001 = 768 dimensions)
ALTER TABLE document_chunks ADD COLUMN IF NOT EXISTS embedding vector(768);

-- Add source_url to documents (for YouTube links)
ALTER TABLE documents ADD COLUMN IF NOT EXISTS source_url TEXT;

-- Vector similarity search index (cosine distance)
CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding
  ON document_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 50);

-- RPC function for vector search
CREATE OR REPLACE FUNCTION search_document_chunks(
  query_embedding vector(768),
  match_subject_id UUID,
  match_user_id UUID,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  chunk_id UUID,
  content TEXT,
  heading TEXT,
  page_number INT,
  document_id UUID,
  file_name TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id AS chunk_id,
    dc.content,
    dc.heading,
    dc.page_number,
    dc.document_id,
    d.file_name,
    1 - (dc.embedding <=> query_embedding) AS similarity
  FROM document_chunks dc
  JOIN documents d ON d.id = dc.document_id
  WHERE d.subject_id = match_subject_id
    AND d.user_id = match_user_id
    AND dc.embedding IS NOT NULL
  ORDER BY dc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
