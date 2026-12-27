import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { SESSION_COOKIE } from "../lib/constants";
import { createSessionToken } from "../lib/session";

const root = path.join(__dirname, "..");
const databaseUrl = process.env.DATABASE_URL;
const MIGRATIONS = [
  "001_init.sql",
  "002_contact_marketing_profile.sql",
  "004_yard_plans.sql",
  "005_yard_exclusions_and_canvas.sql",
  "006_canvas_rotation_and_shopping_list.sql",
  "007_foraging_farming_calendar.sql",
  "008_foraging_gps_pins.sql",
  "009_app_tutorial.sql",
];

const outerPoints = [
  { lat: 34.2, lng: -77.8 },
  { lat: 34.21, lng: -77.8 },
  { lat: 34.21, lng: -77.81 },
];

describe("yard delete SQL scope", () => {
  it("deletes only the signed-in user's yard_plans rows", () => {
    const source = readFileSync(path.join(root, "lib/yard.ts"), "utf8");
    assert.match(
      source,
      /DELETE FROM yard_plans\s+WHERE user_id = \$1/,
    );
    const deleteFn = source.slice(
      source.indexOf("export async function deleteYardPlanByUserId"),
      source.indexOf("export async function upsertYardPlan"),
    );
    assert.equal(deleteFn.includes("users"), false);
    assert.equal(deleteFn.includes("user_profiles"), false);
    assert.equal(deleteFn.includes("foraging_field_notes"), false);
    assert.equal(deleteFn.includes("planned_crops"), false);
    assert.equal(deleteFn.includes("apothecary_shopping"), false);
  });
});

async function waitForHealth(baseUrl: string, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const health = await fetch(`${baseUrl}/api/health`);
      const yard = await fetch(`${baseUrl}/api/planner/yard`);
      if (health.ok && yard.status === 401) {
        return;
      }
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for the test server.");
}

