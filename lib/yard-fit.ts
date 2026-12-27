import type { LocalPoint } from "./yard-math";
import { rotatedCorners } from "./yard-rotation";

export type FitElement = {
  xFt: number;
  yFt: number;
  widthFt: number;
  lengthFt: number;
  rotationDeg: number;
};

const EPS = 1e-6;

export function pointInPolygon(point: LocalPoint, polygon: LocalPoint[]): boolean {
  if (polygon.length < 3) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y + 0) + a.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

function orient(a: LocalPoint, b: LocalPoint, c: LocalPoint): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(a: LocalPoint, b: LocalPoint, p: LocalPoint): boolean {
  return (
    Math.min(a.x, b.x) - EPS <= p.x &&
    p.x <= Math.max(a.x, b.x) + EPS &&
    Math.min(a.y, b.y) - EPS <= p.y &&
    p.y <= Math.max(a.y, b.y) + EPS
  );
}

export function segmentsIntersect(
  a1: LocalPoint,
  a2: LocalPoint,
  b1: LocalPoint,
  b2: LocalPoint,
): boolean {
  const o1 = orient(a1, a2, b1);
  const o2 = orient(a1, a2, b2);
  const o3 = orient(b1, b2, a1);
  const o4 = orient(b1, b2, a2);

  if (o1 * o2 < 0 && o3 * o4 < 0) {
    return true;
  }
  if (Math.abs(o1) <= EPS && onSegment(a1, a2, b1)) return true;
  if (Math.abs(o2) <= EPS && onSegment(a1, a2, b2)) return true;
  if (Math.abs(o3) <= EPS && onSegment(b1, b2, a1)) return true;
  if (Math.abs(o4) <= EPS && onSegment(b1, b2, a2)) return true;
  return false;
}

export function polygonsOverlap(a: LocalPoint[], b: LocalPoint[]): boolean {
  if (a.length < 3 || b.length < 3) {
    return false;
  }
  if (a.some((point) => pointInPolygon(point, b))) {
    return true;
  }
  if (b.some((point) => pointInPolygon(point, a))) {
    return true;
  }
  for (let i = 0; i < a.length; i += 1) {
    const a1 = a[i];
    const a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j += 1) {
      const b1 = b[j];
      const b2 = b[(j + 1) % b.length];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

export function elementPolygon(element: FitElement): LocalPoint[] {
  return rotatedCorners(
    element.xFt,
    element.yFt,
    element.widthFt,
    element.lengthFt,
    element.rotationDeg,
  );
}

export function elementFitsYard(
  element: FitElement,
  outer: LocalPoint[],
  exclusions: LocalPoint[][],
): boolean {
  if (outer.length < 3) {
    return false;
  }
  const corners = elementPolygon(element);
  if (!corners.every((corner) => pointInPolygon(corner, outer))) {
    return false;
  }
  const center = {
    x: corners.reduce((sum, point) => sum + point.x, 0) / corners.length,
    y: corners.reduce((sum, point) => sum + point.y, 0) / corners.length,
  };
  if (!pointInPolygon(center, outer)) {
    return false;
  }
  for (let i = 0; i < corners.length; i += 1) {
    const a1 = corners[i];
    const a2 = corners[(i + 1) % corners.length];
    for (let j = 0; j < outer.length; j += 1) {
      const b1 = outer[j];
      const b2 = outer[(j + 1) % outer.length];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        const mid = { x: (a1.x + a2.x) / 2, y: (a1.y + a2.y) / 2 };
        if (!pointInPolygon(mid, outer) && !onOuterEdge(mid, outer)) {
          return false;
        }
      }
    }
  }
  return exclusions.every((zone) => zone.length < 3 || !polygonsOverlap(corners, zone));
}

function onOuterEdge(point: LocalPoint, outer: LocalPoint[]): boolean {
  for (let i = 0; i < outer.length; i += 1) {
    const a = outer[i];
    const b = outer[(i + 1) % outer.length];
    if (Math.abs(orient(a, b, point)) <= 0.05 && onSegment(a, b, point)) {
      return true;
    }
  }
  return false;
}

export function snapFeet(value: number, gridFt = 1): number {
  if (!Number.isFinite(value) || gridFt <= 0) {
    return 0;
  }
  return Math.round(value / gridFt) * gridFt;
}

export function findOpenPlacement(
  widthFt: number,
  lengthFt: number,
  outer: LocalPoint[],
  exclusions: LocalPoint[][],
  preferred: LocalPoint,
): { xFt: number; yFt: number } | null {
  if (outer.length < 3) {
    return null;
  }
  const xs = outer.map((point) => point.x);
  const ys = outer.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const startX = snapFeet(preferred.x - widthFt / 2);
  const startY = snapFeet(preferred.y - lengthFt / 2);
  const candidates: Array<{ xFt: number; yFt: number; dist: number }> = [];

  for (let y = Math.floor(minY); y <= Math.ceil(maxY) - lengthFt; y += 1) {
    for (let x = Math.floor(minX); x <= Math.ceil(maxX) - widthFt; x += 1) {
      const candidate = {
        xFt: x,
        yFt: y,
        widthFt,
        lengthFt,
        rotationDeg: 0,
      };
      if (!elementFitsYard(candidate, outer, exclusions)) {
        continue;
      }
      const cx = x + widthFt / 2;
      const cy = y + lengthFt / 2;
      let clearance = 40;
      for (const zone of exclusions) {
        if (zone.length === 0) continue;
        const zx = zone.reduce((sum, point) => sum + point.x, 0) / zone.length;
        const zy = zone.reduce((sum, point) => sum + point.y, 0) / zone.length;
        clearance = Math.min(clearance, Math.hypot(cx - zx, cy - zy));
      }
      candidates.push({
        xFt: x,
        yFt: y,
        dist: Math.hypot(x - startX, y - startY) - clearance * 0.35,
      });
    }
  }

  candidates.sort((a, b) => a.dist - b.dist);
  const best = candidates[0];
  return best ? { xFt: best.xFt, yFt: best.yFt } : null;
}
