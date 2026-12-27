import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import {
  addFieldNote,
  isValidLatitude,
  isValidLongitude,
  listFieldNotes,
  listPinnedSpots,
  validateFieldNoteInput,
} from "../lib/field-notes";
import {
  appleMapsUrl,
  googleMapsUrl,
  gpsCopyText,
  mapLabel,
} from "../lib/maps";
import { SESSION_COOKIE } from "../lib/constants";
import { createSessionToken } from "../lib/session";

const root = path.join(__dirname, "..");
const databaseUrl = process.env.DATABASE_URL;

describe("foraging GPS coordinate validation", () => {
  it("accepts a plain text note without GPS", () => {
    const note = validateFieldNoteInput({
      plantSlug: "american-elderberry",
      spot: "Back creek trail past the old culvert",
    });
    assert.equal(note.ok, true);
    if (note.ok) {
      assert.equal(note.data.latitude, null);
      assert.equal(note.data.longitude, null);
      assert.equal(note.data.locationLabel, null);
    }
  });

  it("accepts a GPS pin with a spot label", () => {
    const note = validateFieldNoteInput({
      plantSlug: "plantain-leaf",
      locationLabel: "Back creek culvert",
      latitude: 35.7796,
      longitude: -78.6382,
      accuracyMeters: 8.4,
    });
    assert.equal(note.ok, true);
    if (note.ok) {
      assert.equal(note.data.spot, "Back creek culvert");
      assert.equal(note.data.locationLabel, "Back creek culvert");
      assert.equal(note.data.latitude, 35.7796);
      assert.equal(note.data.longitude, -78.6382);
      assert.equal(note.data.accuracyMeters, 8.4);
    }
  });

  it("requires both latitude and longitude", () => {
    const missingLng = validateFieldNoteInput({
      plantSlug: "mullein-leaf",
      spot: "Fence line",
      latitude: 35.7,
    });
    assert.equal(missingLng.ok, false);
    const missingLat = validateFieldNoteInput({
      plantSlug: "mullein-leaf",
      spot: "Fence line",
      longitude: -78.6,
    });
    assert.equal(missingLat.ok, false);
  });

  it("rejects coordinates outside valid ranges", () => {
    assert.equal(isValidLatitude(90), true);
    assert.equal(isValidLatitude(-90), true);
    assert.equal(isValidLatitude(90.1), false);
    assert.equal(isValidLongitude(180), true);
    assert.equal(isValidLongitude(-180), true);
    assert.equal(isValidLongitude(-180.01), false);

    const badLat = validateFieldNoteInput({
      plantSlug: "stinging-nettle",
      spot: "Ditch",
      latitude: 91,
      longitude: -78,
    });
    assert.equal(badLat.ok, false);
    const badLng = validateFieldNoteInput({
      plantSlug: "stinging-nettle",
      spot: "Ditch",
      latitude: 35,
      longitude: -181,
    });
    assert.equal(badLng.ok, false);
  });
});

describe("Apple Maps and Google Maps URL helpers", () => {
  it("builds an Apple Maps handoff with an encoded label", () => {
    assert.equal(
      appleMapsUrl(35.7796, -78.6382, "Back creek culvert"),
      "https://maps.apple.com/?ll=35.7796,-78.6382&q=Back%20creek%20culvert",
    );
  });

  it("falls back to the plant name when no spot label is saved", () => {
    assert.equal(mapLabel(null, "Plantain Leaf"), "Plantain Leaf");
    assert.equal(
      appleMapsUrl(35.1, -78.2, mapLabel("  ", "Plantain Leaf")),
      "https://maps.apple.com/?ll=35.1,-78.2&q=Plantain%20Leaf",
    );
  });

  it("builds a Google Maps search URL from coordinates", () => {
    assert.equal(
      googleMapsUrl(35.7796, -78.6382),
      "https://www.google.com/maps/search/?api=1&query=35.7796,-78.6382",
    );
    assert.equal(gpsCopyText(35.7796, -78.6382), "35.7796, -78.6382");
  });
});

