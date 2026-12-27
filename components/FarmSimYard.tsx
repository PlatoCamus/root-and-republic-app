"use client";

import {
  PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { CropIcon } from "@/components/CropIcon";
import { YardJoystick } from "@/components/YardJoystick";
import {
  drawFarmSimScene,
  fitCamera,
  hitElement,
  screenPanToCameraDelta,
  screenToWorld,
  type Camera,
} from "@/lib/farm-sim-draw";
import { joystickYardDeltaForFrame } from "@/lib/farm-sim-joystick";
import {
  BUILD_TRAY_DEFAULT_OPEN,
  ROTATE_YARD_DEFAULT_OPEN,
  defaultPlantCropTab,
  farmSimRotationDegrees,
  farmSimRotationLabel,
  farmSimRotationTarget,
  plantPickerCrops,
} from "@/lib/farm-sim-ui";
import { getGrowCard } from "@/lib/farming";
import {
  fetchPlannedCropSlugs,
  postPlannedCrops,
} from "@/lib/planned-crops-client";
import {
  bedIsOnCalendar,
  calendarActionLabel,
  cropNamesForSlugs,
  formatAddedToCalendarNote,
  growCardSlugsForBed,
} from "@/lib/yard-calendar";
import {
  growCardSlugForCrop,
  isPlantableKind,
  suggestedCropLabel,
  type CropKey,
  type PlantCropTab,
} from "@/lib/yard-crops";
import { elementFitsYard, elementPolygon, findOpenPlacement, snapFeet } from "@/lib/yard-fit";
import {
  computeExclusionSummary,
  projectPolygonsToLocalFeet,
  type LatLng,
  type LocalPoint,
} from "@/lib/yard-math";
import {
  FARM_SIM_TRAY,
  type YardElement,
  type YardExclusion,
} from "@/lib/yard-model";
import { LAYOUT_VERSION, normalizeDegrees } from "@/lib/yard-rotation";

type FarmSimYardProps = {
  points: LatLng[];
  exclusions: YardExclusion[];
  elements: YardElement[];
  canvasRotationDeg: number;
  selectedId: string | null;
  saving: boolean;
  savedMessage: string;
  onSelect: (id: string | null) => void;
  onChangeElements: (elements: YardElement[]) => void;
  onChangeCanvasRotation: (degrees: number) => void;
  onSave: () => void;
  onEditBoundaries: () => void;
  onExit: () => void;
};

type DragState =
  | { mode: "pan"; lastX: number; lastY: number; moved: boolean; hitId: string | null }
  | {
      mode: "tray";
      kind: YardElement["kind"];
      label: string;
      widthFt: number;
      lengthFt: number;
    }
  | { mode: "pinch"; startDist: number; startZoom: number };

type LivePose = { id: string; xFt: number; yFt: number };

const PX_PER_FT = 7;

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `el-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

function compactSqFt(squareFeet: number): string {
  return Math.max(0, Math.round(squareFeet)).toLocaleString("en-US");
}

function pointerDistance(
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function FarmSimYard({
  points,
  exclusions,
  elements,
  canvasRotationDeg,
  selectedId,
  saving,
  savedMessage,
  onSelect,
  onChangeElements,
  onChangeCanvasRotation,
  onSave,
  onEditBoundaries,
  onExit,
}: FarmSimYardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<Camera>({
    x: 40,
    y: 40,
    zoom: 1,
    rotationDeg: canvasRotationDeg,
  });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const inertiaRef = useRef({ vx: 0, vy: 0 });
  const ghostRef = useRef<YardElement | null>(null);
  const draggingRef = useRef(false);
  const livePoseRef = useRef<LivePose | null>(null);
  const joystickStickRef = useRef({ dx: 0, dy: 0, active: false });
  const joystickClockRef = useRef(0);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hudHeight, setHudHeight] = useState(128);
  const [plantOpen, setPlantOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [trayOpen, setTrayOpen] = useState(BUILD_TRAY_DEFAULT_OPEN);
  const [rotateYardOpen, setRotateYardOpen] = useState(ROTATE_YARD_DEFAULT_OPEN);
  const [plantTab, setPlantTab] = useState<PlantCropTab>(defaultPlantCropTab());
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [calendarNote, setCalendarNote] = useState("");
  const [plannedSlugs, setPlannedSlugs] = useState<string[]>([]);
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [placeNote, setPlaceNote] = useState("");
  const [, setTick] = useState(0);

  const projection = useMemo(
    () => projectPolygonsToLocalFeet(points, exclusions),
    [points, exclusions],
  );
  const summary = useMemo(
    () => computeExclusionSummary(points, exclusions),
    [points, exclusions],
  );
  const selected = elements.find((element) => element.id === selectedId) ?? null;
  const selectedCalendarSlugs = selected ? growCardSlugsForBed(selected) : [];
  const selectedOnCalendar = bedIsOnCalendar(selectedCalendarSlugs, plannedSlugs);
  const exclusionPolys = projection.exclusions.map((zone) => zone.localPoints);
  const elementsRef = useRef(elements);
  const selectedIdRef = useRef(selectedId);
  const canvasRotationRef = useRef(canvasRotationDeg);
  const exclusionPolysRef = useRef(exclusionPolys);
  const projectionRef = useRef(projection);
  const onChangeElementsRef = useRef(onChangeElements);
  elementsRef.current = elements;
  selectedIdRef.current = selectedId;
  canvasRotationRef.current = canvasRotationDeg;
  exclusionPolysRef.current = exclusionPolys;
  projectionRef.current = projection;
  onChangeElementsRef.current = onChangeElements;
  function blockersFor(ignoreId?: string | null) {
    return [
      ...exclusionPolys,
      ...elements
        .filter((element) => element.id !== ignoreId)
        .map((element) => elementPolygon(element)),
    ];
  }
  const occupiedPolys = blockersFor();
  const rotationLabel = farmSimRotationLabel(selected, canvasRotationDeg);
  const rotationDegrees = farmSimRotationDegrees(selected, canvasRotationDeg);
  const rotationTarget = farmSimRotationTarget(selected);
  const showRotateSlider = Boolean(selected) || rotateYardOpen;

  function resetPointerState() {
    pointersRef.current.clear();
    dragRef.current = null;
    ghostRef.current = null;
    draggingRef.current = Boolean(joystickStickRef.current.active);
    inertiaRef.current = { vx: 0, vy: 0 };
  }

  function elementsForDraw(): YardElement[] {
    const live = livePoseRef.current;
    const current = elementsRef.current;
    if (!live) {
      return current;
    }
    return current.map((element) =>
      element.id === live.id
        ? { ...element, xFt: live.xFt, yFt: live.yFt }
        : element,
    );
  }

  function commitLivePose() {
    const live = livePoseRef.current;
    joystickStickRef.current = { dx: 0, dy: 0, active: false };
    draggingRef.current = false;
    if (!live) {
      return;
    }
    const snapped = {
      id: live.id,
      xFt: snapFeet(live.xFt),
      yFt: snapFeet(live.yFt),
    };
    livePoseRef.current = null;
    onChangeElementsRef.current(
      elementsRef.current.map((element) =>
        element.id === snapped.id
          ? {
              ...element,
              xFt: snapped.xFt,
              yFt: snapped.yFt,
              layoutVersion: LAYOUT_VERSION,
            }
          : element,
      ),
    );
  }

  function applyJoystickFrame(now: number) {
    const stick = joystickStickRef.current;
    const selectedNow = selectedIdRef.current;
    if (!stick.active || !selectedNow) {
      joystickClockRef.current = now;
      return;
    }
    const last = joystickClockRef.current || now;
    const dtSec = Math.max(0, (now - last) / 1000);
    joystickClockRef.current = now;
    const current =
      livePoseRef.current?.id === selectedNow
        ? livePoseRef.current
        : elementsRef.current.find((element) => element.id === selectedNow);
    if (!current) {
      return;
    }
    const live = livePoseRef.current ?? {
      id: selectedNow,
      xFt: current.xFt,
      yFt: current.yFt,
    };
    const delta = joystickYardDeltaForFrame({
      stickDx: stick.dx,
      stickDy: stick.dy,
      canvasRotationDeg: canvasRotationRef.current,
      pxPerFt: PX_PER_FT,
      zoom: cameraRef.current.zoom,
      dtSec,
    });
    livePoseRef.current = {
      id: selectedNow,
      xFt: live.xFt + delta.x,
      yFt: live.yFt + delta.y,
    };
    draggingRef.current = true;
  }

  function persistAfterCommit(action: () => void) {
    flushSync(() => {
      commitLivePose();
    });
    action();
  }

  function fitYard() {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    cameraRef.current = fitCamera(
      projection.outer,
      canvas.clientWidth,
      canvas.clientHeight,
      PX_PER_FT,
      canvasRotationDeg,
    );
    setTick((value) => value + 1);
  }

  useEffect(() => {
    cameraRef.current = {
      ...cameraRef.current,
      rotationDeg: canvasRotationDeg,
    };
  }, [canvasRotationDeg]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) {
      return;
    }
    const update = () => {
      setSize({ width: wrap.clientWidth, height: wrap.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (size.width > 0 && size.height > 0) {
      fitYard();
    }
    // Fit when the yard geometry or viewport first becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, points]);

  useEffect(() => {
    const hud = hudRef.current;
    if (!hud) {
      return;
    }
    const update = () => {
      setHudHeight(hud.clientHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(hud);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setPlantOpen(false);
      setEditOpen(false);
      if (joystickStickRef.current.active || livePoseRef.current) {
        commitLivePose();
      }
    }
    setCalendarNote("");
  }, [selectedId]);

  useEffect(() => {
    let cancelled = false;
    async function loadPlanned() {
      try {
        const slugs = await fetchPlannedCropSlugs();
        if (!cancelled) {
          setPlannedSlugs(slugs);
        }
      } catch {
        // The calendar button stays available if the list cannot load.
      }
    }
    void loadPlanned();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    resetPointerState();
  }, [plantOpen, trayOpen]);

  useEffect(() => {
    return () => {
      commitLivePose();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.width * dpr);
    canvas.height = Math.floor(size.height * dpr);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;

    let frame = 0;
    const render = (now: number) => {
      applyJoystickFrame(now);
      const inertia = inertiaRef.current;
      if (!dragRef.current && (Math.abs(inertia.vx) > 0.05 || Math.abs(inertia.vy) > 0.05)) {
        const delta = screenPanToCameraDelta(
          inertia.vx,
          inertia.vy,
          cameraRef.current,
          PX_PER_FT,
        );
        cameraRef.current = {
          ...cameraRef.current,
          x: cameraRef.current.x + delta.x,
          y: cameraRef.current.y + delta.y,
        };
        inertia.vx *= 0.9;
        inertia.vy *= 0.9;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.width, size.height);

      const camera = {
        ...cameraRef.current,
        rotationDeg: canvasRotationRef.current,
      };
      const ghost = ghostRef.current;
      const drawElements = elementsForDraw();
      const projectionNow = projectionRef.current;
      const polysExcept = (ignoreId?: string | null) => [
        ...exclusionPolysRef.current,
        ...drawElements
          .filter((item) => item.id !== ignoreId)
          .map((item) => elementPolygon(item)),
      ];
      const moving = drawElements.find((element) => element.id === selectedIdRef.current);
      const moveFits =
        draggingRef.current && moving
          ? elementFitsYard(moving, projectionNow.outer, polysExcept(moving.id))
          : null;
      const ghostFits = ghost
        ? elementFitsYard(
            ghost,
            projectionNow.outer,
            polysExcept(null),
          )
        : null;
      try {
        drawFarmSimScene(ctx, {
          outer: projectionNow.outer,
          exclusions: projectionNow.exclusions,
          elements: drawElements,
          camera,
          width: size.width,
          height: size.height,
          pxPerFt: PX_PER_FT,
          selectedId: selectedIdRef.current,
          ghost,
          dragging: draggingRef.current,
          moveFits,
          ghostFits,
        });
      } catch {
        ctx.fillStyle = "#171614";
        ctx.fillRect(0, 0, size.width, size.height);
      }
      frame = window.requestAnimationFrame(render);
    };
    frame = window.requestAnimationFrame(render);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const next = cameraRef.current.zoom * (event.deltaY > 0 ? 0.92 : 1.08);
      cameraRef.current = {
        ...cameraRef.current,
        zoom: Math.max(0.25, Math.min(4.5, next)),
      };
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [size.height, size.width]);

  function canvasPoint(event: { clientX: number; clientY: number }): LocalPoint | null {
    const canvas = canvasRef.current;
    if (!canvas) {
      return null;
    }
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function worldFromClient(event: { clientX: number; clientY: number }): LocalPoint | null {
    const screen = canvasPoint(event);
    const canvas = canvasRef.current;
    if (!screen || !canvas) {
      return null;
    }
    return screenToWorld(
      screen,
      { ...cameraRef.current, rotationDeg: canvasRotationDeg },
      canvas.clientWidth,
      canvas.clientHeight,
      PX_PER_FT,
    );
  }

  function makeElement(
    kind: YardElement["kind"],
    label: string,
    widthFt: number,
    lengthFt: number,
    xFt: number,
    yFt: number,
  ): YardElement {
    return {
      id: newId(),
      label,
      kind,
      xFt,
      yFt,
      widthFt,
      lengthFt,
      rotationDeg: 0,
      crop: "none",
      crops: [],
      layoutVersion: LAYOUT_VERSION,
    };
  }

  function placeAt(world: LocalPoint, draft: Omit<YardElement, "id" | "xFt" | "yFt" | "rotationDeg" | "crop" | "crops" | "layoutVersion">) {
    const preferred = {
      x: snapFeet(world.x - draft.widthFt / 2),
      y: snapFeet(world.y - draft.lengthFt / 2),
    };
    const direct = makeElement(
      draft.kind,
      draft.label,
      draft.widthFt,
      draft.lengthFt,
      preferred.x,
      preferred.y,
    );
    const spot = elementFitsYard(direct, projection.outer, occupiedPolys)
      ? { xFt: preferred.x, yFt: preferred.y }
      : findOpenPlacement(
          draft.widthFt,
          draft.lengthFt,
          projection.outer,
          occupiedPolys,
          world,
        );
    if (!spot) {
      setPlaceNote("No open grass for that piece. Move or delete something first.");
      return false;
    }
    const next = { ...direct, xFt: spot.xFt, yFt: spot.yFt };
    onChangeElements([...elements, next]);
    onSelect(next.id);
    setPlaceNote("");
    setTrayOpen(false);
    return true;
  }

  function dropInViewCenter(preset: (typeof FARM_SIM_TRAY)[number]) {
    placeAt(
      { x: cameraRef.current.x, y: cameraRef.current.y },
      preset,
    );
  }

  function updateElement(id: string, patch: Partial<YardElement>) {
    onChangeElements(
      elements.map((element) =>
        element.id === id
          ? { ...element, ...patch, layoutVersion: LAYOUT_VERSION }
          : element,
      ),
    );
  }

  function setActiveRotation(degrees: number) {
    const next = normalizeDegrees(degrees);
    if (selected) {
      updateElement(selected.id, { rotationDeg: next });
      return;
    }
    onChangeCanvasRotation(next);
  }

  function onCanvasPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const screen = canvasPoint(event);
    if (!screen) {
      return;
    }
    pointersRef.current.set(event.pointerId, screen);
    inertiaRef.current = { vx: 0, vy: 0 };

    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      dragRef.current = {
        mode: "pinch",
        startDist: pointerDistance(pts[0], pts[1]),
        startZoom: cameraRef.current.zoom,
      };
      ghostRef.current = null;
      return;
    }

    const world = worldFromClient(event);
    if (!world) {
      return;
    }
    const hit = [...elementsForDraw()]
      .reverse()
      .find((element) => hitElement(world, element));
    if (hit) {
      onSelect(hit.id);
    }
    dragRef.current = {
      mode: "pan",
      lastX: screen.x,
      lastY: screen.y,
      moved: false,
      hitId: hit?.id ?? null,
    };
  }

  function onCanvasPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const screen = canvasPoint(event);
    if (!screen) {
      return;
    }
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, screen);
    }
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    if (drag.mode === "pinch" && pointersRef.current.size >= 2) {
      const pts = [...pointersRef.current.values()];
      const dist = pointerDistance(pts[0], pts[1]);
      if (drag.startDist > 0) {
        cameraRef.current = {
          ...cameraRef.current,
          zoom: Math.max(0.25, Math.min(4.5, drag.startZoom * (dist / drag.startDist))),
        };
      }
      return;
    }
    if (drag.mode === "pan") {
      const dx = screen.x - drag.lastX;
      const dy = screen.y - drag.lastY;
      const delta = screenPanToCameraDelta(
        dx,
        dy,
        { ...cameraRef.current, rotationDeg: canvasRotationDeg },
        PX_PER_FT,
      );
      cameraRef.current = {
        ...cameraRef.current,
        x: cameraRef.current.x + delta.x,
        y: cameraRef.current.y + delta.y,
      };
      inertiaRef.current = { vx: dx, vy: dy };
      dragRef.current = { ...drag, lastX: screen.x, lastY: screen.y, moved: drag.moved || Math.hypot(dx, dy) > 3 };
    }
  }

  function onCanvasPointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(event.pointerId);
    const drag = dragRef.current;
    if (drag?.mode === "pan" && !drag.moved) {
      onSelect(drag.hitId);
    }
    if (pointersRef.current.size < 2 && drag?.mode === "pinch") {
      dragRef.current = null;
    } else if (pointersRef.current.size === 0) {
      dragRef.current = null;
    }
    if (!joystickStickRef.current.active) {
      draggingRef.current = false;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onTrayPointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    preset: (typeof FARM_SIM_TRAY)[number],
  ) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      mode: "tray",
      kind: preset.kind,
      label: preset.label,
      widthFt: preset.widthFt,
      lengthFt: preset.lengthFt,
    };
    draggingRef.current = true;
  }

  function onTrayPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.mode !== "tray") {
      return;
    }
    const world = worldFromClient(event);
    if (!world) {
      return;
    }
    ghostRef.current = makeElement(
      drag.kind,
      drag.label,
      drag.widthFt,
      drag.lengthFt,
      snapFeet(world.x - drag.widthFt / 2),
      snapFeet(world.y - drag.lengthFt / 2),
    );
  }

  function onTrayPointerUp(
    event: ReactPointerEvent<HTMLButtonElement>,
    preset: (typeof FARM_SIM_TRAY)[number],
  ) {
    const drag = dragRef.current;
    const ghost = ghostRef.current;
    const canvas = canvasRef.current;
    const screen = canvasPoint(event);
    const overCanvas =
      canvas &&
      screen &&
      screen.x >= 0 &&
      screen.y >= 0 &&
      screen.x <= canvas.clientWidth &&
      screen.y <= canvas.clientHeight;

    if (drag?.mode === "tray" && ghost && overCanvas) {
      if (elementFitsYard(ghost, projection.outer, occupiedPolys)) {
        const placed = { ...ghost, id: newId() };
        onChangeElements([...elements, placed]);
        onSelect(placed.id);
        setTrayOpen(false);
      }
    } else if (drag?.mode === "tray") {
      dropInViewCenter(preset);
    }
    dragRef.current = null;
    ghostRef.current = null;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  async function plantCrop(crop: CropKey) {
    if (!selected) {
      return;
    }
    const crops = crop === "none" ? [] : [crop];
    const suggestion = suggestedCropLabel(selected.widthFt, selected.lengthFt, crop);
    updateElement(selected.id, {
      crop,
      crops,
      label: suggestion ?? selected.label,
    });
    const slug = growCardSlugForCrop(crop);
    if (addToCalendar && slug) {
      try {
        const result = await postPlannedCrops([slug]);
        if (result.ok) {
          setPlannedSlugs(result.slugs);
          setCalendarNote(
            formatAddedToCalendarNote([
              getGrowCard(slug)?.commonName ?? slug.replace(/-/g, " "),
            ]),
          );
        } else {
          setCalendarNote(
            result.error || "Could not add that crop to the planting calendar.",
          );
        }
      } catch {
        setCalendarNote("Could not add that crop to the planting calendar.");
      }
    } else if (addToCalendar && crop !== "none") {
      setCalendarNote("Planted on the bed.");
    } else {
      setCalendarNote("");
    }
    setPlantOpen(false);
    resetPointerState();
  }

  async function addSelectedBedToCalendar() {
    if (!selected || selectedCalendarSlugs.length === 0 || selectedOnCalendar) {
      return;
    }
    setCalendarBusy(true);
    try {
      const result = await postPlannedCrops(selectedCalendarSlugs);
      if (!result.ok) {
        setCalendarNote(
          result.error || "Could not add those crops to the planting calendar.",
        );
        return;
      }
      setPlannedSlugs(result.slugs);
      setCalendarNote(
        formatAddedToCalendarNote(cropNamesForSlugs(selectedCalendarSlugs)),
      );
    } catch {
      setCalendarNote("Could not add those crops to the planting calendar.");
    } finally {
      setCalendarBusy(false);
    }
  }

  const pickerCrops = plantPickerCrops(plantTab);

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col bg-header">
      <div className="relative min-h-0 flex-1" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="farm-sim-canvas absolute inset-0 h-full w-full touch-none"
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={onCanvasPointerUp}
          onPointerCancel={onCanvasPointerUp}
        />

        <div className="absolute left-2 top-[max(0.6rem,env(safe-area-inset-top))] z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => persistAfterCommit(onExit)}
            className="min-h-11 min-w-11 rounded-full border border-line bg-slate/95 font-display text-xl text-offwhite"
            aria-label="Exit yard builder"
          >
            ×
          </button>
          <div className="rounded-lg bg-header/80 px-2 py-1 text-[11px] text-offwhite">
            Net {compactSqFt(summary.usableSqFt)} sq ft
          </div>
        </div>
        <div className="absolute right-2 top-[max(0.6rem,env(safe-area-inset-top))] z-10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              cameraRef.current = {
                ...cameraRef.current,
                zoom: Math.min(4.5, cameraRef.current.zoom + 0.25),
              };
            }}
            className="min-h-9 min-w-9 rounded-lg border border-line bg-slate/90 font-display text-sm text-offwhite"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => {
              cameraRef.current = {
                ...cameraRef.current,
                zoom: Math.max(0.25, cameraRef.current.zoom - 0.25),
              };
            }}
            className="min-h-9 min-w-9 rounded-lg border border-line bg-slate/90 font-display text-sm text-offwhite"
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            type="button"
            onClick={fitYard}
            className="min-h-9 rounded-lg border border-line bg-slate/90 px-2 font-display text-[10px] uppercase tracking-[0.08em] text-offwhite"
          >
            Fit Yard
          </button>
          <button
            type="button"
            onClick={onEditBoundaries}
            className="min-h-9 rounded-lg border border-brass bg-slate/90 px-2 font-display text-[10px] uppercase tracking-[0.08em] text-brass"
          >
            Edit Map
          </button>
          <button
            type="button"
            onClick={() => persistAfterCommit(onSave)}
            disabled={saving}
            className="min-h-9 rounded-lg bg-olive px-2 font-display text-[10px] uppercase tracking-[0.08em] text-offwhite disabled:opacity-70"
          >
            {saving ? "Saving" : "Save"}
          </button>
        </div>

        {selected ? (
          <div
            className="absolute right-3 z-20"
            style={{
              bottom: `calc(${hudHeight}px + max(0.6rem, env(safe-area-inset-bottom)) + 12px)`,
            }}
          >
            <YardJoystick
              onDeflect={(dx, dy) => {
                joystickStickRef.current = { dx, dy, active: true };
              }}
              onRelease={() => {
                commitLivePose();
              }}
            />
          </div>
        ) : null}

        <div
          ref={hudRef}
          className="absolute inset-x-2 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-10 space-y-2"
        >
          {selected ? (
            <div className="rounded-2xl border border-line bg-slate/95 p-2 shadow-lg">
              <p className="truncate px-1 text-sm text-offwhite">
                {selected.label}
                <span className="ml-2 text-xs text-muted">
                  {selected.widthFt} × {selected.lengthFt} ft
                </span>
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateElement(selected.id, {
                      rotationDeg: normalizeDegrees(selected.rotationDeg + 90),
                    })
                  }
                  className="min-h-10 rounded-lg border border-line font-display text-[10px] uppercase tracking-[0.08em] text-offwhite"
                >
                  Rotate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlantOpen((open) => !open);
                    setEditOpen(false);
                    setPlantTab(defaultPlantCropTab());
                    setCalendarNote("");
                  }}
                  disabled={!isPlantableKind(selected.kind)}
                  className="min-h-10 rounded-lg border border-line font-display text-[10px] uppercase tracking-[0.08em] text-offwhite disabled:opacity-40"
                >
                  Plant
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditOpen((open) => !open);
                    setPlantOpen(false);
                  }}
                  className="min-h-10 rounded-lg border border-brass font-display text-[10px] uppercase tracking-[0.08em] text-brass"
                >
                  Resize
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeElements(elements.filter((element) => element.id !== selected.id));
                    onSelect(null);
                  }}
                  className="min-h-10 rounded-lg border border-line font-display text-[10px] uppercase tracking-[0.08em] text-offwhite"
                >
                  Delete
                </button>
              </div>
              {selectedCalendarSlugs.length > 0 ? (
                <button
                  type="button"
                  disabled={calendarBusy || selectedOnCalendar}
                  onClick={() => void addSelectedBedToCalendar()}
                  className={`mt-1 min-h-10 w-full rounded-lg font-display text-[10px] uppercase tracking-[0.1em] ${
                    selectedOnCalendar
                      ? "border border-brass bg-olive/40 text-brass"
                      : "bg-olive text-offwhite ring-1 ring-brass"
                  } disabled:opacity-80`}
                >
                  {calendarBusy
                    ? "Adding"
                    : calendarActionLabel(selectedOnCalendar)}
                </button>
              ) : null}
              {calendarNote && !plantOpen ? (
                <p className="mt-1 px-1 text-xs text-muted">{calendarNote}</p>
              ) : null}
              {plantOpen && isPlantableKind(selected.kind) ? (
                <div className="mt-2 max-h-52 overflow-y-auto">
                  <div className="mb-2 grid grid-cols-2 gap-1 rounded-full border border-line bg-recessed p-1">
                    <button
                      type="button"
                      onClick={() => setPlantTab("backyard")}
                      className={`min-h-9 rounded-full font-display text-[10px] uppercase tracking-[0.1em] ${
                        plantTab === "backyard" ? "bg-brass text-charcoal" : "text-muted"
                      }`}
                    >
                      Backyard Crops
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlantTab("apothecary")}
                      className={`min-h-9 rounded-full font-display text-[10px] uppercase tracking-[0.1em] ${
                        plantTab === "apothecary" ? "bg-brass text-charcoal" : "text-muted"
                      }`}
                    >
                      Apothecary Herbs
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {pickerCrops.map((crop) => (
                      <button
                        key={crop.key}
                        type="button"
                        onClick={() => void plantCrop(crop.key)}
                        className={`flex min-h-12 flex-col items-center justify-center rounded-xl px-1 ${
                          selected.crop === crop.key
                            ? "bg-olive ring-1 ring-brass"
                            : "border border-line"
                        }`}
                      >
                        <CropIcon crop={crop.key} size={18} title={crop.label} />
                        <span className="mt-1 text-[10px] text-offwhite">{crop.label}</span>
                      </button>
                    ))}
                  </div>
                  <label className="mt-2 flex items-center gap-2 px-1 text-xs text-offwhite">
                    <input
                      type="checkbox"
                      checked={addToCalendar}
                      onChange={(event) => setAddToCalendar(event.target.checked)}
                    />
                    Add to Planting Calendar
                  </label>
                  {calendarNote ? (
                    <p className="mt-1 px-1 text-xs text-muted">{calendarNote}</p>
                  ) : null}
                </div>
              ) : null}
              {editOpen ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="block text-xs text-muted">
                    Name
                    <input
                      value={selected.label}
                      onChange={(event) =>
                        updateElement(selected.id, { label: event.target.value })
                      }
                      className="mt-1 min-h-10 w-full rounded-lg border border-line bg-recessed px-2 text-sm text-offwhite"
                    />
                  </label>
                  <label className="block text-xs text-muted">
                    Width ft
                    <input
                      inputMode="decimal"
                      value={String(selected.widthFt)}
                      onChange={(event) => {
                        const widthFt = Number(event.target.value);
                        if (Number.isFinite(widthFt) && widthFt > 0) {
                          updateElement(selected.id, { widthFt });
                        }
                      }}
                      className="mt-1 min-h-10 w-full rounded-lg border border-line bg-recessed px-2 text-sm text-offwhite"
                    />
                  </label>
                  <label className="block text-xs text-muted">
                    Depth ft
                    <input
                      inputMode="decimal"
                      value={String(selected.lengthFt)}
                      onChange={(event) => {
                        const lengthFt = Number(event.target.value);
                        if (Number.isFinite(lengthFt) && lengthFt > 0) {
                          updateElement(selected.id, { lengthFt });
                        }
                      }}
                      className="mt-1 min-h-10 w-full rounded-lg border border-line bg-recessed px-2 text-sm text-offwhite"
                    />
                  </label>
                </div>
              ) : null}
            </div>
          ) : null}

          {trayOpen ? (
            <div className="rounded-2xl border border-line bg-slate/95 p-2 shadow-lg">
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="font-display text-[11px] uppercase tracking-[0.12em] text-offwhite">
                  Build Tray
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTrayOpen(false)}
                    className="min-h-9 rounded-lg border border-brass px-3 font-display text-[11px] uppercase tracking-[0.1em] text-brass"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrayOpen(false)}
                    className="min-h-9 min-w-9 rounded-lg border border-line font-display text-lg text-offwhite"
                    aria-label="Close build tray"
                  >
                    ×
                  </button>
                </div>
              </div>
              <div className="farm-sim-tray flex gap-2 overflow-x-auto pb-1">
                {FARM_SIM_TRAY.map((preset) => (
                  <button
                    key={preset.kind}
                    type="button"
                    onPointerDown={(event) => onTrayPointerDown(event, preset)}
                    onPointerMove={onTrayPointerMove}
                    onPointerUp={(event) => onTrayPointerUp(event, preset)}
                    onPointerCancel={(event) => onTrayPointerUp(event, preset)}
                    className="min-h-[4.5rem] min-w-[6.4rem] shrink-0 rounded-xl border border-line bg-recessed px-2 py-2 text-left"
                  >
                    <span className="block font-display text-[11px] uppercase tracking-[0.08em] text-offwhite">
                      {preset.label}
                    </span>
                    <span className="text-[11px] text-muted">
                      {preset.widthFt}×{preset.lengthFt} ft
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-1 text-center text-[11px] text-muted">
                Drag a piece onto the grass, or tap to drop it on open lawn.
              </p>
            </div>
          ) : null}

          <div className="rounded-2xl border border-line bg-slate/95 p-2 shadow-lg">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (selected) {
                    onSelect(null);
                    setRotateYardOpen(true);
                    return;
                  }
                  setRotateYardOpen((open) => !open);
                }}
                className={`min-h-10 shrink-0 rounded-full px-3 font-display text-[10px] uppercase tracking-[0.1em] ${
                  rotationTarget === "whole-yard"
                    ? "bg-brass text-header"
                    : "border border-line text-offwhite"
                }`}
              >
                Rotate Yard
              </button>
              <button
                type="button"
                onClick={() => setTrayOpen(true)}
                className="min-h-10 flex-1 rounded-full bg-olive font-display text-xs uppercase tracking-[0.12em] text-offwhite"
              >
                + Build
              </button>
            </div>
            {showRotateSlider ? (
              <label className="mt-2 block px-1">
                <span
                  className={`mb-1 block font-display text-[11px] uppercase tracking-[0.12em] ${
                    selected ? "text-brass" : "text-offwhite"
                  }`}
                >
                  {rotationLabel}
                </span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={Math.round(rotationDegrees)}
                  onChange={(event) => setActiveRotation(Number(event.target.value))}
                  aria-label={rotationLabel}
                  className="yard-rotate-slider w-full"
                />
              </label>
            ) : null}
            {savedMessage ? (
              <p className="mt-1 text-center text-xs text-muted">{savedMessage}</p>
            ) : placeNote ? (
              <p className="mt-1 text-center text-[11px] text-brass">{placeNote}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
