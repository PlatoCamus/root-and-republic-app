import { getGrowCard } from "./farming";
import {
  growCardSlugForCrop,
  plantedCrops,
  type CropKey,
} from "./yard-crops";
import type { YardElement } from "./yard-model";

export function growCardSlugsForCrops(crops: CropKey[]): string[] {
  const slugs: string[] = [];
  for (const crop of crops) {
    const slug = growCardSlugForCrop(crop);
    if (slug && getGrowCard(slug) && !slugs.includes(slug)) {
      slugs.push(slug);
    }
  }
  return slugs;
}

export function growCardSlugsForBed(
  element: Pick<YardElement, "crop" | "crops">,
): string[] {
  return growCardSlugsForCrops(plantedCrops(element.crops, element.crop));
}

export function plantedCalendarBeds(elements: YardElement[]): YardElement[] {
  return elements.filter((element) => growCardSlugsForBed(element).length > 0);
}

export function bedIsOnCalendar(
  slugs: string[],
  plannedSlugs: Iterable<string>,
): boolean {
  const planned = plannedSlugs instanceof Set ? plannedSlugs : new Set(plannedSlugs);
  return slugs.length > 0 && slugs.every((slug) => planned.has(slug));
}

export function cropNamesForSlugs(slugs: string[]): string[] {
  return slugs.map((slug) => getGrowCard(slug)?.commonName ?? slug);
}

export function formatAddedToCalendarNote(names: string[]): string {
  if (names.length === 0) {
    return "";
  }
  if (names.length === 1) {
    return `Added ${names[0]} to Planting Calendar`;
  }
  if (names.length === 2) {
    return `Added ${names[0]} & ${names[1]} to Planting Calendar`;
  }
  return `Added ${names.slice(0, -1).join(", ")} & ${names[names.length - 1]} to Planting Calendar`;
}

export function calendarActionLabel(alreadyOnCalendar: boolean): string {
  return alreadyOnCalendar ? "In Calendar ✓" : "+ Calendar";
}
