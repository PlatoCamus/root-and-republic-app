import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PROTECTED_APP_PATHS,
  redirectForPath,
  sessionGate,
} from "../lib/auth-routes";

const anonymous = { signedIn: false, profileComplete: false };
const incomplete = { signedIn: true, profileComplete: false };
const complete = { signedIn: true, profileComplete: true };

describe("route gating", () => {
  it("lands signed-out visitors on the auth page", () => {
    assert.equal(redirectForPath("/", anonymous), null);
    assert.equal(redirectForPath("/onboarding", anonymous), "/");
    for (const path of PROTECTED_APP_PATHS) {
      assert.equal(redirectForPath(path, anonymous), "/");
    }
  });

  it("keeps incomplete profiles on onboarding and off app routes", () => {
    assert.equal(redirectForPath("/", incomplete), "/onboarding");
    assert.equal(redirectForPath("/onboarding", incomplete), null);
    for (const path of PROTECTED_APP_PATHS) {
      assert.equal(redirectForPath(path, incomplete), "/onboarding");
    }
  });

  it("sends completed profiles into the app", () => {
    assert.equal(redirectForPath("/", complete), "/home");
    assert.equal(redirectForPath("/onboarding", complete), "/home");
    for (const path of PROTECTED_APP_PATHS) {
      assert.equal(redirectForPath(path, complete), null);
    }
  });

  it("treats a missing session as signed out even after an incomplete visit", () => {
    assert.deepEqual(sessionGate(null), anonymous);
    assert.equal(redirectForPath("/", sessionGate(null)), null);
    assert.equal(redirectForPath("/onboarding", sessionGate(null)), "/");
  });

  it("treats a signed-in user without a saved profile as incomplete", () => {
    const gate = sessionGate({
      user: { id: "user-123", email: "ed@example.com" },
      profile: null,
    });
    assert.deepEqual(gate, incomplete);
    assert.equal(redirectForPath("/home", gate), "/onboarding");
  });
});
