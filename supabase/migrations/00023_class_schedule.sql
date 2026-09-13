-- Weekly class schedule / timetable
CREATE TABLE IF NOT EXISTS class_schedule (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_class_schedule_user ON class_schedule(user_id, day_of_week);
ALTER TABLE class_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own schedule" ON class_schedule FOR ALL USING (auth.uid() = user_id);