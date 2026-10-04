-- 00027: Notes research-vault fields
-- Additive only — no data loss, defaults safe for existing rows, RLS unchanged.
ALTER TABLE notes ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';
ALTER TABLE notes ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS ai_summary text;
