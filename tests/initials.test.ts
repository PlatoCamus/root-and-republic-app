import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getInitials } from "../lib/initials";

describe("getInitials", () => {
  it("uses the first and last name for two-word names", () => {
    assert.equal(getInitials("Edward Delaney"), "ED");
  });

  it("uses the first and last tokens for multi-word names", () => {
    assert.equal(getInitials("Mary Jane Watson"), "MW");
    assert.equal(getInitials("John Quincy Adams"), "JA");
  });

  it("uses a single letter for single-word names", () => {
    assert.equal(getInitials("Ed"), "E");
  });

  it("falls back to ? for empty or whitespace names", () => {
    assert.equal(getInitials(""), "?");
    assert.equal(getInitials("   "), "?");
    assert.equal(getInitials("\n\t"), "?");
    assert.equal(getInitials(null), "?");
    assert.equal(getInitials(undefined), "?");
  });

  it("trims extra whitespace around names", () => {
    assert.equal(getInitials("  Edward   Delaney  "), "ED");
    assert.equal(getInitials("  Ed  "), "E");
  });
});