describe("yard DELETE API auth and isolation", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  const port = 3458;
  const baseUrl = `http://127.0.0.1:${port}`;
  let server: ChildProcess | undefined;
  let userId = "";
  let otherUserId = "";
  let cookie = "";
  let otherYardId = "";
  let noteId = "";
  let shoppingId = "";

  before(async () => {
    for (const file of MIGRATIONS) {
      const sql = readFileSync(path.join(root, "migrations", file), "utf8");
      await pool.query(sql);
    }

    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`yard-delete-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Yard Reset Tester', '27601', 'Raleigh', 'NC')`,
      [userId],
    );

    const other = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`yard-delete-other-${Date.now()}@example.com`, "test-hash"],
    );
    otherUserId = other.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Other Yard Owner', '27601', 'Raleigh', 'NC')`,
      [otherUserId],
    );

    await pool.query(
      `INSERT INTO yard_plans (user_id, label, address, points_json, exclusions_json, elements_json)
       VALUES ($1, 'Home plot', '12 Oak St', $2::jsonb, '[]'::jsonb, '[]'::jsonb)`,
      [userId, JSON.stringify(outerPoints)],
    );
    const otherYard = await pool.query<{ id: string }>(
      `INSERT INTO yard_plans (user_id, label, address, points_json, exclusions_json, elements_json)
       VALUES ($1, 'Neighbor plot', '14 Oak St', $2::jsonb, '[]'::jsonb, '[]'::jsonb)
       RETURNING id`,
      [otherUserId, JSON.stringify(outerPoints)],
    );
    otherYardId = otherYard.rows[0].id;

    const note = await pool.query<{ id: string }>(
      `INSERT INTO foraging_field_notes (user_id, plant_slug, spot)
       VALUES ($1, 'american-elderberry', 'Creek trail')
       RETURNING id`,
      [userId],
    );
    noteId = note.rows[0].id;
    await pool.query(
      `INSERT INTO planned_crops (user_id, crop_slug)
       VALUES ($1, 'calendula')`,
      [userId],
    );
    const shopping = await pool.query<{ id: string }>(
      `INSERT INTO apothecary_shopping_entries
         (user_id, recipe_slug, recipe_title, family_size, months, items_json)
       VALUES ($1, 'fire-cider', 'Fire Cider', 4, 3, '[]'::jsonb)
       RETURNING id`,
      [userId],
    );
    shoppingId = shopping.rows[0].id;

    process.env.SESSION_SECRET =
      process.env.SESSION_SECRET || "test-session-secret";
    cookie = `${SESSION_COOKIE}=${createSessionToken(userId, true)}`;

    server = spawn(
      path.join(root, "node_modules", ".bin", "next"),
      ["dev", "-H", "127.0.0.1", "-p", String(port)],
      {
        cwd: root,
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          PGSSLMODE: "disable",
          SESSION_SECRET: process.env.SESSION_SECRET,
          NEXT_DIST_DIR: ".next-yard-delete-test",
        },
        stdio: "ignore",
      },
    );
    await waitForHealth(baseUrl);
  });

  after(async () => {
    if (server?.pid) {
      server.kill("SIGTERM");
    }
    if (userId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [userId]);
    }
    if (otherUserId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [otherUserId]);
    }
    await pool.end();
  });

  it("returns 401 for unauthenticated yard deletes", async () => {
    const response = await fetch(`${baseUrl}/api/planner/yard`, {
      method: "DELETE",
    });
    assert.equal(response.status, 401);
    const remaining = await pool.query(
      `SELECT id FROM yard_plans WHERE user_id = $1`,
      [userId],
    );
    assert.equal(remaining.rowCount, 1);
  });

  it("removes only the signed-in user's saved yard", async () => {
    const beforeUsers = await pool.query(`SELECT count(*)::int AS n FROM users`);
    const beforeProfiles = await pool.query(
      `SELECT count(*)::int AS n FROM user_profiles`,
    );

    const loaded = await fetch(`${baseUrl}/api/planner/yard`, {
      headers: { cookie },
    });
    assert.equal(loaded.status, 200);
    const loadedPayload = (await loaded.json()) as {
      yard?: { points?: unknown[] } | null;
    };
    assert.equal(Array.isArray(loadedPayload.yard?.points), true);

    const deleted = await fetch(`${baseUrl}/api/planner/yard`, {
      method: "DELETE",
      headers: { cookie },
    });
    assert.equal(deleted.status, 200);
    const deletedPayload = (await deleted.json()) as { yard?: unknown };
    assert.equal(deletedPayload.yard, null);

    const afterGet = await fetch(`${baseUrl}/api/planner/yard`, {
      headers: { cookie },
    });
    assert.equal(afterGet.status, 200);
    const afterPayload = (await afterGet.json()) as { yard?: unknown };
    assert.equal(afterPayload.yard, null);

    const ownYard = await pool.query(
      `SELECT id FROM yard_plans WHERE user_id = $1`,
      [userId],
    );
    assert.equal(ownYard.rowCount, 0);

    const otherYard = await pool.query(`SELECT id FROM yard_plans WHERE id = $1`, [
      otherYardId,
    ]);
    assert.equal(otherYard.rowCount, 1);

    const profile = await pool.query(
      `SELECT full_name FROM user_profiles WHERE user_id = $1`,
      [userId],
    );
    assert.equal(profile.rows[0]?.full_name, "Yard Reset Tester");

    const note = await pool.query(
      `SELECT id FROM foraging_field_notes WHERE id = $1`,
      [noteId],
    );
    const crop = await pool.query(
      `SELECT crop_slug FROM planned_crops WHERE user_id = $1 AND crop_slug = 'calendula'`,
      [userId],
    );
    const shopping = await pool.query(
      `SELECT id FROM apothecary_shopping_entries WHERE id = $1`,
      [shoppingId],
    );
    assert.equal(note.rowCount, 1);
    assert.equal(crop.rowCount, 1);
    assert.equal(shopping.rowCount, 1);

    const afterUsers = await pool.query(`SELECT count(*)::int AS n FROM users`);
    const afterProfiles = await pool.query(
      `SELECT count(*)::int AS n FROM user_profiles`,
    );
    assert.equal(afterUsers.rows[0].n, beforeUsers.rows[0].n);
    assert.equal(afterProfiles.rows[0].n, beforeProfiles.rows[0].n);
  });
});
