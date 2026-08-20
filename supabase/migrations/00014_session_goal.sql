-- Sessions can target a study goal (intentional study time)
ALTER TABLE study_sessions ADD COLUMN IF NOT EXISTS goal_id UUID REFERENCES study_goals(id) ON DELETE SET NULL;
