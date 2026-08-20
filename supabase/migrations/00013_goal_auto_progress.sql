-- Auto goal progress: time-based (target_minutes) and task-based (subject_id)
ALTER TABLE study_goals ADD COLUMN IF NOT EXISTS target_minutes INTEGER;
ALTER TABLE study_goals ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL;
