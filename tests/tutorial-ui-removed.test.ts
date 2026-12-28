import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.join(__dirname, "..");

function read(rel: string) {
  return readFileSync(path.join(root, rel), "utf8");
}

describe("tutorial UI removal", () => {
  it("removes auto-open tour, home ? trigger, and profile App Tour replay", () => {
    const home = read("app/home/page.tsx");
    const profile = read("app/profile/page.tsx");
    const header = read("components/AppHeader.tsx");

    for (const source of [home, profile, header]) {
      assert.equal(source.includes("TutorialHost"), false);
      assert.equal(source.includes("TourButton"), false);
      assert.equal(source.includes("OpenTutorialButton"), false);
      assert.equal(source.includes("showTourButton"), false);
      assert.equal(source.includes("App Tour"), false);
      assert.equal(source.includes("Quick Tour"), false);
    }

    assert.equal(existsSync(path.join(root, "components/AppTutorial.tsx")), false);
    assert.equal(existsSync(path.join(root, "components/TutorialHost.tsx")), false);
    assert.equal(existsSync(path.join(root, "components/TourButton.tsx")), false);
    assert.equal(
      existsSync(path.join(root, "components/OpenTutorialButton.tsx")),
      false,
    );
  });

  it("keeps tutorial_seen_at and does not drop existing tables or rows", () => {
    const files = readdirSync(path.join(root, "migrations"));
    assert.ok(files.includes("009_app_tutorial.sql"));
    const later = files.filter((file) => file > "009_app_tutorial.sql");
    const sql = ["009_app_tutorial.sql", ...later]
      .map((file) => read(`migrations/${file}`))
      .join("\n");
    assert.match(read("migrations/009_app_tutorial.sql"), /tutorial_seen_at/);
    assert.equal(/\bDROP COLUMN\b/i.test(sql), false);
    assert.equal(/\bDROP TABLE\b/i.test(sql), false);
    assert.equal(/\bTRUNCATE\b/i.test(sql), false);
    const laterWithoutAccountReset = later.filter(
      (file) => file !== "010_clear_all_accounts.sql",
    );
    const laterSql = ["009_app_tutorial.sql", ...laterWithoutAccountReset]
      .map((file) => read(`migrations/${file}`))
      .join("\n");
    assert.equal(/\bDELETE FROM\b/i.test(laterSql), false);
  });
});
