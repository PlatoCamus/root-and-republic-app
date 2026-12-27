import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { describe, it } from "node:test";
import path from "node:path";
import {
  APOTHECARY_RECIPES,
  lookupIngredientMeta,
} from "../lib/apothecary";
import { GROW_CARDS, getGrowCard } from "../lib/farming";
import { FORAGING_CARDS, getForagingCard } from "../lib/foraging";
import {
  applyClimateOverride,
  estimateClimate,
  stateFromZip,
} from "../lib/frost";
import { monthAgenda, scheduleCrop, scheduleCrops } from "../lib/planting-calendar";
import { validateFieldNoteInput } from "../lib/field-notes";
import { validateClimatePayload } from "../lib/planned-crops";
import { PROTECTED_APP_PATHS } from "../lib/auth-routes";

const root = path.join(__dirname, "..");

describe("apothecary source tags", () => {
  it("tags every non-container ingredient with a source", () => {
    for (const recipe of APOTHECARY_RECIPES) {
      for (const ingredient of recipe.ingredients) {
        if (ingredient.container) {
          continue;
        }
        assert.ok(
          ingredient.source,
          `${recipe.slug} / ${ingredient.name} is missing a source`,
        );
        if (ingredient.source === "forageable" || ingredient.source === "growable") {
          assert.ok(ingredient.guideSlug, `${ingredient.name} needs a guide slug`);
          assert.ok(ingredient.guideType, `${ingredient.name} needs a guide type`);
        }
      }
    }
  });

  it("covers the six wild-forageable apothecary items across five cards", () => {
    assert.equal(FORAGING_CARDS.length, 5);
    const items = FORAGING_CARDS.flatMap((card) => card.apothecaryItems);
    for (const needed of [
      "Dried plantain leaf",
      "Dried mullein leaf",
      "Dried nettle leaf",
      "Dried elderflower",
      "Dried elderberries",
      "Dried white willow bark, cut",
    ]) {
      assert.ok(items.includes(needed), `missing forageable item ${needed}`);
    }
    assert.equal(getForagingCard("american-elderberry")?.recipeSlugs.length, 2);
  });

  it("includes the twelve growable apothecary crops", () => {
    const slugs = GROW_CARDS.map((card) => card.slug);
    for (const slug of [
      "calendula",
      "peppermint",
      "lemon-balm",
      "thyme",
      "german-chamomile",
      "fennel",
      "horseradish",
      "garlic",
      "yellow-onion",
      "cayenne-pepper",
      "ginger",
      "turmeric",
    ]) {
      assert.equal(slugs.includes(slug), true, slug);
    }
    assert.equal(getGrowCard("garlic")?.frost.fallPlanted, true);
  });

  it("looks up shopping-list names back to forageable and growable sources", () => {
    assert.equal(lookupIngredientMeta("Fresh ginger").source, "growable");
    assert.equal(lookupIngredientMeta("Dried plantain leaf").guideSlug, "plantain-leaf");
    assert.equal(lookupIngredientMeta("Dried elderberries").source, "forageable");
    assert.equal(lookupIngredientMeta("Raw honey").source, "pantry");
  });
});

