import {
  DEFAULT_PLANT_CROP_TAB,
  cropsForPlantTab,
  type PlantCropTab,
} from "./yard-crops";
import type { YardElement } from "./yard-model";
import {
  activeRotationDegrees,
  formatRotationControlLabel,
  normalizeDegrees,
} from "./yard-rotation";

export const BUILD_TRAY_DEFAULT_OPEN = false;
export const ROTATE_YARD_DEFAULT_OPEN = false;

export function defaultPlantCropTab(): PlantCropTab {
  return DEFAULT_PLANT_CROP_TAB;
}

export function plantPickerCrops(tab: PlantCropTab = defaultPlantCropTab()) {
  return cropsForPlantTab(tab);
}

export function farmSimRotationLabel(
  selected: YardElement | null,
  canvasRotationDeg: number,
): string {
  if (!selected) {
    return formatRotationControlLabel(null, canvasRotationDeg);
  }
  return `ROTATE · SELECTED ITEM · ${selected.label.trim().toUpperCase() || "ITEM"} · ${Math.round(normalizeDegrees(selected.rotationDeg))}°`;
}

export function farmSimRotationDegrees(
  selected: YardElement | null,
  canvasRotationDeg: number,
): number {
  return activeRotationDegrees(selected?.rotationDeg, canvasRotationDeg);
}

export function farmSimRotationTarget(
  selected: YardElement | null,
): "whole-yard" | "selected-item" {
  return selected ? "selected-item" : "whole-yard";
}