describe("foraging GPS postgres persistence", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  let userId = "";
  let otherUserId = "";

  before(async () => {
    for (const file of [
      "001_init.sql",
      "002_contact_marketing_profile.sql",
      "007_foraging_farming_calendar.sql",
      "008_foraging_gps_pins.sql",
    ]) {
      const sql = readFileSync(path.join(root, "migrations", file), "utf8");
      await pool.query(sql);
    }
    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`gps-test-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    const other = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`gps-other-${Date.now()}@example.com`, "test-hash"],
    );
    otherUserId = other.rows[0].id;
  });

  after(async () => {
    if (userId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [userId]);
    }
    if (otherUserId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [otherUserId]);
    }
    await pool.end();
  });

  it("stores GPS pins privately and lists only the signed-in user's spots", async () => {
    const beforeUsers = await pool.query(`SELECT count(*)::int AS n FROM users`);
    await addFieldNote(userId, {
      plantSlug: "american-elderberry",
      spot: "Text-only note without GPS",
    });
    const pinned = await addFieldNote(userId, {
      plantSlug: "american-elderberry",
      spot: "Elderberry stand by the culvert",
      locationLabel: "Back creek culvert",
      latitude: 35.7796,
      longitude: -78.6382,
      accuracyMeters: 6,
    });
    await addFieldNote(otherUserId, {
      plantSlug: "plantain-leaf",
      spot: "Other user's plantain patch",
      locationLabel: "Neighbor fence",
      latitude: 35.8,
      longitude: -78.7,
    });

    const notes = await listFieldNotes(userId, "american-elderberry");
    assert.equal(notes.length, 2);
    const savedPin = notes.find((note) => note.id === pinned.id);
    assert.equal(savedPin?.latitude, 35.7796);
    assert.equal(savedPin?.longitude, -78.6382);
    assert.equal(savedPin?.locationLabel, "Back creek culvert");

    const spots = await listPinnedSpots(userId);
    assert.equal(spots.length, 1);
    assert.equal(spots[0]?.id, pinned.id);
    assert.equal(spots[0]?.plantName, "American Elderberry");
    assert.equal(
      (await listPinnedSpots(otherUserId)).every(
        (spot) => spot.locationLabel === "Neighbor fence",
      ),
      true,
    );
    assert.equal(
      (await listPinnedSpots(userId)).some(
        (spot) => spot.locationLabel === "Neighbor fence",
      ),
      false,
    );

    const afterUsers = await pool.query(`SELECT count(*)::int AS n FROM users`);
    assert.equal(afterUsers.rows[0].n, beforeUsers.rows[0].n);
  });
});

async function waitForHealth(baseUrl: string, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for the test server.");
}

describe("foraging GPS API auth and persistence", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  const port = 3456;
  const baseUrl = `http://127.0.0.1:${port}`;
  let server: ChildProcess | undefined;
  let userId = "";
  let cookie = "";

  before(async () => {
    for (const file of [
      "001_init.sql",
      "002_contact_marketing_profile.sql",
      "004_yard_plans.sql",
      "005_yard_exclusions_and_canvas.sql",
      "006_canvas_rotation_and_shopping_list.sql",
      "007_foraging_farming_calendar.sql",
      "008_foraging_gps_pins.sql",
    ]) {
      const sql = readFileSync(path.join(root, "migrations", file), "utf8");
      await pool.query(sql);
    }

    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`gps-api-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'GPS Tester', '27601', 'Raleigh', 'NC')`,
      [userId],
    );
    process.env.SESSION_SECRET =
      process.env.SESSION_SECRET || "test-session-secret";
    cookie = `${SESSION_COOKIE}=${createSessionToken(userId, true)}`;

    server = spawn(
      "npx",
      ["next", "dev", "-H", "127.0.0.1", "-p", String(port)],
      {
        cwd: root,
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          PGSSLMODE: "disable",
          SESSION_SECRET: process.env.SESSION_SECRET,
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

  it("returns 401 for unauthenticated field note and saved spot reads", async () => {
    const notes = await fetch(
      `${baseUrl}/api/survival/field-notes?plantSlug=american-elderberry`,
    );
    assert.equal(notes.status, 401);
    const spots = await fetch(`${baseUrl}/api/survival/field-notes?pinned=1`);
    assert.equal(spots.status, 401);
    const created = await fetch(`${baseUrl}/api/survival/field-notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        plantSlug: "american-elderberry",
        spot: "Should not save",
      }),
    });
    assert.equal(created.status, 401);
  });

  it("persists a GPS pin for the signed-in user and lists it privately", async () => {
    const created = await fetch(`${baseUrl}/api/survival/field-notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie,
      },
      body: JSON.stringify({
        plantSlug: "white-willow-bark",
        spot: "Willow stand on the creek bank",
        locationLabel: "South creek bend",
        latitude: 35.7712,
        longitude: -78.6411,
        accuracyMeters: 5,
      }),
    });
    assert.equal(created.status, 200);
    const createdPayload = (await created.json()) as {
      note?: { latitude?: number; locationLabel?: string };
    };
    assert.equal(createdPayload.note?.latitude, 35.7712);
    assert.equal(createdPayload.note?.locationLabel, "South creek bend");

    const listed = await fetch(
      `${baseUrl}/api/survival/field-notes?plantSlug=white-willow-bark`,
      { headers: { cookie } },
    );
    assert.equal(listed.status, 200);
    const listedPayload = (await listed.json()) as {
      notes?: Array<{ longitude?: number }>;
    };
    assert.equal(listedPayload.notes?.[0]?.longitude, -78.6411);

    const spots = await fetch(`${baseUrl}/api/survival/field-notes?pinned=1`, {
      headers: { cookie },
    });
    assert.equal(spots.status, 200);
    const spotsPayload = (await spots.json()) as {
      spots?: Array<{ plantSlug?: string; locationLabel?: string }>;
    };
    assert.equal(
      spotsPayload.spots?.some(
        (spot) =>
          spot.plantSlug === "white-willow-bark" &&
          spot.locationLabel === "South creek bend",
      ),
      true,
    );

    const invalid = await fetch(`${baseUrl}/api/survival/field-notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie,
      },
      body: JSON.stringify({
        plantSlug: "white-willow-bark",
        spot: "Bad pin",
        latitude: 120,
        longitude: -78,
      }),
    });
    assert.equal(invalid.status, 400);
  });
});
