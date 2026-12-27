import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import path from "node:path";
import {
  GROW_CARDS,
  getGrowCard,
  growCardMatchesFilter,
} from "../lib/farming";
import { estimateClimate } from "../lib/frost";
import { plannedCropSlugsFromBody } from "../lib/planned-crops";
import { monthAgenda, scheduleCrop, scheduleCrops } from "../lib/planting-calendar";
import {
  APOTHECARY_CROP_KEYS,
  BACKYARD_CROP_KEYS,
  YARD_PLANT_CROPS,
  growCardSlugForCrop,
} from "../lib/yard-crops";
import {
  bedIsOnCalendar,
  calendarActionLabel,
  formatAddedToCalendarNote,
  growCardSlugsForBed,
} from "../lib/yard-calendar";

const root = path.join(__dirname, "..");

describe("backyard crop grow cards and calendar schedules", () => {
  it("gives every plantable yard crop a grow card, plate file, and calendar schedule", () => {
    const climate = estimateClimate({ state: "NC" });
    for (const crop of YARD_PLANT_CROPS) {
      const slug = growCardSlugForCrop(crop.key);
      assert.ok(slug, `${crop.key} is missing a grow card slug`);
      const card = getGrowCard(slug);
      assert.ok(card, `${crop.key} is missing grow card ${slug}`);
      assert.ok(card.zones);
      assert.ok(card.sun);
      assert.ok(card.spacing);
      assert.ok(card.whenToPlant);
      assert.ok(card.soilAndWater);
      assert.ok(card.care);
      assert.ok(card.harvestAndYield);
      assert.equal(typeof card.frost.plantWeeksFromLastSpringFrost, "number");
      assert.ok(card.frost.daysToHarvest > 0);
      assert.ok(card.frost.harvestWindowDays > 0);
      const file = path.join(root, "public", card.plate.src);
      assert.equal(existsSync(file), true, file);
      const bytes = readFileSync(file);
      assert.ok(bytes.length > 8000, `${card.plate.src} is too small`);
      assert.equal(bytes[0], 0xff);
      assert.equal(bytes[1], 0xd8);
      const schedule = scheduleCrop(card, climate, 2026);
      assert.equal(schedule.slug, slug);
      assert.ok(schedule.segments.length > 0, `${slug} has no Gantt segments`);
      const agenda = monthAgenda([schedule], 2026);
      assert.ok(
        agenda.some((row) => row.plant.length > 0 || row.harvest.length > 0),
        `${slug} is missing from the By Month agenda`,
      );
    }
  });

  it("schedules every backyard and apothecary crop onto Gantt and By Month views", () => {
    const climate = estimateClimate({ zip: "27601", state: "NC" });
    const slugs = [...BACKYARD_CROP_KEYS, ...APOTHECARY_CROP_KEYS].map((key) => {
      const slug = growCardSlugForCrop(key);
      assert.ok(slug, key);
      return slug;
    });
    const schedules = scheduleCrops(slugs, climate, 2026);
    assert.equal(schedules.length, slugs.length);
    const agenda = monthAgenda(schedules, 2026);
    assert.ok(agenda.some((row) => row.plant.length > 0));
    assert.ok(agenda.some((row) => row.harvest.length > 0));
    for (const schedule of schedules) {
      assert.ok(schedule.plantStart);
      assert.ok(schedule.harvestStart);
      assert.ok(getGrowCard(schedule.slug));
    }
  });

  it("filters farming grow cards into backyard crops and apothecary herbs", () => {
    const backyard = GROW_CARDS.filter((card) =>
      growCardMatchesFilter(card, "Backyard Crops"),
    );
    const herbs = GROW_CARDS.filter((card) =>
      growCardMatchesFilter(card, "Apothecary Herbs"),
    );
    assert.equal(backyard.some((card) => card.slug === "tomatoes"), true);
    assert.equal(backyard.some((card) => card.slug === "garlic"), true);
    assert.equal(herbs.some((card) => card.slug === "calendula"), true);
    assert.equal(herbs.some((card) => card.slug === "tomatoes"), false);
    assert.equal(
      GROW_CARDS.every(
        (card) =>
          card.categories.includes("backyard") ||
          card.categories.includes("apothecary"),
      ),
      true,
    );
  });
});

describe("planted bed calendar helpers", () => {
  it("maps a mixed bed to grow-card slugs and calendar button labels", () => {
    const slugs = growCardSlugsForBed({
      crop: "tomato",
      crops: ["tomato", "corn"],
    });
    assert.deepEqual(slugs, ["tomatoes", "sweet-corn"]);
    assert.equal(bedIsOnCalendar(slugs, ["tomatoes"]), false);
    assert.equal(bedIsOnCalendar(slugs, ["tomatoes", "sweet-corn"]), true);
    assert.equal(calendarActionLabel(false), "+ Calendar");
    assert.equal(calendarActionLabel(true), "In Calendar ✓");
    assert.equal(
      formatAddedToCalendarNote(["Tomatoes", "Sweet Corn"]),
      "Added Tomatoes & Sweet Corn to Planting Calendar",
    );
  });

  it("accepts a single crop slug or a planted-bed crop slug list", () => {
    assert.deepEqual(plannedCropSlugsFromBody({ cropSlug: "tomatoes" }), [
      "tomatoes",
    ]);
    assert.deepEqual(
      plannedCropSlugsFromBody({ cropSlugs: ["tomatoes", "sweet-corn"] }),
      ["tomatoes", "sweet-corn"],
    );
  });
});
