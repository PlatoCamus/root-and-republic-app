import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { addFieldNote, deleteFieldNote, listFieldNotes } from "../lib/field-notes";
import {
  addPlannedCrop,
  getClimateOverride,
  listPlannedCrops,
  removePlannedCrop,
  saveClimateOverride,
} from "../lib/planned-crops";

const databaseUrl = process.env.DATABASE_URL;

describe("foraging and farming postgres stores", { skip: !databaseUrl }, () => {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: false,
  });
  let userId = "";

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
      const sql = readFileSync(path.join(__dirname, "..", "migrations", file), "utf8");
      await pool.query(sql);
    }
    const user = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [`guide-test-${Date.now()}@example.com`, "test-hash"],
    );
    userId = user.rows[0].id;
    await pool.query(
      `INSERT INTO user_profiles (user_id, full_name, zip_code, city, state)
       VALUES ($1, 'Guide Tester', '27601', 'Raleigh', 'NC')`,
      [userId],
    );
  });

  after(async () => {
    if (userId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [userId]);
    }
    await pool.end();
  });

  it("saves and deletes per-user field notes without touching other tables", async () => {
    const beforeUsers = await pool.query(`SELECT count(*)::int AS n FROM users`);
    const note = await addFieldNote(userId, {
      plantSlug: "american-elderberry",
      spot: "Back creek trail past the old culvert",
      landmark: "old culvert",
      harvestDate: "2026-08-14",
    });
    const notes = await listFieldNotes(userId, "american-elderberry");
    assert.equal(notes.length, 1);
    assert.equal(notes[0]?.spot.includes("culvert"), true);
    const removed = await deleteFieldNote(userId, note.id);
    assert.equal(removed, true);
    assert.equal((await listFieldNotes(userId, "american-elderberry")).length, 0);
    const afterUsers = await pool.query(`SELECT count(*)::int AS n FROM users`);
    assert.equal(afterUsers.rows[0].n, beforeUsers.rows[0].n);
  });

  it("adds and removes planned crops and stores frost overrides", async () => {
    await addPlannedCrop(userId, "calendula");
    await addPlannedCrop(userId, "garlic");
    await addPlannedCrop(userId, "tomatoes");
    await addPlannedCrop(userId, "tomatoes");
    const planned = await listPlannedCrops(userId);
    assert.deepEqual(
      planned.map((crop) => crop.cropSlug),
      ["calendula", "garlic", "tomatoes"],
    );
    await saveClimateOverride(userId, {
      usdaZone: "7b",
      lastSpringFrost: "04-10",
      firstFallFrost: "10-28",
    });
    const override = await getClimateOverride(userId);
    assert.equal(override?.usdaZone, "7b");
    assert.equal(override?.lastSpringFrost, "04-10");
    const remaining = await removePlannedCrop(userId, "garlic");
    assert.deepEqual(
      remaining.map((crop) => crop.cropSlug),
      ["calendula", "tomatoes"],
    );
  });
});
