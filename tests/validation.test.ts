import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  validateProfilePayload,
  validateSigninPayload,
  validateSignupPayload,
} from "../lib/validation";

const validProfile = {
  fullName: "Ed Root",
  zipCode: "28451",
  propertyType: "Suburban Yard",
  lotSize: "0.5 Acre",
  householdSize: 4,
  primaryFocus: ["Yard Planner", "Apothecary"],
  experienceLevel: "Beginner",
  marketingOptIn: true,
};

describe("profile payload validation", () => {
  it("accepts a complete valid profile", () => {
    const result = validateProfilePayload(validProfile);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.zipCode, "28451");
      assert.deepEqual(result.data.primaryFocus, ["Yard Planner", "Apothecary"]);
      assert.equal(result.data.lotSize, "0.5 Acre");
    }
  });

  it("allows an empty optional lot size", () => {
    const result = validateProfilePayload({ ...validProfile, lotSize: "  " });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.lotSize, null);
    }
  });

  it("rejects an invalid ZIP, household size, and unknown focus tag", () => {
    const result = validateProfilePayload({
      ...validProfile,
      zipCode: "2845",
      householdSize: 0,
      primaryFocus: ["Yard Layout"],
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.zipCode);
      assert.ok(result.errors.householdSize);
      assert.ok(result.errors.primaryFocus);
    }
  });

  it("rejects missing required enums", () => {
    const result = validateProfilePayload({
      ...validProfile,
      propertyType: "Condo",
      experienceLevel: "Expert",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.propertyType);
      assert.ok(result.errors.experienceLevel);
    }
  });
});

describe("auth payload validation", () => {
  it("normalizes signup email and requires a longer password", () => {
    const ok = validateSignupPayload({
      email: " Ed@RootAndRepublic.com ",
      password: "longenough",
    });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.data.email, "ed@rootandrepublic.com");
    }

    const bad = validateSignupPayload({ email: "nope", password: "short" });
    assert.equal(bad.ok, false);
  });

  it("requires email and password on sign in", () => {
    const result = validateSigninPayload({ email: "", password: "" });
    assert.equal(result.ok, false);
  });
});
