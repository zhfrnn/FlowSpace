-- Pomodoro mode for focus sessions + close column drift used by focus-actions.ts
ALTER TABLE focus_sessions ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'classic';
ALTER TABLE focus_sessions ADD COLUMN IF NOT EXISTS actual_minutes INTEGER;
ALTER TABLE focus_sessions ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;
