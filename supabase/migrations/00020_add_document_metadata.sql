-- Add thumbnail and channel metadata to documents
ALTER TABLE documents ADD COLUMN thumbnail_url TEXT;
ALTER TABLE documents ADD COLUMN channel_name TEXT;
