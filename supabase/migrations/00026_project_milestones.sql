-- Project milestones + focus session project linkage

CREATE TABLE project_milestones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('completed', 'active', 'upcoming')),
  due_date DATE,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX project_milestones_project_id_idx ON project_milestones(project_id);
CREATE INDEX project_milestones_user_id_idx ON project_milestones(user_id);

CREATE TRIGGER project_milestones_updated_at
  BEFORE UPDATE ON project_milestones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE project_milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own milestones"
  ON project_milestones FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own milestones"
  ON project_milestones FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own milestones"
  ON project_milestones FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own milestones"
  ON project_milestones FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE focus_sessions ADD COLUMN IF NOT EXISTS project_id UUID NULL
  REFERENCES projects(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS focus_sessions_project_id_idx ON focus_sessions(project_id);
