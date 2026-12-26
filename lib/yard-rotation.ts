export type Point2 = {
  x: number;
  y: number;
};

export const LAYOUT_VERSION = 2;

export function normalizeDegrees(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const wrapped = value % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

export function degreesToRadians(degrees: number): number {
  return (normalizeDegrees(degrees) * Math.PI) / 180;
}

/** Rotate in SVG/screen space (+x right, +y down). Positive degrees are clockwise. */
export function rotatePoint(
  point: Point2,
  origin: Point2,
  degreesClockwise: number,
): Point2 {
  const radians = degreesToRadians(degreesClockwise);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

export function inverseRotatePoint(
  point: Point2,
  origin: Point2,
  degreesClockwise: number,
): Point2 {
  return rotatePoint(point, origin, -degreesClockwise);
}

export function rotateDelta(
  dx: number,
  dy: number,
  degreesClockwise: number,
): Point2 {
  return rotatePoint({ x: dx, y: dy }, { x: 0, y: 0 }, degreesClockwise);
}

export function inverseRotateDelta(
  dx: number,
  dy: number,
  canvasRotationDeg: number,
): Point2 {
  return rotateDelta(dx, dy, -canvasRotationDeg);
}

export function elementAreaSqFt(widthFt: number, lengthFt: number): number {
  return widthFt * lengthFt;
}

export function unrotatedCenter(
  xFt: number,
  yFt: number,
  widthFt: number,
  lengthFt: number,
): Point2 {
  return {
    x: xFt + widthFt / 2,
    y: yFt + lengthFt / 2,
  };
}

export function rotatedAabbSize(
  widthFt: number,
  lengthFt: number,
  rotationDeg: number,
): { widthFt: number; lengthFt: number } {
  const radians = degreesToRadians(rotationDeg);
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  return {
    widthFt: widthFt * cos + lengthFt * sin,
    lengthFt: widthFt * sin + lengthFt * cos,
  };
}

/** Corners in local yard feet (+x east, +y north). Positive rotation is clockwise on the canvas. */
export function rotatedCorners(
  xFt: number,
  yFt: number,
  widthFt: number,
  lengthFt: number,
  rotationDeg: number,
): Point2[] {
  const center = unrotatedCenter(xFt, yFt, widthFt, lengthFt);
  const corners: Point2[] = [
    { x: xFt, y: yFt },
    { x: xFt + widthFt, y: yFt },
    { x: xFt + widthFt, y: yFt + lengthFt },
    { x: xFt, y: yFt + lengthFt },
  ];
  const radians = degreesToRadians(rotationDeg);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return corners.map((corner) => {
    const dx = corner.x - center.x;
    const dy = corner.y - center.y;
    return {
      x: center.x + dx * cos + dy * sin,
      y: center.y - dx * sin + dy * cos,
    };
  });
}

export function polygonAreaSqFt(points: Point2[]): number {
  if (points.length < 3) {
    return 0;
  }
  let twice = 0;
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    twice += current.x * next.y - next.x * current.y;
  }
  return Math.abs(twice) / 2;
}

export function legacyAabbOriginToUnrotated(
  xFt: number,
  yFt: number,
  widthFt: number,
  lengthFt: number,
): { xFt: number; yFt: number } {
  // Legacy 90° elements stored the southwest corner of the swapped AABB
  // (displayed width = lengthFt, displayed length = widthFt).
  const centerX = xFt + lengthFt / 2;
  const centerY = yFt + widthFt / 2;
  return {
    xFt: centerX - widthFt / 2,
    yFt: centerY - lengthFt / 2,
  };
}

export function clampUnrotatedOrigin(
  xFt: number,
  yFt: number,
  widthFt: number,
  lengthFt: number,
  rotationDeg: number,
  yardWidthFt: number,
  yardHeightFt: number,
): { xFt: number; yFt: number } {
  const aabb = rotatedAabbSize(widthFt, lengthFt, rotationDeg);
  const center = unrotatedCenter(xFt, yFt, widthFt, lengthFt);
  const halfW = aabb.widthFt / 2;
  const halfL = aabb.lengthFt / 2;
  const minCenterX = Math.min(halfW, yardWidthFt / 2);
  const maxCenterX = Math.max(yardWidthFt - halfW, yardWidthFt / 2);
  const minCenterY = Math.min(halfL, yardHeightFt / 2);
  const maxCenterY = Math.max(yardHeightFt - halfL, yardHeightFt / 2);
  const nextCenterX = Math.min(Math.max(center.x, minCenterX), maxCenterX);
  const nextCenterY = Math.min(Math.max(center.y, minCenterY), maxCenterY);
  return {
    xFt: nextCenterX - widthFt / 2,
    yFt: nextCenterY - lengthFt / 2,
  };
}

/** Angle in SVG space: 0° is up, clockwise positive. */
export function pointerAngleDeg(pointer: Point2, center: Point2): number {
  const dx = pointer.x - center.x;
  const dy = pointer.y - center.y;
  const radians = Math.atan2(dx, -dy);
  return normalizeDegrees((radians * 180) / Math.PI);
}

export function canvasPaddingFt(widthFt: number, heightFt: number): number {
  const diagonal = Math.hypot(widthFt, heightFt);
  const needed = (diagonal - Math.min(widthFt, heightFt)) / 2 + 6;
  return Math.max(10, needed);
}

export function screenDragToLocalFeet(
  screenDx: number,
  screenDy: number,
  canvasRotationDeg: number,
  feetPerPixel: number,
): Point2 {
  const unrotated = inverseRotateDelta(screenDx, screenDy, canvasRotationDeg);
  return {
    x: unrotated.x * feetPerPixel,
    y: -unrotated.y * feetPerPixel,
  };
}

export function localFeetToSvg(
  point: Point2,
  heightFt: number,
  padFt: number,
): Point2 {
  return {
    x: point.x + padFt,
    y: heightFt - point.y + padFt,
  };
}

export function svgToLocalFeet(
  point: Point2,
  heightFt: number,
  padFt: number,
): Point2 {
  return {
    x: point.x - padFt,
    y: heightFt - (point.y - padFt),
  };
}

export function svgPointToLocalFeet(
  svgPoint: Point2,
  canvasCenter: Point2,
  canvasRotationDeg: number,
  heightFt: number,
  padFt: number,
): Point2 {
  const unrotated = inverseRotatePoint(
    svgPoint,
    canvasCenter,
    canvasRotationDeg,
  );
  return svgToLocalFeet(unrotated, heightFt, padFt);
}

export type SvgViewBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Bounds2 = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export function boundsOfPoints(points: Point2[]): Bounds2 | null {
  if (points.length === 0) {
    return null;
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX, minY, maxX, maxY };
}

export function rotatedBounds(
  points: Point2[],
  origin: Point2,
  degreesClockwise: number,
): Bounds2 | null {
  return boundsOfPoints(
    points.map((point) => rotatePoint(point, origin, degreesClockwise)),
  );
}

/** Tight padding so a fitted yard still clears edge labels after rotation. */
export function fitPaddingFt(widthFt: number, heightFt: number): number {
  const span = Math.max(widthFt, heightFt, 1);
  return Math.max(7, Math.min(14, span * 0.09));
}

export function fitViewBoxToBounds(options: {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  pad: number;
  containerWidth?: number;
  containerHeight?: number;
  zoom?: number;
}): SvgViewBox {
  const zoom = Math.max(options.zoom ?? 1, 0.25);
  const pad = Math.max(0, options.pad);
  let width = Math.max(1, options.maxX - options.minX) + pad * 2;
  let height = Math.max(1, options.maxY - options.minY) + pad * 2;
  const cx = (options.minX + options.maxX) / 2;
  const cy = (options.minY + options.maxY) / 2;

  const containerWidth = options.containerWidth ?? 0;
  const containerHeight = options.containerHeight ?? 0;
  if (containerWidth > 0 && containerHeight > 0) {
    const containerAspect = containerWidth / containerHeight;
    const boxAspect = width / height;
    if (boxAspect > containerAspect) {
      height = width / containerAspect;
    } else {
      width = height * containerAspect;
    }
  }

  width /= zoom;
  height /= zoom;
  return {
    x: cx - width / 2,
    y: cy - height / 2,
    width,
    height,
  };
}

export function fitRotatedYardViewBox(options: {
  points: Point2[];
  origin: Point2;
  rotationDeg: number;
  pad: number;
  containerWidth?: number;
  containerHeight?: number;
  zoom?: number;
  fallback?: Bounds2;
}): SvgViewBox {
  const bounds =
    rotatedBounds(options.points, options.origin, options.rotationDeg) ??
    options.fallback ?? { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  return fitViewBoxToBounds({
    ...bounds,
    pad: options.pad,
    containerWidth: options.containerWidth,
    containerHeight: options.containerHeight,
    zoom: options.zoom,
  });
}

export function rotationTargetName(
  selectedLabel: string | null | undefined,
): string {
  const trimmed = selectedLabel?.trim();
  return trimmed ? trimmed.toUpperCase() : "WHOLE YARD";
}

export function formatRotationControlLabel(
  selectedLabel: string | null | undefined,
  degrees: number,
): string {
  return `ROTATE · ${rotationTargetName(selectedLabel)} · ${Math.round(normalizeDegrees(degrees))}°`;
}

export function activeRotationDegrees(
  selectedRotationDeg: number | null | undefined,
  canvasRotationDeg: number,
): number {
  if (selectedRotationDeg == null || !Number.isFinite(selectedRotationDeg)) {
    return normalizeDegrees(canvasRotationDeg);
  }
  return normalizeDegrees(selectedRotationDeg);
}
