-- ============================================
-- FLOWSPACE — 00012: notification_preferences (missing table from 00003)
-- ============================================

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

-- GoTrue runs with search_path=auth; SECURITY DEFINER + search_path required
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

-- Backfill rows for users created before the trigger existed
INSERT INTO notification_preferences (user_id)
SELECT id FROM auth.users
ON CONFLICT (user_id) DO NOTHING;
