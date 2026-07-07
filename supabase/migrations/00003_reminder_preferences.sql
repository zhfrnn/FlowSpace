-- ============================================
-- FLOWSPACE — Reminder Logs & Notification Preferences
-- ============================================

-- ----------------------------
-- 1. REMINDER LOGS
-- Mencegah duplikasi reminder dalam sehari
-- ----------------------------
CREATE TABLE reminder_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL CHECK (reminder_type IN (
    'deadline_overdue',
    'deadline_today',
    'deadline_tomorrow',
    'deadline_this_week',
    'habit_daily',
    'habit_weekly'
  )),
  reference_id UUID,
  reminder_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX reminder_logs_user_idx ON reminder_logs(user_id);
CREATE INDEX reminder_logs_date_idx ON reminder_logs(reminder_date);
CREATE UNIQUE INDEX reminder_logs_dedup_idx ON reminder_logs(user_id, reminder_type, reference_id, reminder_date);

ALTER TABLE reminder_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own reminder logs"
  ON reminder_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reminder logs"
  ON reminder_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reminder logs"
  ON reminder_logs FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------
-- 2. NOTIFICATION PREFERENCES
-- ----------------------------
CREATE TABLE notification_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  deadline_today BOOLEAN DEFAULT true,
  deadline_tomorrow BOOLEAN DEFAULT true,
  deadline_overdue BOOLEAN DEFAULT true,
  deadline_this_week BOOLEAN DEFAULT true,
  habit_reminders BOOLEAN DEFAULT true,
  habit_reminder_time TIME DEFAULT '09:00',
  desktop_notifications BOOLEAN DEFAULT false,
  email_notifications BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notification preferences"
  ON notification_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own notification preferences"
  ON notification_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own notification preferences"
  ON notification_preferences FOR UPDATE
  USING (auth.uid() = user_id);

-- Auto-create preferences when a user profile is created
CREATE OR REPLACE FUNCTION public.handle_new_user_preferences()
RETURNS TRIGGER
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_user_created_preferences
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_preferences();
