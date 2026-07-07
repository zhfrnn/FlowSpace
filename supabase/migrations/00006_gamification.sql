-- ============================================
-- FLOWSPACE — Gamification Schema
-- ============================================

ALTER TABLE profiles ADD COLUMN total_xp BIGINT DEFAULT 0 CHECK (total_xp >= 0);
ALTER TABLE profiles ADD COLUMN current_level INT DEFAULT 1 CHECK (current_level > 0);

CREATE TABLE user_achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(user_id, achievement_id)
);

CREATE INDEX user_achievements_user_id_idx ON user_achievements(user_id);

ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own achievements"
  ON user_achievements FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert achievements"
  ON user_achievements FOR INSERT TO service_role WITH CHECK (true);

CREATE OR REPLACE FUNCTION calculate_level(xp BIGINT)
RETURNS INT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  thresholds INT[] := ARRAY[0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500];
  i INT;
BEGIN
  FOR i IN REVERSE array_length(thresholds, 1)..1 LOOP
    IF xp >= thresholds[i] THEN
      RETURN i;
    END IF;
  END LOOP;
  RETURN 1;
END;
$$;

CREATE OR REPLACE FUNCTION handle_xp_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  NEW.current_level = calculate_level(NEW.total_xp);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_profile_xp_change
  BEFORE UPDATE OF total_xp ON profiles
  FOR EACH ROW
  WHEN (OLD.total_xp IS DISTINCT FROM NEW.total_xp)
  EXECUTE FUNCTION handle_xp_change();
