import {
  cropLabelFontPx,
  formatPlantedCropLabel,
  isPlantableKind,
  plantedCrops,
  type CropKey,
} from "./yard-crops";
import type { ExclusionKind, YardElement } from "./yard-model";
import type { LocalPoint } from "./yard-math";
import {
  inverseRotatePoint,
  rotatePoint,
  rotatedCorners,
  unrotatedCenter,
} from "./yard-rotation";

export type Camera = {
  x: number;
  y: number;
  zoom: number;
  rotationDeg?: number;
};

function cameraRotationDeg(camera: Camera): number {
  return camera.rotationDeg ?? 0;
}

function canvasCenter(width: number, height: number): LocalPoint {
  return { x: width / 2, y: height / 2 };
}

export function worldToScreen(
  point: LocalPoint,
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
): LocalPoint {
  const scale = pxPerFt * camera.zoom;
  const unrotated = {
    x: (point.x - camera.x) * scale + width / 2,
    y: height / 2 - (point.y - camera.y) * scale,
  };
  return rotatePoint(unrotated, canvasCenter(width, height), cameraRotationDeg(camera));
}

export function screenToWorld(
  point: LocalPoint,
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
): LocalPoint {
  const scale = pxPerFt * camera.zoom || 1;
  const unrotated = inverseRotatePoint(
    point,
    canvasCenter(width, height),
    cameraRotationDeg(camera),
  );
  return {
    x: (unrotated.x - width / 2) / scale + camera.x,
    y: camera.y - (unrotated.y - height / 2) / scale,
  };
}

export function fitCamera(
  outer: LocalPoint[],
  width: number,
  height: number,
  pxPerFt: number,
  rotationDeg = 0,
): Camera {
  if (outer.length === 0 || width <= 0 || height <= 0) {
    return { x: 0, y: 0, zoom: 1, rotationDeg };
  }
  const xs = outer.map((point) => point.x);
  const ys = outer.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const origin = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const rotatedScreen = outer.map((point) => {
    const unrotated = {
      x: (point.x - origin.x) * pxPerFt,
      y: -(point.y - origin.y) * pxPerFt,
    };
    return rotatePoint(unrotated, { x: 0, y: 0 }, rotationDeg);
  });
  const rotXs = rotatedScreen.map((point) => point.x);
  const rotYs = rotatedScreen.map((point) => point.y);
  const yardW = Math.max(8 * pxPerFt, Math.max(...rotXs) - Math.min(...rotXs));
  const yardH = Math.max(8 * pxPerFt, Math.max(...rotYs) - Math.min(...rotYs));
  const zoom = Math.min((width * 0.86) / yardW, (height * 0.78) / yardH);
  return {
    x: origin.x,
    y: origin.y,
    zoom: Math.max(0.25, Math.min(4.5, zoom)),
    rotationDeg,
  };
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  points: LocalPoint[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
) {
  if (points.length === 0) {
    return;
  }
  const first = worldToScreen(points[0], camera, width, height, pxPerFt);
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < points.length; i += 1) {
    const next = worldToScreen(points[i], camera, width, height, pxPerFt);
    ctx.lineTo(next.x, next.y);
  }
  ctx.closePath();
}

function hashNoise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function drawGrass(
  ctx: CanvasRenderingContext2D,
  outer: LocalPoint[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
) {
  ctx.save();
  drawPolygon(ctx, outer, camera, width, height, pxPerFt);
  ctx.clip();
  ctx.fillStyle = "#5d684c";
  ctx.fillRect(0, 0, width, height);

  const scale = pxPerFt * camera.zoom;
  const step = Math.max(6, scale * 1.4);
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const n = hashNoise(x * 0.07, y * 0.07);
      ctx.fillStyle = n > 0.55 ? "#6a7656" : n > 0.3 ? "#556244" : "#62704f";
      ctx.fillRect(x, y, step + 1, step + 1);
    }
  }
  ctx.restore();
}

