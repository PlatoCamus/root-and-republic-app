-- One-time cleanup of all accounts and user-owned data.
-- Tracked in schema_migrations so Railway applies this once and never again.
-- DELETE is idempotent if the tables are already empty.
-- Leaves table schemas, indexes, and schema_migrations intact so later
-- sign-ups persist normally.
-- Sessions are signed cookies, not a database table.
-- Current user-owned tables reference users(id) ON DELETE CASCADE; child
-- rows are deleted first so leftover data cannot remain.

DELETE FROM foraging_field_notes;
DELETE FROM planned_crops;
DELETE FROM planting_climate;
DELETE FROM apothecary_shopping_checks;
DELETE FROM apothecary_shopping_entries;
DELETE FROM yard_plans;
DELETE FROM user_profiles;
DELETE FROM users;
