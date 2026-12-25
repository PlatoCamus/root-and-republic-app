import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  INCOMPLETE_SESSION_TTL_SECONDS,
  SESSION_TTL_SECONDS,
} from "../lib/constants";
import {
  createSessionToken,
  sessionCookieOptions,
  signSessionToken,
  verifySessionToken,
} from "../lib/session";

const secret = "test-session-secret";

function decodePayload(token: string) {
  const [body] = token.split(".");
  return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
    sub: string;
    exp: number;
    profileComplete?: boolean;
  };
}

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

  it("issues a short-lived incomplete-profile token", () => {
    process.env.SESSION_SECRET = secret;
    const before = Math.floor(Date.now() / 1000);
    const token = createSessionToken("user-123", false);
    const after = Math.floor(Date.now() / 1000);
    const payload = verifySessionToken(token, secret);
    const decoded = decodePayload(token);

    assert.equal(payload?.sub, "user-123");
    assert.equal(payload?.profileComplete, false);
    assert.equal(decoded.profileComplete, false);
    assert.ok(decoded.exp >= before + INCOMPLETE_SESSION_TTL_SECONDS);
    assert.ok(decoded.exp <= after + INCOMPLETE_SESSION_TTL_SECONDS);
    assert.ok(decoded.exp < before + SESSION_TTL_SECONDS);
  });

  it("issues a persistent complete-profile token", () => {
    process.env.SESSION_SECRET = secret;
    const before = Math.floor(Date.now() / 1000);
    const token = createSessionToken("user-123", true);
    const after = Math.floor(Date.now() / 1000);
    const payload = verifySessionToken(token, secret);
    const decoded = decodePayload(token);

    assert.equal(payload?.sub, "user-123");
    assert.equal(payload?.profileComplete, true);
    assert.equal(decoded.profileComplete, true);
    assert.ok(decoded.exp >= before + SESSION_TTL_SECONDS);
    assert.ok(decoded.exp <= after + SESSION_TTL_SECONDS);
  });

  it("rejects an incomplete-profile token after the short TTL", () => {
    process.env.SESSION_SECRET = secret;
    const token = createSessionToken("user-123", false);
    const decoded = decodePayload(token);
    assert.equal(
      verifySessionToken(token, secret, decoded.exp * 1000 + 1),
      null,
    );
  });
});

describe("session cookies", () => {
  it("omits maxAge and expires for incomplete profiles", () => {
    const options = sessionCookieOptions(false);
    assert.equal("maxAge" in options, false);
    assert.equal("expires" in options, false);
    assert.equal(options.httpOnly, true);
    assert.equal(options.path, "/");
    assert.equal(options.sameSite, "lax");
  });

  it("sets a persistent maxAge once the profile is complete", () => {
    const options = sessionCookieOptions(true);
    assert.equal(options.maxAge, SESSION_TTL_SECONDS);
    assert.equal("expires" in options, false);
    assert.equal(options.httpOnly, true);
    assert.equal(options.path, "/");
  });
});
