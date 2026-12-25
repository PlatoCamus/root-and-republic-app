import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  validateProfilePayload,
  validateSigninPayload,
  validateSignupPayload,
} from "../lib/validation";

const validProfile = {
  fullName: "Ed Root",
  phoneNumber: "910-555-0148",
  streetAddress: "12 Garden Lane",
  city: "Leland",
  state: "nc",
  zipCode: "28451",
  emailMarketingOptIn: true,
  smsMarketingOptIn: true,
};

describe("profile payload validation", () => {
  it("accepts a complete contact and marketing profile", () => {
    const result = validateProfilePayload(validProfile);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.fullName, "Ed Root");
      assert.equal(result.data.zipCode, "28451");
      assert.equal(result.data.state, "NC");
      assert.equal(result.data.emailMarketingOptIn, true);
      assert.equal(result.data.smsMarketingOptIn, true);
    }
  });

  it("allows optional address and phone when SMS marketing is unchecked", () => {
    const result = validateProfilePayload({
      fullName: "Ed Root",
      emailMarketingOptIn: false,
      smsMarketingOptIn: false,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.phoneNumber, null);
      assert.equal(result.data.streetAddress, null);
      assert.equal(result.data.city, null);
      assert.equal(result.data.state, null);
      assert.equal(result.data.zipCode, null);
    }
  });

  it("requires a real phone number when SMS marketing is opted in", () => {
    const missing = validateProfilePayload({
      ...validProfile,
      phoneNumber: "",
      smsMarketingOptIn: true,
    });
    assert.equal(missing.ok, false);
    if (!missing.ok) {
      assert.ok(missing.errors.phoneNumber);
    }

    const invalid = validateProfilePayload({
      ...validProfile,
      phoneNumber: "555",
      smsMarketingOptIn: true,
    });
    assert.equal(invalid.ok, false);
    if (!invalid.ok) {
      assert.ok(invalid.errors.phoneNumber);
    }
  });

  it("keeps email and SMS marketing opt-ins independent", () => {
    const emailOnly = validateProfilePayload({
      fullName: "Ed Root",
      emailMarketingOptIn: true,
      smsMarketingOptIn: false,
    });
    assert.equal(emailOnly.ok, true);
    if (emailOnly.ok) {
      assert.equal(emailOnly.data.emailMarketingOptIn, true);
      assert.equal(emailOnly.data.smsMarketingOptIn, false);
    }

    const smsOnly = validateProfilePayload({
      fullName: "Ed Root",
      phoneNumber: "(910) 555-0148",
      emailMarketingOptIn: false,
      smsMarketingOptIn: true,
    });
    assert.equal(smsOnly.ok, true);
    if (smsOnly.ok) {
      assert.equal(smsOnly.data.emailMarketingOptIn, false);
      assert.equal(smsOnly.data.smsMarketingOptIn, true);
    }
  });

  it("rejects an invalid ZIP or state when those optional fields are filled", () => {
    const result = validateProfilePayload({
      ...validProfile,
      zipCode: "2845",
      state: "North Carolina",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.zipCode);
      assert.ok(result.errors.state);
    }
  });

  it("does not require homestead property fields", () => {
    const result = validateProfilePayload({
      fullName: "Ed Root",
      propertyType: "Suburban Yard",
      lotSize: "0.5 Acre",
      householdSize: 4,
      primaryFocus: ["Yard Planner"],
      experienceLevel: "Beginner",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal("propertyType" in result.data, false);
      assert.equal("lotSize" in result.data, false);
      assert.equal("householdSize" in result.data, false);
      assert.equal("primaryFocus" in result.data, false);
      assert.equal("experienceLevel" in result.data, false);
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
