-- Composite index for the most common habit_logs query pattern:
-- WHERE user_id = ? AND completed_date >= ?
CREATE INDEX IF NOT EXISTS habit_logs_user_date_idx ON habit_logs(user_id, completed_date DESC);
