-- ============================================
-- FLOWSPACE — Error Logging Schema
-- ============================================

CREATE TABLE error_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  stack_trace TEXT,
  context JSONB,
  severity TEXT DEFAULT 'error' CHECK (severity IN ('debug', 'info', 'warning', 'error', 'fatal')),
  url TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX error_logs_user_id_idx ON error_logs(user_id);
CREATE INDEX error_logs_severity_idx ON error_logs(severity);
CREATE INDEX error_logs_created_at_idx ON error_logs(created_at);

ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can insert error logs"
  ON error_logs FOR INSERT TO service_role WITH CHECK (true);

CREATE POLICY "Service role can read error logs"
  ON error_logs FOR SELECT TO service_role USING (true);