export function drawFence(
  ctx: CanvasRenderingContext2D,
  outer: LocalPoint[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
) {
  ctx.save();
  drawPolygon(ctx, outer, camera, width, height, pxPerFt);
  ctx.strokeStyle = "#6b4a28";
  ctx.lineWidth = Math.max(4, pxPerFt * camera.zoom * 0.55);
  ctx.stroke();
  ctx.strokeStyle = "#c4a36a";
  ctx.lineWidth = Math.max(1.5, pxPerFt * camera.zoom * 0.18);
  ctx.stroke();
  ctx.restore();
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  outer: LocalPoint[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
  majorEvery = 2,
) {
  if (outer.length < 3) {
    return;
  }
  const xs = outer.map((point) => point.x);
  const ys = outer.map((point) => point.y);
  const minX = Math.floor(Math.min(...xs));
  const maxX = Math.ceil(Math.max(...xs));
  const minY = Math.floor(Math.min(...ys));
  const maxY = Math.ceil(Math.max(...ys));
  ctx.save();
  drawPolygon(ctx, outer, camera, width, height, pxPerFt);
  ctx.clip();
  for (let x = minX; x <= maxX; x += 1) {
    const a = worldToScreen({ x, y: minY }, camera, width, height, pxPerFt);
    const b = worldToScreen({ x, y: maxY }, camera, width, height, pxPerFt);
    ctx.strokeStyle = x % majorEvery === 0 ? "rgba(246,248,242,0.22)" : "rgba(246,248,242,0.1)";
    ctx.lineWidth = x % majorEvery === 0 ? 1.2 : 0.7;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let y = minY; y <= maxY; y += 1) {
    const a = worldToScreen({ x: minX, y }, camera, width, height, pxPerFt);
    const b = worldToScreen({ x: maxX, y }, camera, width, height, pxPerFt);
    ctx.strokeStyle = y % majorEvery === 0 ? "rgba(246,248,242,0.22)" : "rgba(246,248,242,0.1)";
    ctx.lineWidth = y % majorEvery === 0 ? 1.2 : 0.7;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function fillPoly(
  ctx: CanvasRenderingContext2D,
  points: LocalPoint[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
  fill: string,
  stroke?: string,
) {
  drawPolygon(ctx, points, camera, width, height, pxPerFt);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function drawExclusion(
  ctx: CanvasRenderingContext2D,
  kind: ExclusionKind,
  points: LocalPoint[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
) {
  if (points.length < 3) {
    return;
  }
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  if (kind === "house") {
    fillPoly(ctx, points, camera, width, height, pxPerFt, "#6a4a32", "#3d2a1c");
    ctx.shadowColor = "transparent";
    drawPolygon(ctx, points, camera, width, height, pxPerFt);
    ctx.clip();
    const xs = points.map((p) => worldToScreen(p, camera, width, height, pxPerFt).x);
    const ys = points.map((p) => worldToScreen(p, camera, width, height, pxPerFt).y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    ctx.fillStyle = "#7a5538";
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
    ctx.strokeStyle = "rgba(40,24,14,0.45)";
    ctx.lineWidth = 1;
    for (let y = minY; y < maxY; y += 6) {
      ctx.beginPath();
      ctx.moveTo(minX, y);
      ctx.lineTo(maxX, y + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "#d7c09a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo((minX + maxX) / 2, minY + 4);
    ctx.lineTo((minX + maxX) / 2, maxY - 4);
    ctx.stroke();
  } else if (kind === "shed") {
    fillPoly(ctx, points, camera, width, height, pxPerFt, "#6e5134", "#3d2a1c");
    ctx.shadowColor = "transparent";
    drawPolygon(ctx, points, camera, width, height, pxPerFt);
    ctx.clip();
    const screen = points.map((p) => worldToScreen(p, camera, width, height, pxPerFt));
    ctx.strokeStyle = "rgba(30,20,12,0.4)";
    for (let i = 0; i < screen.length; i += 1) {
      ctx.beginPath();
      ctx.moveTo(screen[i].x, screen[i].y);
      ctx.lineTo(screen[(i + 2) % screen.length]?.x ?? screen[i].x, screen[(i + 2) % screen.length]?.y ?? screen[i].y);
      ctx.stroke();
    }
  } else {
    const fill = kind === "driveway" ? "#8a8172" : "#9a8b74";
    fillPoly(ctx, points, camera, width, height, pxPerFt, fill, "#5c564c");
    ctx.shadowColor = "transparent";
    drawPolygon(ctx, points, camera, width, height, pxPerFt);
    ctx.clip();
    const screen = points.map((p) => worldToScreen(p, camera, width, height, pxPerFt));
    const minX = Math.min(...screen.map((p) => p.x));
    const maxX = Math.max(...screen.map((p) => p.x));
    const minY = Math.min(...screen.map((p) => p.y));
    const maxY = Math.max(...screen.map((p) => p.y));
    ctx.fillStyle = "rgba(50,46,40,0.28)";
    for (let y = minY; y < maxY; y += 7) {
      for (let x = minX; x < maxX; x += 7) {
        if (hashNoise(x, y) > 0.5) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
  }
  ctx.restore();
}

function withElementTransform(
  ctx: CanvasRenderingContext2D,
  element: YardElement,
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
  draw: (w: number, h: number) => void,
) {
  const center = unrotatedCenter(
    element.xFt,
    element.yFt,
    element.widthFt,
    element.lengthFt,
  );
  const screen = worldToScreen(center, camera, width, height, pxPerFt);
  const scale = pxPerFt * camera.zoom;
  ctx.save();
  ctx.translate(screen.x, screen.y);
  ctx.rotate(
    ((cameraRotationDeg(camera) + element.rotationDeg) * Math.PI) / 180,
  );
  draw(element.widthFt * scale, element.lengthFt * scale);
  ctx.restore();
}

export function safeRoundRectRadius(w: number, h: number, r: number): number {
  if (!(w > 0) || !(h > 0) || !(r > 0)) {
    return 0;
  }
  return Math.max(0, Math.min(r, w / 2, h / 2));
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  if (!(w > 0) || !(h > 0)) {
    return;
  }
  const radius = safeRoundRectRadius(w, h, r);
  ctx.beginPath();
  if (radius <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCropLabelPill(
  ctx: CanvasRenderingContext2D,
  crops: CropKey[],
  screen: LocalPoint,
  zoom: number,
  placed: LabelBox[],
) {
  const label = formatPlantedCropLabel(crops);
  if (!label) {
    return;
  }
  const fontPx = cropLabelFontPx(zoom);
  ctx.save();
  ctx.font = `700 ${fontPx}px "Source Sans 3", "Segoe UI", sans-serif`;
  ctx.textBaseline = "middle";
  const extra = label.extraCount > 0 ? ` +${label.extraCount}` : "";
  const text = `${label.text}${extra}`;
  const textWidth = ctx.measureText(text).width;
  const dot = Math.max(7, fontPx * 0.48);
  const padX = 8;
  const padY = 5;
  const gap = 5;
  const dotsWidth = label.accents.length * dot + Math.max(0, label.accents.length - 1) * 3;
  const pillW = padX * 2 + dotsWidth + gap + textWidth;
  const pillH = fontPx + padY * 2;
  const x = screen.x - pillW / 2;
  let y = screen.y - pillH / 2;
  let guard = 0;
  while (placed.some((box) => boxesOverlap(box, { x, y, w: pillW, h: pillH })) && guard < 8) {
    y += pillH + 4;
    guard += 1;
  }
  placed.push({ x, y, w: pillW, h: pillH });
  const cy = y + pillH / 2;
  roundRect(ctx, x, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = "rgba(23, 22, 20, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(246, 248, 242, 0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();
  label.accents.forEach((accent, index) => {
    ctx.beginPath();
    ctx.fillStyle = accent;
    ctx.arc(x + padX + dot / 2 + index * (dot + 3), cy, dot / 2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#f6f8f2";
  ctx.fillText(text, x + padX + dotsWidth + gap, cy + 0.5);
  ctx.restore();
}

export function drawPlantedCropLabels(
  ctx: CanvasRenderingContext2D,
  elements: YardElement[],
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
) {
  const placed: LabelBox[] = [];
  elements.forEach((element) => {
    if (!isPlantableKind(element.kind)) {
      return;
    }
    const crops = plantedCrops(element.crops, element.crop);
    if (crops.length === 0) {
      return;
    }
    const center = unrotatedCenter(
      element.xFt,
      element.yFt,
      element.widthFt,
      element.lengthFt,
    );
    const screen = worldToScreen(center, camera, width, height, pxPerFt);
    const bedPx = Math.max(element.widthFt, element.lengthFt) * pxPerFt * camera.zoom;
    const labelScreen =
      bedPx < 42
        ? { x: screen.x, y: screen.y - Math.max(14, bedPx / 2 + 12) }
        : screen;
    drawCropLabelPill(ctx, crops, labelScreen, camera.zoom, placed);
  });
}

type LabelBox = { x: number; y: number; w: number; h: number };

function boxesOverlap(a: LabelBox, b: LabelBox): boolean {
  return !(
    a.x + a.w < b.x ||
    b.x + b.w < a.x ||
    a.y + a.h < b.y ||
    b.y + b.h < a.y
  );
}

export function drawElementSprite(
  ctx: CanvasRenderingContext2D,
  element: YardElement,
  camera: Camera,
  width: number,
  height: number,
  pxPerFt: number,
  selected: boolean,
  glow: "none" | "ok" | "bad" = "none",
) {
  withElementTransform(ctx, element, camera, width, height, pxPerFt, (w, h) => {
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    if (glow !== "none") {
      ctx.shadowColor = glow === "ok" ? "rgba(90, 190, 90, 0.95)" : "rgba(210, 70, 50, 0.95)";
      ctx.shadowBlur = 18;
    }

    if (
      element.kind === "raised_bed" ||
      element.kind === "square_bed" ||
      element.kind === "in_ground_row" ||
      element.kind === "garden_plot" ||
      element.kind === "custom"
    ) {
      ctx.fillStyle = "#6b4a28";
      roundRect(ctx, -w / 2, -h / 2, Math.max(w, 8), Math.max(h, 8), 3);
      ctx.fill();
      ctx.strokeStyle = "#c4a36a";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (w > 8 && h > 8) {
        ctx.fillStyle = "#4a3420";
        roundRect(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(90, 70, 40, 0.7)";
        ctx.lineWidth = 1;
        const rows = Math.max(2, Math.round(element.lengthFt / 2));
        for (let i = 1; i < rows; i += 1) {
          const y = -h / 2 + (h * i) / rows;
          ctx.beginPath();
          ctx.moveTo(-w / 2 + 5, y);
          ctx.lineTo(w / 2 - 5, y);
          ctx.stroke();
        }
      }
    } else if (element.kind === "chicken_coop") {
      ctx.fillStyle = "#7a8a4e";
      roundRect(ctx, -w / 2, -h / 2, w, h, 3);
      ctx.fill();
      if (w > 8 && h > 12) {
        ctx.fillStyle = "#6a4a32";
        roundRect(ctx, -w / 2 + 3, -h / 2 + 3, w * 0.55, h - 6, 2);
        ctx.fill();
        ctx.strokeStyle = "#d7c09a";
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 3 + w * 0.27, -h / 2 + 5);
        ctx.lineTo(-w / 2 + 3 + w * 0.27, h / 2 - 5);
        ctx.stroke();
        ctx.strokeStyle = "#c4a36a";
        ctx.strokeRect(-w / 2 + w * 0.58, -h / 2 + 6, w * 0.34, Math.max(1, h - 12));
      }
    } else if (element.kind === "greenhouse") {
      ctx.fillStyle = "rgba(170, 210, 190, 0.55)";
      roundRect(ctx, -w / 2, -h / 2, w, h, 3);
      ctx.fill();
      ctx.strokeStyle = "#d7e6dc";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(0, h / 2);
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
    } else if (element.kind === "fruit_tree") {
      ctx.fillStyle = "#5a3b22";
      ctx.fillRect(-Math.max(2, w * 0.06), -Math.max(2, h * 0.06), Math.max(4, w * 0.12), Math.max(4, h * 0.12));
      ctx.fillStyle = "#3f6a38";
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5d8a48";
      ctx.beginPath();
      ctx.arc(-w * 0.12, -h * 0.08, Math.min(w, h) * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (element.kind === "herb_spiral") {
      ctx.strokeStyle = "#8a8172";
      ctx.lineWidth = Math.max(3, Math.min(w, h) * 0.08);
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 4; t += 0.15) {
        const r = (Math.min(w, h) * 0.08) + t * Math.min(w, h) * 0.035;
        const x = Math.cos(t) * r;
        const y = Math.sin(t) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (element.kind === "compost") {
      ctx.fillStyle = "#5a4030";
      roundRect(ctx, -w / 2, -h / 2, w, h, 2);
      ctx.fill();
      ctx.strokeStyle = "#c4a36a";
      ctx.lineWidth = 1.5;
      for (let i = 1; i < 4; i += 1) {
        const y = -h / 2 + (h * i) / 4;
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 2, y);
        ctx.lineTo(w / 2 - 2, y);
        ctx.stroke();
      }
    } else if (element.kind === "rain_barrel") {
      ctx.fillStyle = "#3f5a62";
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#9bb0b6";
      ctx.lineWidth = 1.4;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, i * h * 0.12, w * 0.42, h * 0.12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#727b65";
      roundRect(ctx, -w / 2, -h / 2, w, h, 3);
      ctx.fill();
    }

    ctx.shadowColor = "transparent";
    if (selected) {
      ctx.strokeStyle = "#f6f8f2";
      ctx.lineWidth = 2;
      ctx.strokeRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
    }
  });
}

export function screenPanToCameraDelta(
  screenDx: number,
  screenDy: number,
  camera: Camera,
  pxPerFt: number,
): LocalPoint {
  const scale = pxPerFt * camera.zoom || 1;
  const unrotated = inverseRotatePoint(
    { x: screenDx, y: screenDy },
    { x: 0, y: 0 },
    cameraRotationDeg(camera),
  );
  return {
    x: -unrotated.x / scale,
    y: unrotated.y / scale,
  };
}

export type FarmSimScene = {
  outer: LocalPoint[];
  exclusions: Array<{ kind: ExclusionKind; localPoints: LocalPoint[] }>;
  elements: YardElement[];
  camera: Camera;
  width: number;
  height: number;
  pxPerFt: number;
  selectedId?: string | null;
  ghost?: YardElement | null;
  dragging?: boolean;
  moveFits?: boolean | null;
  ghostFits?: boolean | null;
};

export function drawFarmSimScene(
  ctx: CanvasRenderingContext2D,
  scene: FarmSimScene,
) {
  const {
    outer,
    exclusions,
    elements,
    camera,
    width,
    height,
    pxPerFt,
    selectedId = null,
    ghost = null,
    dragging = false,
    moveFits = null,
    ghostFits = null,
  } = scene;

  ctx.fillStyle = "#171614";
  ctx.fillRect(0, 0, width, height);
  drawGrass(ctx, outer, camera, width, height, pxPerFt);
  if (dragging) {
    drawGrid(ctx, outer, camera, width, height, pxPerFt);
  }
  drawFence(ctx, outer, camera, width, height, pxPerFt);
  exclusions.forEach((zone) => {
    drawExclusion(ctx, zone.kind, zone.localPoints, camera, width, height, pxPerFt);
  });
  elements.forEach((element) => {
    if (ghost && element.id === ghost.id) {
      return;
    }
    const moving = dragging && element.id === selectedId;
    drawElementSprite(
      ctx,
      element,
      camera,
      width,
      height,
      pxPerFt,
      element.id === selectedId,
      moving ? (moveFits ? "ok" : "bad") : "none",
    );
  });
  if (ghost) {
    drawElementSprite(
      ctx,
      ghost,
      camera,
      width,
      height,
      pxPerFt,
      true,
      ghostFits ? "ok" : "bad",
    );
  }
  const labeled = ghost
    ? [...elements.filter((item) => item.id !== ghost.id), ghost]
    : elements;
  drawPlantedCropLabels(ctx, labeled, camera, width, height, pxPerFt);
}

export function hitElement(
  world: LocalPoint,
  element: YardElement,
): boolean {
  const corners = rotatedCorners(
    element.xFt,
    element.yFt,
    element.widthFt,
    element.lengthFt,
    element.rotationDeg,
  );
  let inside = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i, i += 1) {
    const a = corners[i];
    const b = corners[j];
    const intersects =
      a.y > world.y !== b.y > world.y &&
      world.x < ((b.x - a.x) * (world.y - a.y)) / (b.y - a.y + 0) + a.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}
