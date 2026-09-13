-- Add time fields to exams
ALTER TABLE academic_exams ADD COLUMN IF NOT EXISTS start_time TIME;
ALTER TABLE academic_exams ADD COLUMN IF NOT EXISTS end_time TIME;