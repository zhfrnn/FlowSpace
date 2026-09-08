-- Track which documents were used to generate flashcards (hard lock per-file)
ALTER TABLE flashcards ADD COLUMN IF NOT EXISTS source_doc_ids TEXT[];
