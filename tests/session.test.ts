import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { signSessionToken, verifySessionToken } from "../lib/session";

const secret = "test-session-secret";

describe("session tokens", () => {
  it("signs and verifies a valid token", () => {
    const token = signSessionToken(
      { sub: "user-123", exp: Math.floor(Date.now() / 1000) + 3600 },
      secret,
    );
    const payload = verifySessionToken(token, secret);
    assert.equal(payload?.sub, "user-123");
  });

  it("rejects a token signed with a different secret", () => {
    const token = signSessionToken(
      { sub: "user-123", exp: Math.floor(Date.now() / 1000) + 3600 },
      secret,
    );
    assert.equal(verifySessionToken(token, "other-secret"), null);
  });

  it("rejects a tampered token", () => {
    const token = signSessionToken(
      { sub: "user-123", exp: Math.floor(Date.now() / 1000) + 3600 },
      secret,
    );
    const [body] = token.split(".");
    const tampered = `${body}.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;
    assert.equal(verifySessionToken(tampered, secret), null);
  });

  it("rejects an expired token", () => {
    const token = signSessionToken({ sub: "user-123", exp: 1_700_000_000 }, secret);
    assert.equal(
      verifySessionToken(token, secret, 1_700_000_000_000 + 1),
      null,
    );
  });
});