describe("frost dates and planting calendar", () => {
  it("estimates a milder coastal calendar from yard coordinates", () => {
    const wilmington = estimateClimate({ lat: 34.23, lng: -77.94 });
    const minneapolis = estimateClimate({ lat: 44.98, lng: -93.27 });
    assert.equal(wilmington.source, "yard");
    assert.ok(wilmington.lastSpringFrost < minneapolis.lastSpringFrost);
    assert.ok(wilmington.firstFallFrost > minneapolis.firstFallFrost);
  });

  it("falls back to profile ZIP or state, then a default", () => {
    assert.equal(stateFromZip("27601"), "NC");
    const nc = estimateClimate({ zip: "27601", state: "NC", city: "Raleigh" });
    assert.equal(nc.usdaZone, "7b");
    assert.equal(nc.source, "profile");
    const fallback = estimateClimate({});
    assert.equal(fallback.source, "default");
  });

  it("lets a saved override replace estimated frost dates", () => {
    const estimate = estimateClimate({ state: "NC" });
    const overridden = applyClimateOverride(estimate, {
      usdaZone: "8a",
      lastSpringFrost: "03-28",
      firstFallFrost: "11-10",
    });
    assert.equal(overridden.source, "override");
    assert.equal(overridden.usdaZone, "8a");
    assert.equal(overridden.lastSpringFrost, "03-28");
  });

  it("schedules calendula from last frost and garlic from first frost", () => {
    const climate = estimateClimate({ state: "NC" });
    const calendula = getGrowCard("calendula");
    const garlic = getGrowCard("garlic");
    assert.ok(calendula && garlic);
    const calendulaSchedule = scheduleCrop(calendula, climate, 2026);
    const garlicSchedule = scheduleCrop(garlic, climate, 2026);
    assert.ok(calendulaSchedule.plantStart < calendulaSchedule.harvestStart);
    assert.ok(calendulaSchedule.segments.some((segment) => segment.phase === "plant"));
    assert.ok(garlicSchedule.plantStart.startsWith("2026-09") || garlicSchedule.plantStart.startsWith("2026-10"));
    assert.ok(garlicSchedule.harvestStart.startsWith("2026-"));
    const agenda = monthAgenda(
      scheduleCrops(["calendula", "garlic"], climate, 2026),
      2026,
    );
    assert.ok(agenda.some((row) => row.plant.length > 0));
    assert.ok(agenda.some((row) => row.harvest.length > 0));
  });
});

describe("guide images, migration, and route protection", () => {
  it("bundles verified local image files for every card", () => {
    for (const card of FORAGING_CARDS) {
      for (const src of [card.plate.src, card.wildPhoto.src]) {
        const file = path.join(root, "public", src);
        assert.equal(existsSync(file), true, file);
        const bytes = readFileSync(file);
        assert.ok(bytes.length > 8000, `${src} is too small`);
        assert.equal(bytes[0], 0xff);
        assert.equal(bytes[1], 0xd8);
      }
    }
    for (const card of GROW_CARDS) {
      const file = path.join(root, "public", card.plate.src);
      assert.equal(existsSync(file), true, file);
      const bytes = readFileSync(file);
      assert.equal(bytes[0], 0xff);
      assert.equal(bytes[1], 0xd8);
    }
  });

  it("keeps migration 007 additive and non-destructive", () => {
    const sql = readFileSync(
      path.join(root, "migrations/007_foraging_farming_calendar.sql"),
      "utf8",
    );
    assert.match(sql, /CREATE TABLE IF NOT EXISTS foraging_field_notes/);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS planned_crops/);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS planting_climate/);
    assert.equal(/\bDROP TABLE\b/i.test(sql), false);
    assert.equal(/\bDELETE FROM\b/i.test(sql), false);
    assert.equal(/\bTRUNCATE\b/i.test(sql), false);
    assert.equal(/\bUPDATE\b/i.test(sql), false);
  });

  it("keeps migration 008 additive and non-destructive", () => {
    const sql = readFileSync(
      path.join(root, "migrations/008_foraging_gps_pins.sql"),
      "utf8",
    );
    assert.match(sql, /ALTER TABLE foraging_field_notes/);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS location_label TEXT/);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION/);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION/);
    assert.match(sql, /ADD COLUMN IF NOT EXISTS accuracy_meters DOUBLE PRECISION/);
    assert.equal(/\bDROP TABLE\b/i.test(sql), false);
    assert.equal(/\bDELETE FROM\b/i.test(sql), false);
    assert.equal(/\bTRUNCATE\b/i.test(sql), false);
    assert.equal(/\bUPDATE\b/i.test(sql), false);
  });

  it("protects survival and farming routes and validates API payloads", () => {
    assert.equal(PROTECTED_APP_PATHS.includes("/survival"), true);
    assert.equal(PROTECTED_APP_PATHS.includes("/farming"), true);
    const note = validateFieldNoteInput({
      plantSlug: "american-elderberry",
      spot: "Back creek trail past the old culvert",
    });
    assert.equal(note.ok, true);
    const badNote = validateFieldNoteInput({ plantSlug: "nope", spot: "x" });
    assert.equal(badNote.ok, false);
    const climate = validateClimatePayload({
      usdaZone: "7b",
      lastSpringFrost: "04-10",
      firstFallFrost: "10-28",
    });
    assert.equal(climate.ok, true);
  });
});
