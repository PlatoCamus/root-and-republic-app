import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { SESSION_COOKIE } from "../lib/constants";
import { createSessionToken } from "../lib/session";
import {
  TUTORIAL_SLIDES,
  clampTutorialIndex,
  isLastTutorialSlide,
  nextTutorialIndex,
  previousTutorialIndex,
  shouldAutoLaunchTutorial,
  tutorialPrimaryActionLabel,
  tutorialSlideCount,
  tutorialSwipeDelta,
} from "../lib/tutorial";
import {
  getTutorialStatus,
  markTutorialSeen,
} from "../lib/tutorial-store";

const root = path.join(__dirname, "..");
const databaseUrl = process.env.DATABASE_URL;
const MIGRATIONS_BEFORE_TUTORIAL = [
  "001_init.sql",
  "002_contact_marketing_profile.sql",
  "004_yard_plans.sql",
  "005_yard_exclusions_and_canvas.sql",
  "006_canvas_rotation_and_shopping_list.sql",
  "007_foraging_farming_calendar.sql",
  "008_foraging_gps_pins.sql",
];

describe("app tutorial slides", () => {
  it("keeps five concise Quick Tour cards in a stable order", () => {
    assert.equal(tutorialSlideCount(), 5);
    assert.deepEqual(
      TUTORIAL_SLIDES.map((slide) => slide.id),
      ["welcome", "apothecary", "foraging", "farming", "yard"],
    );
    assert.deepEqual(
      TUTORIAL_SLIDES.map((slide) => slide.title),
      [
        "Welcome to Root & Republic",
        "Apothecary & Shopping List",
        "Survival Foraging & GPS Pins",
        "Farming Grow Cards & Planting Calendar",
        "Yard Blueprint Canvas",
      ],
    );
    for (const slide of TUTORIAL_SLIDES) {
      assert.ok(slide.body.length > 40, `${slide.id} needs practical copy`);
      assert.ok(slide.body.length < 280, `${slide.id} copy should stay concise`);
    }
  });

  it("covers the Home, Apothecary, Foraging, Farming, and Yard talking points", () => {
    const copy = TUTORIAL_SLIDES.map((slide) => `${slide.title} ${slide.body}`).join(
      " ",
    );
    assert.match(copy, /Field Guides/);
    assert.match(copy, /Planner/);
    assert.match(copy, /Forageable/);
    assert.match(copy, /Growable/);
    assert.match(copy, /Pantry/);
    assert.match(copy, /Shopping List/);
    assert.match(copy, /Pin My GPS/);
    assert.match(copy, /Apple Maps/);
    assert.match(copy, /Google Maps/);
    assert.match(copy, /Gantt/);
    assert.match(copy, /By Month/);
    assert.match(copy, /frost/);
    assert.match(copy, /satellite/);
    assert.match(copy, /rotate/);
  });

  it("clamps Back and Next so the tour stays on the five cards", () => {
    assert.equal(previousTutorialIndex(0), 0);
    assert.equal(nextTutorialIndex(0), 1);
    assert.equal(nextTutorialIndex(4), 4);
    assert.equal(clampTutorialIndex(-3), 0);
    assert.equal(clampTutorialIndex(99), 4);
    assert.equal(isLastTutorialSlide(3), false);
    assert.equal(isLastTutorialSlide(4), true);
  });

  it("labels the last card Get Started on first run and Done when replaying", () => {
    assert.equal(tutorialPrimaryActionLabel(false, false), "Next");
    assert.equal(tutorialPrimaryActionLabel(true, false), "Next");
    assert.equal(tutorialPrimaryActionLabel(false, true), "Get Started");
    assert.equal(tutorialPrimaryActionLabel(true, true), "Done");
  });

  it("auto-launches only when tutorial_seen_at is empty", () => {
    assert.equal(shouldAutoLaunchTutorial(null), true);
    assert.equal(shouldAutoLaunchTutorial(undefined), true);
    assert.equal(shouldAutoLaunchTutorial(new Date("2026-12-27T00:00:00Z")), false);
    assert.equal(shouldAutoLaunchTutorial("2026-12-27T00:00:00.000Z"), false);
  });

  it("treats a left swipe as Next and a right swipe as Back", () => {
    assert.equal(tutorialSwipeDelta(200, 140), "next");
    assert.equal(tutorialSwipeDelta(140, 200), "previous");
    assert.equal(tutorialSwipeDelta(160, 150), null);
  });
});

describe("app tutorial migration integrity", () => {
  it("adds a nullable tutorial_seen_at column without destructive SQL", () => {
    const sql = readFileSync(
      path.join(root, "migrations", "009_app_tutorial.sql"),
      "utf8",
    );
    assert.match(sql, /ALTER TABLE user_profiles/i);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS tutorial_seen_at TIMESTAMPTZ/i);
    assert.equal(/\bDELETE FROM\b/i.test(sql), false);
    assert.equal(/\bDROP TABLE\b/i.test(sql), false);
    assert.equal(/\bTRUNCATE\b/i.test(sql), false);
    assert.equal(/\bUPDATE\b/i.test(sql), false);
    assert.equal(/\bDROP COLUMN\b/i.test(sql), false);
  });
});

