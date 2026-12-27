import { getGrowCard, type GrowCard } from "./farming";
import {
  addDays,
  dateInYear,
  isoDate,
  type ClimateEstimate,
} from "./frost";

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type SchedulePhase = "plant" | "grow" | "harvest";

export type ScheduleSegment = {
  phase: SchedulePhase;
  startDay: number;
  endDay: number;
};

export type CropSchedule = {
  slug: string;
  name: string;
  plantStart: string;
  plantEnd: string;
  growStart: string;
  growEnd: string;
  harvestStart: string;
  harvestEnd: string;
  segments: ScheduleSegment[];
};

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.round((date.getTime() - start) / 86_400_000) + 1;
}

function daysInYear(year: number): number {
  return dayOfYear(new Date(Date.UTC(year, 11, 31)));
}

function clampDay(day: number, year: number): number {
  return Math.min(daysInYear(year), Math.max(1, day));
}

function pushSegment(
  segments: ScheduleSegment[],
  phase: SchedulePhase,
  start: Date,
  end: Date,
  year: number,
) {
  if (end.getTime() < start.getTime()) {
    return;
  }
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  if (startYear === year && endYear === year) {
    segments.push({
      phase,
      startDay: dayOfYear(start),
      endDay: dayOfYear(end),
    });
    return;
  }
  if (startYear < year && endYear === year) {
    segments.push({
      phase,
      startDay: 1,
      endDay: dayOfYear(end),
    });
    return;
  }
  if (startYear === year && endYear > year) {
    segments.push({
      phase,
      startDay: dayOfYear(start),
      endDay: daysInYear(year),
    });
    return;
  }
  if (startYear < year && endYear > year) {
    segments.push({
      phase,
      startDay: 1,
      endDay: daysInYear(year),
    });
  }
}

export function scheduleCrop(
  card: GrowCard,
  climate: ClimateEstimate,
  year: number,
): CropSchedule {
  const lastFrost = dateInYear(climate.lastSpringFrost, year);
  const firstFrost = dateInYear(climate.firstFallFrost, year);

  let plantStart: Date;
  let plantEnd: Date;
  let harvestStart: Date;
  let harvestEnd: Date;
  let growStart: Date;
  let growEnd: Date;

  if (card.frost.fallPlanted) {
    const weeks = card.frost.fallPlantWeeksBeforeFirstFrost ?? 5;
    plantStart = addDays(firstFrost, -weeks * 7);
    plantEnd = addDays(plantStart, card.frost.plantWindowDays);
    const previousFirstFrost = dateInYear(climate.firstFallFrost, year - 1);
    const previousPlant = addDays(previousFirstFrost, -weeks * 7);
    harvestStart = addDays(previousPlant, card.frost.daysToHarvest);
    harvestEnd = addDays(harvestStart, card.frost.harvestWindowDays);
    growStart = dateInYear("01-01", year);
    growEnd = addDays(harvestStart, -1);
  } else {
    plantStart = addDays(lastFrost, card.frost.plantWeeksFromLastSpringFrost * 7);
    plantEnd = addDays(plantStart, card.frost.plantWindowDays);
    growStart = addDays(plantEnd, 1);
    harvestStart = addDays(plantStart, card.frost.daysToHarvest);
    harvestEnd = addDays(harvestStart, card.frost.harvestWindowDays);
    growEnd = addDays(harvestStart, -1);
  }

  const segments: ScheduleSegment[] = [];
  pushSegment(segments, "plant", plantStart, plantEnd, year);
  pushSegment(segments, "grow", growStart, growEnd, year);
  pushSegment(segments, "harvest", harvestStart, harvestEnd, year);
  if (card.frost.fallPlanted) {
    pushSegment(
      segments,
      "grow",
      addDays(plantEnd, 1),
      dateInYear("12-31", year),
      year,
    );
  }

  return {
    slug: card.slug,
    name: card.commonName,
    plantStart: isoDate(plantStart),
    plantEnd: isoDate(plantEnd),
    growStart: isoDate(growStart),
    growEnd: isoDate(growEnd),
    harvestStart: isoDate(harvestStart),
    harvestEnd: isoDate(harvestEnd),
    segments,
  };
}

export function scheduleCrops(
  slugs: string[],
  climate: ClimateEstimate,
  year: number,
): CropSchedule[] {
  return slugs
    .map((slug) => getGrowCard(slug))
    .filter((card): card is GrowCard => Boolean(card))
    .map((card) => scheduleCrop(card, climate, year));
}

export function todayMarkerPercent(today: Date, year: number): number | null {
  if (today.getUTCFullYear() !== year && today.getFullYear() !== year) {
    const localYear = today.getFullYear();
    if (localYear !== year) {
      return null;
    }
  }
  const local = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  return ((dayOfYear(local) - 1) / daysInYear(year)) * 100;
}

export function segmentStyle(
  segment: ScheduleSegment,
  year: number,
): { left: string; width: string } {
  const total = daysInYear(year);
  const start = clampDay(segment.startDay, year);
  const end = clampDay(segment.endDay, year);
  const left = ((start - 1) / total) * 100;
  const width = Math.max(1.2, ((end - start + 1) / total) * 100);
  return { left: `${left}%`, width: `${width}%` };
}

export type MonthAgendaItem = {
  slug: string;
  name: string;
  kind: "plant" | "harvest";
};

export function monthAgenda(
  schedules: CropSchedule[],
  year: number,
): Array<{ month: number; label: string; plant: MonthAgendaItem[]; harvest: MonthAgendaItem[] }> {
  return MONTH_LABELS.map((label, index) => {
    const month = index + 1;
    const plant: MonthAgendaItem[] = [];
    const harvest: MonthAgendaItem[] = [];
    for (const schedule of schedules) {
      const plantDate = new Date(`${schedule.plantStart}T00:00:00Z`);
      const harvestDate = new Date(`${schedule.harvestStart}T00:00:00Z`);
      if (plantDate.getUTCFullYear() === year && plantDate.getUTCMonth() + 1 === month) {
        plant.push({ slug: schedule.slug, name: schedule.name, kind: "plant" });
      }
      if (
        harvestDate.getUTCFullYear() === year &&
        harvestDate.getUTCMonth() + 1 === month
      ) {
        harvest.push({ slug: schedule.slug, name: schedule.name, kind: "harvest" });
      }
    }
    return { month, label, plant, harvest };
  }).filter((row) => row.plant.length > 0 || row.harvest.length > 0);
}
