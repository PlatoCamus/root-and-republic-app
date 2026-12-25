import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  profileSummary,
  quickStartDetail,
  quickStartMessage,
  type ProfileRecord,
} from "../lib/profile";

function profile(overrides: Partial<ProfileRecord> = {}): ProfileRecord {
  return {
    user_id: "user-1",
    full_name: "Ed Root",
    zip_code: null,
    phone_number: null,
    street_address: null,
    city: null,
    state: null,
    email_marketing_opt_in: false,
    sms_marketing_opt_in: false,
    sms_opt_in_at: null,
    email_opt_in_at: null,
    created_at: new Date("2026-01-01T00:00:00Z"),
    updated_at: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

describe("profile greetings", () => {
  it("greets by name and city/state when provided", () => {
    const record = profile({ city: "Leland", state: "NC" });
    assert.equal(profileSummary(record), "Ed Root · Leland, NC");
    assert.equal(quickStartMessage(record), "Welcome, Ed");
    assert.equal(quickStartDetail(record), "Leland, NC");
  });

  it("falls back to Member Profile Active when location is missing", () => {
    const record = profile();
    assert.equal(profileSummary(record), "Ed Root");
    assert.equal(quickStartDetail(record), "Member Profile Active");
  });
});
