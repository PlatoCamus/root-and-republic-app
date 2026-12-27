import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { worldToScreen } from "../lib/farm-sim-draw";
import {
  clampJoystickDeflection,
  joystickAnalogSpeed,
  joystickMaxTravelPx,
  joystickScreenDeltaToYardFeet,
  joystickYardDeltaForFrame,
} from "../lib/farm-sim-joystick";

const WIDTH = 390;
const HEIGHT = 640;
const PX_PER_FT = 7;
const ROTATIONS = [0, 45, 90, 180, 270];

function screenMoveForJoystick(
  rotationDeg: number,
  screenDx: number,
  screenDy: number,
) {
  const camera = { x: 42, y: 28, zoom: 1.15, rotationDeg };
  const start = { x: 51, y: 33 };
  const startScreen = worldToScreen(start, camera, WIDTH, HEIGHT, PX_PER_FT);
  const yard = joystickScreenDeltaToYardFeet(
    screenDx,
    screenDy,
    rotationDeg,
    PX_PER_FT,
    camera.zoom,
  );
  const endScreen = worldToScreen(
    { x: start.x + yard.x, y: start.y + yard.y },
    camera,
    WIDTH,
    HEIGHT,
    PX_PER_FT,
  );
  return {
    dx: endScreen.x - startScreen.x,
    dy: endScreen.y - startScreen.y,
  };
}

describe("farm sim joystick screen-space math", () => {
  it("clamps the thumb stick to the pad rim", () => {
    const travel = joystickMaxTravelPx();
    const clamped = clampJoystickDeflection(80, 0, travel);
    assert.ok(Math.abs(clamped.dx - travel) < 1e-6);
    assert.equal(clamped.dy, 0);
    assert.equal(clamped.magnitude01, 1);
  });

  it("keeps micro-nudges slower than rim deflection", () => {
    assert.equal(joystickAnalogSpeed(0.05), 0);
    const nudge = joystickAnalogSpeed(0.28);
    const rim = joystickAnalogSpeed(1);
    assert.ok(nudge > 0);
    assert.ok(nudge < rim);
    assert.equal(rim, 1);
  });

  for (const rotationDeg of ROTATIONS) {
    it(`moves the selected item up on screen at ${rotationDeg}° yard rotation`, () => {
      const moved = screenMoveForJoystick(rotationDeg, 0, -12);
      assert.ok(Math.abs(moved.dx) < 1e-6, `dx ${moved.dx} at ${rotationDeg}°`);
      assert.ok(moved.dy < 0, `dy ${moved.dy} at ${rotationDeg}°`);
      assert.ok(Math.abs(moved.dy + 12) < 1e-6, `dy ${moved.dy} at ${rotationDeg}°`);
    });

    it(`moves the selected item right on screen at ${rotationDeg}° yard rotation`, () => {
      const moved = screenMoveForJoystick(rotationDeg, 10, 0);
      assert.ok(moved.dx > 0, `dx ${moved.dx} at ${rotationDeg}°`);
      assert.ok(Math.abs(moved.dx - 10) < 1e-6, `dx ${moved.dx} at ${rotationDeg}°`);
      assert.ok(Math.abs(moved.dy) < 1e-6, `dy ${moved.dy} at ${rotationDeg}°`);
    });
  }

  it("scales a held deflection by frame time and zoom", () => {
    const travel = joystickMaxTravelPx();
    const zoomedOut = joystickYardDeltaForFrame({
      stickDx: 0,
      stickDy: -travel,
      canvasRotationDeg: 0,
      pxPerFt: PX_PER_FT,
      zoom: 1,
      dtSec: 1 / 60,
    });
    const zoomedIn = joystickYardDeltaForFrame({
      stickDx: 0,
      stickDy: -travel,
      canvasRotationDeg: 0,
      pxPerFt: PX_PER_FT,
      zoom: 2,
      dtSec: 1 / 60,
    });
    assert.ok(zoomedOut.y > 0, "up on screen should increase northing at 0°");
    assert.ok(Math.abs(zoomedIn.y - zoomedOut.y / 2) < 1e-6);
  });
});
