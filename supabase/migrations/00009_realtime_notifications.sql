-- Enable Realtime for notifications table so client-side
-- postgres_changes subscriptions pick up INSERT/UPDATE/DELETE events
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
