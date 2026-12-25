import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashPassword, verifyPassword } from "../lib/password";

describe("password hashing", () => {
  it("hashes with a salted scrypt format and verifies the original password", async () => {
    const hash = await hashPassword("homestead-pass");
    assert.match(hash, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
    assert.equal(await verifyPassword("homestead-pass", hash), true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("homestead-pass");
    assert.equal(await verifyPassword("wrong-password", hash), false);
  });

  it("produces different hashes for the same password", async () => {
    const first = await hashPassword("homestead-pass");
    const second = await hashPassword("homestead-pass");
    assert.notEqual(first, second);
    assert.equal(await verifyPassword("homestead-pass", first), true);
    assert.equal(await verifyPassword("homestead-pass", second), true);
  });

  it("rejects malformed stored hashes", async () => {
    assert.equal(await verifyPassword("homestead-pass", "not-a-hash"), false);
    assert.equal(await verifyPassword("homestead-pass", "scrypt$zz$yy"), false);
  });
});
