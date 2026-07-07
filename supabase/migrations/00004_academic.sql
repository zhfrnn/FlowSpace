-- ============================================
-- FLOWSPACE — Academic Module Schema
-- ============================================

-- ----------------------------
-- 1. ENUM TYPES
-- ----------------------------
CREATE TYPE readiness_level AS ENUM ('low', 'medium', 'high');
CREATE TYPE assignment_status AS ENUM ('todo', 'in_progress', 'done');
CREATE TYPE study_goal_category AS ENUM ('study', 'utbk');

-- ----------------------------
-- 2. TABLES
-- ----------------------------

-- 2a. SUBJECTS (Mata pelajaran / mata kuliah)
CREATE TABLE subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#8B5CF6',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX subjects_user_id_idx ON subjects(user_id);

CREATE TRIGGER subjects_updated_at
  BEFORE UPDATE ON subjects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 2b. ASSIGNMENTS (Tugas dengan bobot)
CREATE TABLE assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  weight INTEGER DEFAULT 1,
  priority task_priority DEFAULT 'medium',
  status assignment_status DEFAULT 'todo',
  due_date TIMESTAMPTZ,
  points INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX assignments_user_id_idx ON assignments(user_id);
CREATE INDEX assignments_subject_id_idx ON assignments(subject_id);
CREATE INDEX assignments_status_idx ON assignments(status);
CREATE INDEX assignments_due_date_idx ON assignments(due_date);

CREATE TRIGGER assignments_updated_at
  BEFORE UPDATE ON assignments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 2c. EXAMS (Ujian / evaluasi)
CREATE TABLE exams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  exam_date DATE NOT NULL,
  score INTEGER,
  target_score INTEGER,
  readiness_level readiness_level DEFAULT 'low',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX exams_user_id_idx ON exams(user_id);
CREATE INDEX exams_subject_id_idx ON exams(subject_id);
CREATE INDEX exams_date_idx ON exams(exam_date);

CREATE TRIGGER exams_updated_at
  BEFORE UPDATE ON exams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 2d. STUDY GOALS (Target belajar, termasuk UTBK)
CREATE TABLE study_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date DATE,
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  category study_goal_category DEFAULT 'study',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX study_goals_user_id_idx ON study_goals(user_id);
CREATE INDEX study_goals_category_idx ON study_goals(category);

CREATE TRIGGER study_goals_updated_at
  BEFORE UPDATE ON study_goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 2e. STUDY SESSIONS (Sesi belajar terfokus)
CREATE TABLE study_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 25,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX study_sessions_user_id_idx ON study_sessions(user_id);
CREATE INDEX study_sessions_subject_id_idx ON study_sessions(subject_id);
CREATE INDEX study_sessions_started_at_idx ON study_sessions(started_at);

-- ----------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------

-- Subjects
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own subjects"
  ON subjects FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own subjects"
  ON subjects FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own subjects"
  ON subjects FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own subjects"
  ON subjects FOR DELETE USING (auth.uid() = user_id);

-- Assignments
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own assignments"
  ON assignments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own assignments"
  ON assignments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own assignments"
  ON assignments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own assignments"
  ON assignments FOR DELETE USING (auth.uid() = user_id);

-- Exams
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own exams"
  ON exams FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own exams"
  ON exams FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own exams"
  ON exams FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own exams"
  ON exams FOR DELETE USING (auth.uid() = user_id);

-- Study Goals
ALTER TABLE study_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own study goals"
  ON study_goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own study goals"
  ON study_goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own study goals"
  ON study_goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own study goals"
  ON study_goals FOR DELETE USING (auth.uid() = user_id);

-- Study Sessions
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own study sessions"
  ON study_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own study sessions"
  ON study_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own study sessions"
  ON study_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own study sessions"
  ON study_sessions FOR DELETE USING (auth.uid() = user_id);
