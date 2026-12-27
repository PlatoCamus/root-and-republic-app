import { screenDragToLocalFeet, type Point2 } from "./yard-rotation";

export const JOYSTICK_PAD_PX = 92;
export const JOYSTICK_NUB_PX = 38;
export const JOYSTICK_DEADZONE = 0.12;
export const JOYSTICK_MAX_SCREEN_PX_PER_SEC = 168;

export function joystickMaxTravelPx(
  padPx = JOYSTICK_PAD_PX,
  nubPx = JOYSTICK_NUB_PX,
): number {
  return Math.max(1, (padPx - nubPx) / 2);
}

export function clampJoystickDeflection(
  dx: number,
  dy: number,
  maxTravelPx = joystickMaxTravelPx(),
): { dx: number; dy: number; magnitude: number; magnitude01: number } {
  const travel = Math.max(1, maxTravelPx);
  const magnitude = Math.hypot(dx, dy);
  if (magnitude <= travel || magnitude === 0) {
    return {
      dx,
      dy,
      magnitude,
      magnitude01: Math.min(1, magnitude / travel),
    };
  }
  const scale = travel / magnitude;
  return {
    dx: dx * scale,
    dy: dy * scale,
    magnitude: travel,
    magnitude01: 1,
  };
}

/** Quadratic analog curve: tiny deflections nudge, rim deflection glides. */
export function joystickAnalogSpeed(
  magnitude01: number,
  deadzone = JOYSTICK_DEADZONE,
): number {
  if (!Number.isFinite(magnitude01) || magnitude01 <= deadzone) {
    return 0;
  }
  const t = Math.min(1, (magnitude01 - deadzone) / Math.max(1e-6, 1 - deadzone));
  return t * t;
}

/**
 * Convert a screen-space joystick vector into yard-space feet.
 * `screenDx` is right-positive and `screenDy` is down-positive, matching canvas
 * pointer coordinates. Pushing the stick UP (negative screenDy) always moves
 * the selected item UP on the user's screen, even when the yard is rotated.
 */
export function joystickScreenDeltaToYardFeet(
  screenDx: number,
  screenDy: number,
  canvasRotationDeg: number,
  pxPerFt: number,
  zoom: number,
): Point2 {
  const scale = pxPerFt * zoom;
  const feetPerPixel = scale > 0 ? 1 / scale : 0;
  return screenDragToLocalFeet(
    screenDx,
    screenDy,
    canvasRotationDeg,
    feetPerPixel,
  );
}

export function joystickYardDeltaForFrame(options: {
  stickDx: number;
  stickDy: number;
  canvasRotationDeg: number;
  pxPerFt: number;
  zoom: number;
  dtSec: number;
  maxTravelPx?: number;
  maxScreenPxPerSec?: number;
}): Point2 {
  const clamped = clampJoystickDeflection(
    options.stickDx,
    options.stickDy,
    options.maxTravelPx ?? joystickMaxTravelPx(),
  );
  const speed01 = joystickAnalogSpeed(clamped.magnitude01);
  if (speed01 <= 0 || clamped.magnitude === 0) {
    return { x: 0, y: 0 };
  }
  const dt = Math.max(0, Math.min(0.05, options.dtSec));
  const maxPx =
    options.maxScreenPxPerSec ?? JOYSTICK_MAX_SCREEN_PX_PER_SEC;
  const travelPx = maxPx * speed01 * dt;
  const screenDx = (clamped.dx / clamped.magnitude) * travelPx;
  const screenDy = (clamped.dy / clamped.magnitude) * travelPx;
  return joystickScreenDeltaToYardFeet(
    screenDx,
    screenDy,
    options.canvasRotationDeg,
    options.pxPerFt,
    options.zoom,
  );
}
