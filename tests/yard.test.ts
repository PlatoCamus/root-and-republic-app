import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseYardElements,
  parseYardExclusions,
  plannedSpaceSqFt,
  serializeYardPlan,
  validateYardPayload,
  type YardPlanRecord,
} from "../lib/yard";

const outerPoints = [
  { lat: 34.2, lng: -77.8 },
  { lat: 34.21, lng: -77.8 },
  { lat: 34.21, lng: -77.81 },
];

const houseExclusion = {
  id: "ex-house",
  label: "House",
  kind: "house" as const,
  points: [
    { lat: 34.202, lng: -77.802 },
    { lat: 34.204, lng: -77.802 },
    { lat: 34.204, lng: -77.804 },
    { lat: 34.202, lng: -77.804 },
  ],
};

const raisedBed = {
  id: "el-bed",
  label: "Raised Bed",
  kind: "raised_bed" as const,
  xFt: 8,
  yFt: 10,
  widthFt: 4,
  lengthFt: 8,
  rotationDeg: 0,
  crop: "none" as const,
  crops: [],
  layoutVersion: 2 as const,
};

describe("yard payload validation", () => {
  it("accepts exclusions and canvas elements with a valid outer yard", () => {
    const result = validateYardPayload({
      label: "Quick Start Yard",
      address: "123 Dock St",
      centerLat: 34.21,
      centerLng: -77.88,
      points: outerPoints,
      exclusions: [houseExclusion],
      elements: [raisedBed],
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.exclusions.length, 1);
      assert.equal(result.data.exclusions[0].kind, "house");
      assert.equal(result.data.elements[0].widthFt, 4);
      assert.equal(result.data.elements[0].rotationDeg, 0);
    }
  });

  it("defaults omitted exclusions and elements to empty arrays", () => {
    const result = validateYardPayload({ points: outerPoints });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.data.exclusions, []);
      assert.deepEqual(result.data.elements, []);
    }
  });

  it("rejects exclusion zones with unknown kinds or too few corners", () => {
    const badKind = validateYardPayload({
      points: outerPoints,
      exclusions: [{ ...houseExclusion, kind: "garage" }],
    });
    assert.equal(badKind.ok, false);

    const tooSmall = validateYardPayload({
      points: outerPoints,
      exclusions: [
        {
          ...houseExclusion,
          points: houseExclusion.points.slice(0, 2),
        },
      ],
    });
    assert.equal(tooSmall.ok, false);
  });

  it("rejects canvas elements with invalid size or rotation", () => {
    const badSize = validateYardPayload({
      points: outerPoints,
      elements: [{ ...raisedBed, widthFt: 0 }],
    });
    assert.equal(badSize.ok, false);

    const badRotation = validateYardPayload({
      points: outerPoints,
      elements: [{ ...raisedBed, rotationDeg: "spin" }],
    });
    assert.equal(badRotation.ok, false);

    const freeRotation = validateYardPayload({
      points: outerPoints,
      elements: [{ ...raisedBed, rotationDeg: 45 }],
    });
    assert.equal(freeRotation.ok, true);
    if (freeRotation.ok) {
      assert.equal(freeRotation.data.elements[0].rotationDeg, 45);
    }
  });

  it("defaults omitted canvas rotation and keeps saved 0/90 layouts compatible", () => {
    const omitted = validateYardPayload({
      points: outerPoints,
      elements: [
        {
          id: "el-bed",
          label: "Raised Bed",
          kind: "raised_bed",
          xFt: 8,
          yFt: 10,
          widthFt: 4,
          lengthFt: 8,
          rotationDeg: 90,
        },
      ],
    });
    assert.equal(omitted.ok, true);
    if (omitted.ok) {
      assert.equal(omitted.data.canvasRotationDeg, 0);
      assert.equal(omitted.data.elements[0].rotationDeg, 90);
      assert.equal(omitted.data.elements[0].crop, "none");
      assert.equal(omitted.data.elements[0].layoutVersion, 2);
    }
  });
});

describe("yard serialization", () => {
  it("returns stored exclusions, elements, and computed usable area", () => {
    const record: YardPlanRecord = {
      id: "yard-1",
      user_id: "user-1",
      label: "Quick Start Yard",
      address: "123 Dock St",
      center_lat: 34.21,
      center_lng: -77.88,
      points_json: outerPoints,
      exclusions_json: [houseExclusion],
      elements_json: [raisedBed],
      canvas_rotation_deg: 33,
      area_sq_ft: 1200,
      perimeter_ft: 140,
      updated_at: new Date("2026-12-26T00:00:00.000Z"),
    };

    const payload = serializeYardPlan(record);
    assert.equal(payload.exclusions[0].label, "House");
    assert.equal(payload.elements[0].kind, "raised_bed");
    assert.ok(payload.excludedSqFt > 0);
    assert.ok(payload.usableSqFt >= 0);
    assert.equal(payload.updatedAt, "2026-12-26T00:00:00.000Z");
    assert.equal(payload.canvasRotationDeg, 33);
  });

  it("treats missing stored JSON as empty exclusion and element lists", () => {
    assert.deepEqual(parseYardExclusions(null), []);
    assert.deepEqual(parseYardElements(undefined), []);
    assert.equal(plannedSpaceSqFt([raisedBed, { ...raisedBed, id: "el-2" }]), 64);
  });

  it("loads legacy yard_plans rows and new farming-sim kinds without a retrace", () => {
    const legacy = parseYardElements([
      {
        id: "el-legacy",
        label: "Raised Bed",
        kind: "raised_bed",
        xFt: 8,
        yFt: 10,
        widthFt: 4,
        lengthFt: 8,
        rotationDeg: 0,
      },
    ]);
    assert.equal(legacy?.[0].kind, "raised_bed");
    assert.equal(legacy?.[0].crop, "none");
    assert.deepEqual(legacy?.[0].crops, []);

    const next = validateYardPayload({
      points: outerPoints,
      exclusions: [houseExclusion],
      elements: [
        {
          id: "el-green",
          label: "Greenhouse",
          kind: "greenhouse",
          xFt: 12,
          yFt: 14,
          widthFt: 8,
          depthFt: 12,
          rotationDeg: 90,
          crops: ["tomato", "calendula"],
        },
      ],
    });
    assert.equal(next.ok, true);
    if (next.ok) {
      assert.equal(next.data.elements[0].kind, "greenhouse");
      assert.equal(next.data.elements[0].lengthFt, 12);
      assert.deepEqual(next.data.elements[0].crops, ["tomato", "calendula"]);
      assert.equal(next.data.elements[0].crop, "tomato");
    }
  });
});
