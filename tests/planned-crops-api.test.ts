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

async function waitForHealth(baseUrl: string, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const health = await fetch(`${baseUrl}/api/health`);
      const planned = await fetch(`${baseUrl}/api/farming/planned-crops`);
      if (health.ok && planned.status === 401) {
        return;
      }
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for the planned-crops test server.");
}

describe("planned crops API for planted beds", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  const port = 3459;
  const baseUrl = `http://127.0.0.1:${port}`;
  let server: ChildProcess | undefined;
  let userId = "";
  let cookie = "";

  before(async () => {
    for (const file of MIGRATIONS) {
      const sql = readFileSync(path.join(root, "migrations", file), "utf8");
      await pool.query(sql);
    }
    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`planned-bed-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Calendar Tester', '27601', 'Raleigh', 'NC')`,
      [userId],
    );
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
          NEXT_DIST_DIR: ".next-planned-crops-test",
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
    await pool.end();
  });

  it("returns 401 when a planted bed is added without a session", async () => {
    const response = await fetch(`${baseUrl}/api/farming/planned-crops`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cropSlugs: ["tomatoes", "sweet-corn"] }),
    });
    assert.equal(response.status, 401);
  });

  it("persists a planted bed's crops without duplicates when signed in", async () => {
    const first = await fetch(`${baseUrl}/api/farming/planned-crops`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({ cropSlugs: ["tomatoes", "sweet-corn"] }),
    });
    assert.equal(first.status, 200);
    const firstPayload = (await first.json()) as {
      crops?: Array<{ cropSlug: string }>;
    };
    assert.deepEqual(
      firstPayload.crops?.map((crop) => crop.cropSlug),
      ["tomatoes", "sweet-corn"],
    );

    const second = await fetch(`${baseUrl}/api/farming/planned-crops`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({ cropSlugs: ["tomatoes", "sweet-corn", "lettuce"] }),
    });
    assert.equal(second.status, 200);
    const secondPayload = (await second.json()) as {
      crops?: Array<{ cropSlug: string }>;
    };
    assert.deepEqual(
      secondPayload.crops?.map((crop) => crop.cropSlug),
      ["tomatoes", "sweet-corn", "lettuce"],
    );

    const stored = await pool.query<{ crop_slug: string }>(
      `SELECT crop_slug FROM planned_crops WHERE user_id = $1 ORDER BY crop_slug`,
      [userId],
    );
    assert.deepEqual(
      stored.rows.map((row) => row.crop_slug),
      ["lettuce", "sweet-corn", "tomatoes"],
    );
  });
});
