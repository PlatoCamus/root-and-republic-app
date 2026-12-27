export type ClimateSource = "yard" | "profile" | "default" | "override";

export type ClimateEstimate = {
  usdaZone: string;
  lastSpringFrost: string;
  firstFallFrost: string;
  source: ClimateSource;
  label: string;
};

export type ClimateOverride = {
  usdaZone?: string | null;
  lastSpringFrost?: string | null;
  firstFallFrost?: string | null;
};

export const DEFAULT_CLIMATE: ClimateEstimate = {
  usdaZone: "6b",
  lastSpringFrost: "04-20",
  firstFallFrost: "10-15",
  source: "default",
  label: "Default temperate U.S. estimate",
};

const STATE_CLIMATE: Record<
  string,
  { usdaZone: string; lastSpringFrost: string; firstFallFrost: string }
> = {
  AL: { usdaZone: "8a", lastSpringFrost: "03-30", firstFallFrost: "11-05" },
  AK: { usdaZone: "4a", lastSpringFrost: "05-20", firstFallFrost: "09-10" },
  AZ: { usdaZone: "9a", lastSpringFrost: "03-15", firstFallFrost: "11-20" },
  AR: { usdaZone: "7b", lastSpringFrost: "04-05", firstFallFrost: "10-28" },
  CA: { usdaZone: "9b", lastSpringFrost: "02-28", firstFallFrost: "12-05" },
  CO: { usdaZone: "5b", lastSpringFrost: "05-10", firstFallFrost: "10-01" },
  CT: { usdaZone: "6b", lastSpringFrost: "04-25", firstFallFrost: "10-15" },
  DE: { usdaZone: "7a", lastSpringFrost: "04-15", firstFallFrost: "10-25" },
  DC: { usdaZone: "7a", lastSpringFrost: "04-10", firstFallFrost: "10-28" },
  FL: { usdaZone: "9b", lastSpringFrost: "02-15", firstFallFrost: "12-15" },
  GA: { usdaZone: "8a", lastSpringFrost: "03-25", firstFallFrost: "11-08" },
  HI: { usdaZone: "11a", lastSpringFrost: "01-15", firstFallFrost: "12-20" },
  ID: { usdaZone: "5b", lastSpringFrost: "05-15", firstFallFrost: "09-25" },
  IL: { usdaZone: "5b", lastSpringFrost: "04-25", firstFallFrost: "10-15" },
  IN: { usdaZone: "6a", lastSpringFrost: "04-25", firstFallFrost: "10-15" },
  IA: { usdaZone: "5a", lastSpringFrost: "05-01", firstFallFrost: "10-05" },
  KS: { usdaZone: "6a", lastSpringFrost: "04-20", firstFallFrost: "10-18" },
  KY: { usdaZone: "6b", lastSpringFrost: "04-15", firstFallFrost: "10-22" },
  LA: { usdaZone: "8b", lastSpringFrost: "03-10", firstFallFrost: "11-15" },
  ME: { usdaZone: "5a", lastSpringFrost: "05-15", firstFallFrost: "09-30" },
  MD: { usdaZone: "7a", lastSpringFrost: "04-15", firstFallFrost: "10-25" },
  MA: { usdaZone: "6b", lastSpringFrost: "04-30", firstFallFrost: "10-12" },
  MI: { usdaZone: "5b", lastSpringFrost: "05-10", firstFallFrost: "10-05" },
  MN: { usdaZone: "4b", lastSpringFrost: "05-15", firstFallFrost: "09-28" },
  MS: { usdaZone: "8a", lastSpringFrost: "03-25", firstFallFrost: "11-05" },
  MO: { usdaZone: "6a", lastSpringFrost: "04-15", firstFallFrost: "10-20" },
  MT: { usdaZone: "4b", lastSpringFrost: "05-20", firstFallFrost: "09-20" },
  NE: { usdaZone: "5a", lastSpringFrost: "05-05", firstFallFrost: "10-05" },
  NV: { usdaZone: "7a", lastSpringFrost: "05-01", firstFallFrost: "10-10" },
  NH: { usdaZone: "5a", lastSpringFrost: "05-15", firstFallFrost: "09-30" },
  NJ: { usdaZone: "7a", lastSpringFrost: "04-15", firstFallFrost: "10-25" },
  NM: { usdaZone: "7a", lastSpringFrost: "04-25", firstFallFrost: "10-20" },
  NY: { usdaZone: "6a", lastSpringFrost: "05-01", firstFallFrost: "10-10" },
  NC: { usdaZone: "7b", lastSpringFrost: "04-10", firstFallFrost: "10-28" },
  ND: { usdaZone: "4a", lastSpringFrost: "05-20", firstFallFrost: "09-20" },
  OH: { usdaZone: "6a", lastSpringFrost: "04-30", firstFallFrost: "10-15" },
  OK: { usdaZone: "7a", lastSpringFrost: "04-05", firstFallFrost: "11-01" },
  OR: { usdaZone: "8b", lastSpringFrost: "04-15", firstFallFrost: "10-25" },
  PA: { usdaZone: "6b", lastSpringFrost: "04-30", firstFallFrost: "10-12" },
  RI: { usdaZone: "6b", lastSpringFrost: "04-25", firstFallFrost: "10-18" },
  SC: { usdaZone: "8a", lastSpringFrost: "03-25", firstFallFrost: "11-08" },
  SD: { usdaZone: "4b", lastSpringFrost: "05-15", firstFallFrost: "09-28" },
  TN: { usdaZone: "7a", lastSpringFrost: "04-10", firstFallFrost: "10-25" },
  TX: { usdaZone: "8b", lastSpringFrost: "03-15", firstFallFrost: "11-15" },
  UT: { usdaZone: "6a", lastSpringFrost: "05-10", firstFallFrost: "10-05" },
  VT: { usdaZone: "4b", lastSpringFrost: "05-20", firstFallFrost: "09-28" },
  VA: { usdaZone: "7a", lastSpringFrost: "04-15", firstFallFrost: "10-25" },
  WA: { usdaZone: "8a", lastSpringFrost: "04-20", firstFallFrost: "10-25" },
  WV: { usdaZone: "6b", lastSpringFrost: "05-01", firstFallFrost: "10-10" },
  WI: { usdaZone: "5a", lastSpringFrost: "05-10", firstFallFrost: "10-01" },
  WY: { usdaZone: "4b", lastSpringFrost: "05-25", firstFallFrost: "09-15" },
};

