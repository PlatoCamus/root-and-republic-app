import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  lookupBuildingFootprint,
  overpassBuildingQuery,
  parseOverpassBuildings,
} from "../lib/building-footprint";
import { GEOCODE_USER_AGENT } from "../lib/geocode";
import { fallbackHouseRectangle } from "../lib/yard-estimator";
import { polygonAreaSqFeet } from "../lib/yard-math";

const TAP = { lat: 34.2104, lng: -77.8868 };

const houseWay = {
  type: "way",
  id: 101,
  tags: { building: "house" },
  geometry: [
    { lat: 34.21035, lon: -77.8869 },
    { lat: 34.21035, lon: -77.8867 },
    { lat: 34.21048, lon: -77.8867 },
    { lat: 34.21048, lon: -77.8869 },
    { lat: 34.21035, lon: -77.8869 },
  ],
};

describe("overpass building footprint parsing", () => {
  it("builds a 40 m around-query for the tapped point", () => {
    const query = overpassBuildingQuery(TAP.lat, TAP.lng);
    assert.match(query, /way\["building"\]/);
    assert.match(query, /around:40,34.2104,-77.8868/);
    assert.match(query, /out geom/);
  });

  it("extracts the nearest building polygon and drops the closing node", () => {
    const points = parseOverpassBuildings({ elements: [houseWay] }, TAP);
    assert.ok(points);
    assert.equal(points?.length, 4);
    assert.equal(points?.[0].lat, 34.21035);
    assert.equal(points?.[0].lng, -77.8869);
  });

  it("returns null when Overpass finds no building", () => {
    assert.equal(parseOverpassBuildings({ elements: [] }, TAP), null);
    assert.equal(parseOverpassBuildings({}, TAP), null);
  });
});

describe("building footprint lookup fallback", () => {
  it("sends a User-Agent and returns the OSM house when Overpass hits", async () => {
    const fetchImpl: typeof fetch = async (input, init) => {
      assert.match(String(input), /overpass|mail.ru/);
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("User-Agent"), GEOCODE_USER_AGENT);
      return new Response(JSON.stringify({ elements: [houseWay] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const result = await lookupBuildingFootprint(TAP.lat, TAP.lng, fetchImpl);
    assert.equal(result.found, true);
    assert.equal(result.source, "osm");
    assert.equal(result.points.length, 4);
  });

  it("falls back to a ~40×30 ft house rectangle when no building is found", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ elements: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    const result = await lookupBuildingFootprint(TAP.lat, TAP.lng, fetchImpl);
    assert.equal(result.found, false);
    assert.equal(result.source, "fallback");
    assert.deepEqual(result.points, fallbackHouseRectangle(TAP));
    const area = polygonAreaSqFeet(result.points);
    assert.ok(Math.abs(area - 1200) < 40, `fallback area ${area}`);
  });

  it("falls back when Overpass errors or times out", async () => {
    const fetchImpl: typeof fetch = async () => {
      throw new Error("network down");
    };
    const result = await lookupBuildingFootprint(TAP.lat, TAP.lng, fetchImpl);
    assert.equal(result.source, "fallback");
    assert.equal(result.points.length, 4);
  });

  it("uses a later Overpass mirror when the first mirror fails", async () => {
    const fetchImpl: typeof fetch = async (input) => {
      if (String(input).includes("private.coffee")) {
        return new Response("nope", { status: 504 });
      }
      return new Response(JSON.stringify({ elements: [houseWay] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };
    const result = await lookupBuildingFootprint(TAP.lat, TAP.lng, fetchImpl);
    assert.equal(result.source, "osm");
    assert.equal(result.points.length, 4);
  });
});
