import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FIELD_GUIDES } from "../lib/guides";
import {
  BOTTOM_NAV_ITEMS,
  GUIDES_LEGACY_PATH,
  GUIDES_REDIRECT_PATH,
  isBottomNavActive,
  resolveAppPath,
} from "../lib/nav";

describe("bottom navigation", () => {
  it("keeps a two-tab bar for Home and Planner", () => {
    assert.deepEqual(
      BOTTOM_NAV_ITEMS.map((item) => item.href),
      ["/home", "/planner"],
    );
    assert.deepEqual(
      BOTTOM_NAV_ITEMS.map((item) => item.label),
      ["Home", "Planner"],
    );
  });

  it("does not include Guides or Profile in the bottom bar", () => {
    const hrefs: string[] = BOTTOM_NAV_ITEMS.map((item) => item.href);
    const labels: string[] = BOTTOM_NAV_ITEMS.map((item) => item.label);
    assert.equal(hrefs.includes("/guides"), false);
    assert.equal(hrefs.includes("/profile"), false);
    assert.equal(labels.includes("Guides"), false);
    assert.equal(labels.includes("Profile"), false);
  });
});

describe("legacy guides route", () => {
  it("sends bookmarked /guides URLs to the Home field guides hub", () => {
    assert.equal(GUIDES_LEGACY_PATH, "/guides");
    assert.equal(GUIDES_REDIRECT_PATH, "/home");
    assert.equal(resolveAppPath("/guides"), "/home");
    assert.equal(resolveAppPath("/home"), "/home");
    assert.equal(resolveAppPath("/planner"), "/planner");
    assert.equal(resolveAppPath("/profile"), "/profile");
  });

  it("keeps Home highlighted while reading the Apothecary Guide", () => {
    assert.equal(isBottomNavActive("/home", "/home"), true);
    assert.equal(isBottomNavActive("/home", "/apothecary"), true);
    assert.equal(isBottomNavActive("/home", "/apothecary/fire-cider"), true);
    assert.equal(isBottomNavActive("/planner", "/apothecary"), false);
    assert.equal(isBottomNavActive("/planner", "/planner"), true);
  });
});

describe("field guides hub", () => {
  it("lists the four home Field Guide cards in order", () => {
    assert.equal(FIELD_GUIDES.length, 4);
    assert.deepEqual(
      FIELD_GUIDES.map((guide) => ({
        title: guide.title,
        description: guide.description,
        status: guide.status,
      })),
      [
        {
          title: "Apothecary Guide",
          description: "Herbal tinctures, salves, syrups & home pantry remedies",
          status: "ACTIVE",
        },
        {
          title: "Off-Grid Build Plans",
          description: "Blueprints for water, heat, shelter & practical gear",
          status: "COMING SOON",
        },
        {
          title: "Survival Field Guide",
          description:
            "Offline checklists & playbooks for grid-down and emergency situations",
          status: "ACTIVE",
        },
        {
          title: "Farming Guide",
          description:
            "Soil health, seasonal crops, livestock & homestead growing fundamentals",
          status: "ACTIVE",
        },
      ],
    );
    assert.equal(FIELD_GUIDES[0]?.href, "/apothecary");
    assert.equal(FIELD_GUIDES[2]?.href, "/survival");
    assert.equal(FIELD_GUIDES[3]?.href, "/farming");
  });

  it("keeps Home highlighted on Survival and Farming guides", () => {
    assert.equal(isBottomNavActive("/home", "/survival"), true);
    assert.equal(isBottomNavActive("/home", "/survival/foraging/american-elderberry"), true);
    assert.equal(isBottomNavActive("/home", "/farming/calendula"), true);
    assert.equal(isBottomNavActive("/planner", "/farming"), false);
  });
});