const STATE_NAMES: Record<string, string> = {
  alabama: "AL",
  alaska: "AK",
  arizona: "AZ",
  arkansas: "AR",
  california: "CA",
  colorado: "CO",
  connecticut: "CT",
  delaware: "DE",
  "district of columbia": "DC",
  florida: "FL",
  georgia: "GA",
  hawaii: "HI",
  idaho: "ID",
  illinois: "IL",
  indiana: "IN",
  iowa: "IA",
  kansas: "KS",
  kentucky: "KY",
  louisiana: "LA",
  maine: "ME",
  maryland: "MD",
  massachusetts: "MA",
  michigan: "MI",
  minnesota: "MN",
  mississippi: "MS",
  missouri: "MO",
  montana: "MT",
  nebraska: "NE",
  nevada: "NV",
  "new hampshire": "NH",
  "new jersey": "NJ",
  "new mexico": "NM",
  "new york": "NY",
  "north carolina": "NC",
  "north dakota": "ND",
  ohio: "OH",
  oklahoma: "OK",
  oregon: "OR",
  pennsylvania: "PA",
  "rhode island": "RI",
  "south carolina": "SC",
  "south dakota": "SD",
  tennessee: "TN",
  texas: "TX",
  utah: "UT",
  vermont: "VT",
  virginia: "VA",
  washington: "WA",
  "west virginia": "WV",
  wisconsin: "WI",
  wyoming: "WY",
};

