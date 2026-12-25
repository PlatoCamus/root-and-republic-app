-- One-time cleanup of V0 test accounts.
-- Tracked in schema_migrations so Railway applies this once and never again.
-- DELETE is idempotent if the tables are already empty.

DELETE FROM user_profiles;
DELETE FROM users;
