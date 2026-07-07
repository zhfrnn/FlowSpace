-- ============================================
-- FLOWSPACE — Notifications Schema
-- ============================================

-- ----------------------------
-- 1. ENUM TYPES
-- ----------------------------
CREATE TYPE notification_type AS ENUM (
  'task',
  'project',
  'habit',
  'focus',
  'system',
  'ai'
);

-- ----------------------------
-- 2. NOTIFICATIONS TABLE
-- ----------------------------
CREATE TABLE notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type notification_type NOT NULL,
  is_read BOOLEAN DEFAULT false,
  action_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX notifications_user_id_idx ON notifications(user_id);
CREATE INDEX notifications_user_unread_idx ON notifications(user_id, is_read);
CREATE INDEX notifications_created_at_idx ON notifications(user_id, created_at DESC);

-- ----------------------------
-- 3. RLS
-- ----------------------------
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own notifications"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications"
  ON notifications FOR DELETE
  USING (auth.uid() = user_id);
