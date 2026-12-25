import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  distanceFeet,
  formatArea,
  measureYard,
  offsetFeet,
  polygonAreaSqFeet,
  sqFeetToAcres,
  type LatLng,
} from "../lib/yard-math";

const ORIGIN: LatLng = { lat: 34.2104, lng: -77.8868 };

function square(sideFeet: number): LatLng[] {
  return [
    offsetFeet(ORIGIN, 0, 0),
    offsetFeet(ORIGIN, 0, sideFeet),
    offsetFeet(ORIGIN, sideFeet, sideFeet),
    offsetFeet(ORIGIN, sideFeet, 0),
  ];
}

describe("yard math", () => {
  it("measures a 100 ft edge within a small geodesic tolerance", () => {
    const start = ORIGIN;
    const end = offsetFeet(ORIGIN, 0, 100);
    const length = distanceFeet(start, end);
    assert.ok(Math.abs(length - 100) < 0.6, `expected ~100 ft, got ${length}`);
  });

  it("computes edge lengths, perimeter, and area for a 100 ft square", () => {
    const points = square(100);
    const measured = measureYard(points);

    assert.equal(measured.edgesFeet.length, 4);
    for (const edge of measured.edgesFeet) {
      assert.ok(Math.abs(edge - 100) < 0.8, `edge ${edge} should be near 100 ft`);
    }
    assert.ok(
      Math.abs(measured.perimeterFt - 400) < 3,
      `perimeter ${measured.perimeterFt} should be near 400 ft`,
    );
    assert.ok(
      Math.abs(measured.areaSqFt - 10_000) < 80,
      `area ${measured.areaSqFt} should be near 10,000 sq ft`,
    );
    assert.ok(Math.abs(measured.areaAcres - 10_000 / 43_560) < 0.003);
  });

  it("converts 4,356 sq ft to 0.10 acres and formats the live label", () => {
    assert.equal(sqFeetToAcres(4356).toFixed(2), "0.10");
    assert.equal(formatArea(4356), "4,356 sq ft · 0.10 acres");
  });

  it("returns zero area until a polygon has three corners", () => {
    assert.equal(polygonAreaSqFeet([ORIGIN, offsetFeet(ORIGIN, 0, 50)]), 0);
    assert.equal(measureYard([ORIGIN]).perimeterFt, 0);
  });
});