const ZIP3_STATE: Array<[number, number, string]> = [
  [5, 5, "NY"],
  [6, 9, "PR"],
  [10, 27, "MA"],
  [28, 29, "RI"],
  [30, 38, "NH"],
  [39, 49, "ME"],
  [50, 54, "VT"],
  [55, 55, "MA"],
  [56, 59, "VT"],
  [60, 69, "CT"],
  [70, 89, "NJ"],
  [100, 149, "NY"],
  [150, 196, "PA"],
  [197, 199, "DE"],
  [200, 205, "DC"],
  [206, 219, "MD"],
  [220, 246, "VA"],
  [247, 268, "WV"],
  [270, 289, "NC"],
  [290, 299, "SC"],
  [300, 319, "GA"],
  [320, 349, "FL"],
  [350, 369, "AL"],
  [370, 385, "TN"],
  [386, 397, "MS"],
  [398, 399, "GA"],
  [400, 427, "KY"],
  [430, 459, "OH"],
  [460, 479, "IN"],
  [480, 499, "MI"],
  [500, 528, "IA"],
  [530, 549, "WI"],
  [550, 567, "MN"],
  [570, 577, "SD"],
  [580, 588, "ND"],
  [590, 599, "MT"],
  [600, 629, "IL"],
  [630, 658, "MO"],
  [660, 679, "KS"],
  [680, 693, "NE"],
  [700, 714, "LA"],
  [716, 729, "AR"],
  [730, 749, "OK"],
  [750, 799, "TX"],
  [800, 816, "CO"],
  [820, 831, "WY"],
  [832, 838, "ID"],
  [840, 847, "UT"],
  [850, 865, "AZ"],
  [870, 884, "NM"],
  [889, 898, "NV"],
  [900, 961, "CA"],
  [967, 968, "HI"],
  [970, 979, "OR"],
  [980, 994, "WA"],
  [995, 999, "AK"],
];

export function normalizeState(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const upper = trimmed.toUpperCase();
  if (STATE_CLIMATE[upper]) {
    return upper;
  }
  return STATE_NAMES[trimmed.toLowerCase()] ?? null;
}

