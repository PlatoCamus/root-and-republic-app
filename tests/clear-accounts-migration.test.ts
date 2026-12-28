import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const root = path.join(__dirname, "..");
const databaseUrl = process.env.DATABASE_URL;
const RESET_MIGRATION = "010_clear_all_accounts.sql";
const USER_OWNED_TABLES = [
  "foraging_field_notes",
  "planned_crops",
  "planting_climate",
  "apothecary_shopping_checks",
  "apothecary_shopping_entries",
  "yard_plans",
  "user_profiles",
  "users",
] as const;

function readMigration(file: string) {
  return readFileSync(path.join(root, "migrations", file), "utf8");
}

describe("clear all accounts migration", () => {
  it("is the next sequential one-time reset after 009", () => {
    const files = readdirSync(path.join(root, "migrations"))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    assert.equal(files[files.length - 1], RESET_MIGRATION);
    assert.equal(files.includes("003_clear_v0_test_users.sql"), true);
    assert.equal(files.includes("009_app_tutorial.sql"), true);
  });

  it("deletes account rows without dropping schemas, indexes, or migration tracking", () => {
    const sql = readMigration(RESET_MIGRATION);
    for (const table of USER_OWNED_TABLES) {
      assert.match(sql, new RegExp(`DELETE FROM ${table};`));
    }
    assert.equal(/\bDROP TABLE\b/i.test(sql), false);
    assert.equal(/\bDROP INDEX\b/i.test(sql), false);
    assert.equal(/\bDROP COLUMN\b/i.test(sql), false);
    assert.equal(/\bTRUNCATE\b/i.test(sql), false);
    assert.equal(/\bDELETE FROM schema_migrations\b/i.test(sql), false);
    assert.equal(/\bDROP TABLE(?: IF EXISTS)? schema_migrations\b/i.test(sql), false);
    assert.equal(/\bTRUNCATE(?: TABLE)? schema_migrations\b/i.test(sql), false);
    assert.equal(/\bALTER TABLE\b/i.test(sql), false);
    assert.equal(/\bCREATE TABLE\b/i.test(sql), false);
  });
});

describe("clear all accounts postgres reset", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });

  before(async () => {
    const files = readdirSync(path.join(root, "migrations"))
      .filter((file) => file.endsWith(".sql") && file < RESET_MIGRATION)
      .sort();
    for (const file of files) {
      await pool.query(readMigration(file));
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await pool.query(
      `INSERT INTO schema_migrations (id) VALUES ($1)
       ON CONFLICT (id) DO NOTHING`,
      ["009_app_tutorial.sql"],
    );
  });

  after(async () => {
    await pool.end();
  });

  it("wipes existing accounts and related rows, then allows a new sign-up", async () => {
    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`clear-accounts-${Date.now()}@example.com`, "test-hash"],
    );
    const userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Reset Tester', '27601', 'Raleigh', 'NC')`,
      [userId],
    );
    await pool.query(
      `INSERT INTO yard_plans (user_id, label, address, points_json)
       VALUES ($1, 'Home plot', '12 Oak St', '[]'::jsonb)`,
      [userId],
    );
    await pool.query(
      `INSERT INTO foraging_field_notes (user_id, plant_slug, spot)
       VALUES ($1, 'american-elderberry', 'Creek trail')`,
      [userId],
    );
    await pool.query(
      `INSERT INTO planned_crops (user_id, crop_slug)
       VALUES ($1, 'calendula')`,
      [userId],
    );
    await pool.query(
      `INSERT INTO planting_climate (user_id, usda_zone)
       VALUES ($1, '7b')`,
      [userId],
    );
    await pool.query(
      `INSERT INTO apothecary_shopping_entries
         (user_id, recipe_slug, recipe_title, family_size, months, items_json)
       VALUES ($1, 'fire-cider', 'Fire Cider', 4, 3, '[]'::jsonb)`,
      [userId],
    );
    await pool.query(
      `INSERT INTO apothecary_shopping_checks (user_id, checked_keys)
       VALUES ($1, '[]'::jsonb)`,
      [userId],
    );

    const resetSql = readMigration(RESET_MIGRATION);
    await pool.query(resetSql);
    await pool.query(resetSql);

    for (const table of USER_OWNED_TABLES) {
      const remaining = await pool.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM ${table}`,
      );
      assert.equal(remaining.rows[0].n, 0, table);
    }

    const tracked = await pool.query<{ id: string }>(
      `SELECT id FROM schema_migrations WHERE id = $1`,
      ["009_app_tutorial.sql"],
    );
    assert.equal(tracked.rowCount, 1);

    const indexes = await pool.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes
       WHERE tablename IN ('users', 'yard_plans', 'foraging_field_notes')`,
    );
    const indexNames = indexes.rows.map((row) => row.indexname);
    assert.equal(indexNames.includes("users_email_idx"), true);
    assert.equal(indexNames.includes("yard_plans_user_id_idx"), true);
    assert.equal(indexNames.includes("foraging_field_notes_user_plant_idx"), true);

    const nextUser = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`clear-accounts-next-${Date.now()}@example.com`, "test-hash"],
    );
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'New Signup', '27601', 'Raleigh', 'NC')`,
      [nextUser.rows[0].id],
    );
    const persisted = await pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM users WHERE id = $1`,
      [nextUser.rows[0].id],
    );
    assert.equal(persisted.rows[0].n, 1);

    await pool.query(`DELETE FROM users WHERE id = $1`, [nextUser.rows[0].id]);
  });
});
