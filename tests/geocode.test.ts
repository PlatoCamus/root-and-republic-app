import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GEOCODE_USER_AGENT, geocodeQuery } from "../lib/geocode";
import { mailingAddressLine, type ProfileRecord } from "../lib/profile";
import { validateYardPayload } from "../lib/yard";

describe("geocode helper", () => {
  it("rejects a short lookup before calling Nominatim", async () => {
    const result = await geocodeQuery("  ");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 400);
    }
  });

  it("sends the Root & Republic user agent and returns a clean hit", async () => {
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = String(input);
      assert.match(url, /nominatim\.openstreetmap\.org\/search/);
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("User-Agent"), GEOCODE_USER_AGENT);
      return new Response(
        JSON.stringify([
          {
            lat: "34.2104",
            lon: "-77.8868",
            display_name: "Wilmington, North Carolina",
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await geocodeQuery("28403", fetchImpl);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.result, {
        lat: 34.2104,
        lng: -77.8868,
        displayName: "Wilmington, North Carolina",
      });
    }
  });

  it("returns a friendly miss when Nominatim finds nothing", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response("[]", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    const result = await geocodeQuery("not a real place xyz", fetchImpl);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 404);
      assert.match(result.error, /No matching place found/);
    }
  });
});

describe("yard payload validation", () => {
  it("requires at least three valid corners", () => {
    const tooSmall = validateYardPayload({
      points: [
        { lat: 34.2, lng: -77.8 },
        { lat: 34.21, lng: -77.8 },
      ],
    });
    assert.equal(tooSmall.ok, false);

    const valid = validateYardPayload({
      label: "Quick Start Yard",
      address: "123 Dock St",
      centerLat: 34.21,
      centerLng: -77.88,
      points: [
        { lat: 34.2, lng: -77.8 },
        { lat: 34.21, lng: -77.8 },
        { lat: 34.21, lng: -77.81 },
      ],
    });
    assert.equal(valid.ok, true);
  });
});

describe("mailing address prefill", () => {
  it("joins saved street, city, state, and ZIP for the planner lookup", () => {
    const profile = {
      street_address: "123 Dock Street",
      city: "Wilmington",
      state: "NC",
      zip_code: "28401",
    } as ProfileRecord;
    assert.equal(
      mailingAddressLine(profile),
      "123 Dock Street, Wilmington, NC, 28401",
    );
  });
});
