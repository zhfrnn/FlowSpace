-- Add timezone to profiles for consistent time display
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'Asia/Jakarta';