describe("app tutorial postgres persistence", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  let userId = "";
  let yardId = "";
  let noteId = "";
  let shoppingId = "";

  before(async () => {
    for (const file of MIGRATIONS_BEFORE_TUTORIAL) {
      const sql = readFileSync(path.join(root, "migrations", file), "utf8");
      await pool.query(sql);
    }

    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`tutorial-store-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Tutorial Tester', '27601', 'Raleigh', 'NC')`,
      [userId],
    );
    const yard = await pool.query<{ id: string }>(
      `INSERT INTO yard_plans (user_id, label, address, points_json)
       VALUES ($1, 'Home plot', '12 Oak St', '[]'::jsonb)
       RETURNING id`,
      [userId],
    );
    yardId = yard.rows[0].id;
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

    const migration = readFileSync(
      path.join(root, "migrations", "009_app_tutorial.sql"),
      "utf8",
    );
    await pool.query(migration);
    await pool.query(migration);
  });

  after(async () => {
    if (userId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [userId]);
    }
    await pool.end();
  });

  it("leaves existing accounts, yards, notes, crops, and shopping lists in place", async () => {
    const profile = await pool.query<{
      full_name: string;
      tutorial_seen_at: Date | null;
    }>(
      `SELECT full_name, tutorial_seen_at
       FROM user_profiles
       WHERE user_id = $1`,
      [userId],
    );
    assert.equal(profile.rows[0]?.full_name, "Tutorial Tester");
    assert.equal(profile.rows[0]?.tutorial_seen_at, null);

    const yard = await pool.query(`SELECT id FROM yard_plans WHERE id = $1`, [
      yardId,
    ]);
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
    assert.equal(yard.rowCount, 1);
    assert.equal(note.rowCount, 1);
    assert.equal(crop.rowCount, 1);
    assert.equal(shopping.rowCount, 1);
  });

  it("starts unseen and persists tutorial_seen_at for the signed-in user", async () => {
    const before = await getTutorialStatus(userId);
    assert.equal(before.seen, false);
    assert.equal(before.tutorialSeenAt, null);
    assert.equal(shouldAutoLaunchTutorial(before.tutorialSeenAt), true);

    const marked = await markTutorialSeen(userId);
    assert.equal(marked?.seen, true);
    assert.ok(marked?.tutorialSeenAt instanceof Date);

    const after = await getTutorialStatus(userId);
    assert.equal(after.seen, true);
    assert.equal(shouldAutoLaunchTutorial(after.tutorialSeenAt), false);
  });
});

async function waitForHealth(baseUrl: string, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const health = await fetch(`${baseUrl}/api/health`);
      const tutorial = await fetch(`${baseUrl}/api/tutorial`);
      if (health.ok && tutorial.status === 401) {
        return;
      }
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for the test server.");
}

describe("app tutorial API auth and persistence", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  const port = 3457;
  const baseUrl = `http://127.0.0.1:${port}`;
  let server: ChildProcess | undefined;
  let userId = "";
  let cookie = "";

  before(async () => {
    for (const file of [...MIGRATIONS_BEFORE_TUTORIAL, "009_app_tutorial.sql"]) {
      const sql = readFileSync(path.join(root, "migrations", file), "utf8");
      await pool.query(sql);
    }

    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`tutorial-api-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Tutorial API', '27601', 'Raleigh', 'NC')`,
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
          NEXT_DIST_DIR: ".next-tutorial-test",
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

  it("returns 401 for unauthenticated tutorial reads and writes", async () => {
    const status = await fetch(`${baseUrl}/api/tutorial`);
    assert.equal(status.status, 401);
    const seen = await fetch(`${baseUrl}/api/tutorial/seen`, { method: "POST" });
    assert.equal(seen.status, 401);
  });

  it("exposes unseen status and persists tutorial_seen_at when signed in", async () => {
    const initial = await fetch(`${baseUrl}/api/tutorial`, {
      headers: { cookie },
    });
    assert.equal(initial.status, 200);
    const initialPayload = (await initial.json()) as {
      seen?: boolean;
      tutorialSeenAt?: string | null;
    };
    assert.equal(initialPayload.seen, false);
    assert.equal(initialPayload.tutorialSeenAt, null);

    const marked = await fetch(`${baseUrl}/api/tutorial/seen`, {
      method: "POST",
      headers: { cookie },
    });
    assert.equal(marked.status, 200);
    const markedPayload = (await marked.json()) as {
      seen?: boolean;
      tutorialSeenAt?: string | null;
    };
    assert.equal(markedPayload.seen, true);
    assert.equal(typeof markedPayload.tutorialSeenAt, "string");

    const after = await fetch(`${baseUrl}/api/tutorial`, {
      headers: { cookie },
    });
    assert.equal(after.status, 200);
    const afterPayload = (await after.json()) as {
      seen?: boolean;
      tutorialSeenAt?: string | null;
    };
    assert.equal(afterPayload.seen, true);
    assert.equal(afterPayload.tutorialSeenAt, markedPayload.tutorialSeenAt);

    const stored = await pool.query<{ tutorial_seen_at: Date | null }>(
      `SELECT tutorial_seen_at FROM user_profiles WHERE user_id = $1`,
      [userId],
    );
    assert.ok(stored.rows[0]?.tutorial_seen_at);
  });
});