export function stateFromZip(zip: string | null | undefined): string | null {
  if (!zip) {
    return null;
  }
  const digits = zip.replace(/\D/g, "");
  if (digits.length < 3) {
    return null;
  }
  const prefix = Number(digits.slice(0, 3));
  if (!Number.isFinite(prefix)) {
    return null;
  }
  const hit = ZIP3_STATE.find(([start, end]) => prefix >= start && prefix <= end);
  return hit ? hit[2] : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function monthDayFromDayOfYear(dayOfYear: number, year = 2025): string {
  const date = new Date(Date.UTC(year, 0, 1));
  date.setUTCDate(Math.round(dayOfYear));
  return `${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function dayOfYearFromMonthDay(monthDay: string, year = 2025): number {
  const parsed = parseMonthDay(monthDay);
  if (!parsed) {
    return 1;
  }
  const date = Date.UTC(year, parsed.month - 1, parsed.day);
  const start = Date.UTC(year, 0, 1);
  return Math.round((date - start) / 86_400_000) + 1;
}

export function parseMonthDay(
  value: string | null | undefined,
): { month: number; day: number } | null {
  if (!value) {
    return null;
  }
  const iso = value.trim();
  const match = iso.match(/^(?:\d{4}-)?(\d{2})-(\d{2})$/);
  if (!match) {
    return null;
  }
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return { month, day };
}

export function isIsoDate(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && parseMonthDay(value) !== null;
}

export function formatMonthDay(monthDay: string): string {
  const parsed = parseMonthDay(monthDay);
  if (!parsed) {
    return monthDay;
  }
  const date = new Date(Date.UTC(2025, parsed.month - 1, parsed.day));
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function zoneFromLatitude(lat: number, lng: number): string {
  let zone = 11.4 - (lat - 25) * 0.23;
  if (lng <= -115 && lat < 49) {
    zone += 1.1;
  } else if (lng >= -82 && lat < 33) {
    zone += 0.6;
  } else if (lat >= 44 && lng > -90 && lng < -70) {
    zone -= 0.3;
  }
  const rounded = clamp(Math.round(zone * 2) / 2, 3, 11);
  const whole = Math.floor(rounded);
  const half = rounded - whole >= 0.5 ? "b" : "a";
  return `${whole}${half}`;
}

function frostFromLatitude(
  lat: number,
  lng: number,
): { lastSpringFrost: string; firstFallFrost: string } {
  let lastDoy = 70 + (lat - 25) * 3.15;
  let firstDoy = 355 - (lat - 25) * 2.85;
  if (lng <= -120 && lat < 49) {
    lastDoy -= 18;
    firstDoy += 16;
  } else if (lng >= -81 && lat <= 31) {
    lastDoy -= 20;
    firstDoy += 18;
  }
  return {
    lastSpringFrost: monthDayFromDayOfYear(clamp(lastDoy, 20, 170)),
    firstFallFrost: monthDayFromDayOfYear(clamp(firstDoy, 240, 360)),
  };
}

function climateFromState(state: string, source: ClimateSource, label: string): ClimateEstimate {
  const row = STATE_CLIMATE[state] ?? STATE_CLIMATE.NC;
  return {
    usdaZone: row.usdaZone,
    lastSpringFrost: row.lastSpringFrost,
    firstFallFrost: row.firstFallFrost,
    source,
    label,
  };
}

export function estimateClimate(input: {
  lat?: number | null;
  lng?: number | null;
  zip?: string | null;
  state?: string | null;
  city?: string | null;
}): ClimateEstimate {
  const lat = typeof input.lat === "number" && Number.isFinite(input.lat) ? input.lat : null;
  const lng = typeof input.lng === "number" && Number.isFinite(input.lng) ? input.lng : null;
  if (lat != null && lng != null && lat >= 18 && lat <= 72 && lng >= -170 && lng <= -65) {
    const frost = frostFromLatitude(lat, lng);
    return {
      usdaZone: zoneFromLatitude(lat, lng),
      lastSpringFrost: frost.lastSpringFrost,
      firstFallFrost: frost.firstFallFrost,
      source: "yard",
      label: "Estimated from yard coordinates",
    };
  }

  const state =
    normalizeState(input.state) ?? stateFromZip(input.zip ?? null);
  if (state && STATE_CLIMATE[state]) {
    const place = [input.city?.trim(), state].filter(Boolean).join(", ");
    return climateFromState(
      state,
      "profile",
      place ? `Estimated from ${place}` : `Estimated from ${state}`,
    );
  }

  return { ...DEFAULT_CLIMATE };
}

export function applyClimateOverride(
  estimate: ClimateEstimate,
  override: ClimateOverride | null | undefined,
): ClimateEstimate {
  if (!override) {
    return estimate;
  }
  const usdaZone = override.usdaZone?.trim() || estimate.usdaZone;
  const lastSpringFrost =
    parseMonthDay(override.lastSpringFrost)?.month != null
      ? normalizeMonthDay(override.lastSpringFrost!)
      : estimate.lastSpringFrost;
  const firstFallFrost =
    parseMonthDay(override.firstFallFrost)?.month != null
      ? normalizeMonthDay(override.firstFallFrost!)
      : estimate.firstFallFrost;
  const changed =
    usdaZone !== estimate.usdaZone ||
    lastSpringFrost !== estimate.lastSpringFrost ||
    firstFallFrost !== estimate.firstFallFrost;
  if (!changed) {
    return estimate;
  }
  return {
    usdaZone,
    lastSpringFrost,
    firstFallFrost,
    source: "override",
    label: "Manual frost-date override",
  };
}

export function normalizeMonthDay(value: string): string {
  const parsed = parseMonthDay(value);
  if (!parsed) {
    return value;
  }
  return `${pad2(parsed.month)}-${pad2(parsed.day)}`;
}

export function dateInYear(monthDay: string, year: number): Date {
  const parsed = parseMonthDay(monthDay) ?? { month: 1, day: 1 };
  return new Date(Date.UTC(year, parsed.month - 1, parsed.day));
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const USDA_ZONE_OPTIONS = [
  "3a",
  "3b",
  "4a",
  "4b",
  "5a",
  "5b",
  "6a",
  "6b",
  "7a",
  "7b",
  "8a",
  "8b",
  "9a",
  "9b",
  "10a",
  "10b",
  "11a",
] as const;
