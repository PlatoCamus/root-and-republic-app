export const CROP_KEYS = [
  "none",
  "corn",
  "tomato",
  "potato",
  "garlic",
  "herbs",
  "peppers",
  "squash",
  "beans",
  "berries",
  "mixed_veg",
  "cucumber",
  "lettuce",
  "carrot",
  "calendula",
  "peppermint",
  "lemon-balm",
  "thyme",
  "german-chamomile",
  "fennel",
  "horseradish",
  "yellow-onion",
  "cayenne-pepper",
  "ginger",
  "turmeric",
] as const;

export type CropKey = (typeof CROP_KEYS)[number];

export const PLANTABLE_KINDS = [
  "raised_bed",
  "square_bed",
  "in_ground_row",
  "garden_plot",
  "greenhouse",
  "herb_spiral",
  "custom",
] as const;

export type CropCategory = "backyard" | "apothecary" | "legacy";

export type CropMeta = {
  key: CropKey;
  label: string;
  shortLabel: string;
  canvasLabel: string;
  growCardSlug: string | null;
  category: CropCategory;
  accent: string;
};

export const CROP_CATALOG: CropMeta[] = [
  {
    key: "none",
    label: "None",
    shortLabel: "None",
    canvasLabel: "None",
    growCardSlug: null,
    category: "legacy",
    accent: "#8fbf62",
  },
  {
    key: "corn",
    label: "Sweet Corn",
    shortLabel: "Corn",
    canvasLabel: "Corn",
    growCardSlug: "sweet-corn",
    category: "backyard",
    accent: "#d4b24a",
  },
  {
    key: "tomato",
    label: "Tomatoes",
    shortLabel: "Tomatoes",
    canvasLabel: "Tomato",
    growCardSlug: "tomatoes",
    category: "backyard",
    accent: "#c4502a",
  },
  {
    key: "potato",
    label: "Potatoes",
    shortLabel: "Potatoes",
    canvasLabel: "Potato",
    growCardSlug: "potatoes",
    category: "backyard",
    accent: "#b08958",
  },
  {
    key: "garlic",
    label: "Garlic",
    shortLabel: "Garlic",
    canvasLabel: "Garlic",
    growCardSlug: "garlic",
    category: "backyard",
    accent: "#d9d2c3",
  },
  {
    key: "herbs",
    label: "Herbs",
    shortLabel: "Herbs",
    canvasLabel: "Herbs",
    growCardSlug: null,
    category: "legacy",
    accent: "#8fbf62",
  },
  {
    key: "peppers",
    label: "Bell Peppers",
    shortLabel: "Peppers",
    canvasLabel: "Pepper",
    growCardSlug: "bell-peppers",
    category: "backyard",
    accent: "#d2652f",
  },
  {
    key: "squash",
    label: "Zucchini / Squash",
    shortLabel: "Squash",
    canvasLabel: "Squash",
    growCardSlug: "zucchini-squash",
    category: "backyard",
    accent: "#c4a036",
  },
  {
    key: "beans",
    label: "Green Beans",
    shortLabel: "Beans",
    canvasLabel: "Beans",
    growCardSlug: "green-beans",
    category: "backyard",
    accent: "#6fa34a",
  },
  {
    key: "berries",
    label: "Strawberries",
    shortLabel: "Berries",
    canvasLabel: "Berry",
    growCardSlug: "strawberries",
    category: "backyard",
    accent: "#c43b4a",
  },
  {
    key: "mixed_veg",
    label: "Mixed Veg",
    shortLabel: "Mixed Veg",
    canvasLabel: "Mixed",
    growCardSlug: null,
    category: "legacy",
    accent: "#8fbf62",
  },
  {
    key: "cucumber",
    label: "Cucumbers",
    shortLabel: "Cucumber",
    canvasLabel: "Cucumber",
    growCardSlug: "cucumbers",
    category: "backyard",
    accent: "#4f9a4a",
  },
  {
    key: "lettuce",
    label: "Lettuce",
    shortLabel: "Lettuce",
    canvasLabel: "Lettuce",
    growCardSlug: "lettuce",
    category: "backyard",
    accent: "#8fbf62",
  },
  {
    key: "carrot",
    label: "Carrots",
    shortLabel: "Carrot",
    canvasLabel: "Carrot",
    growCardSlug: "carrots",
    category: "backyard",
    accent: "#d4782a",
  },
  {
    key: "calendula",
    label: "Calendula",
    shortLabel: "Calendula",
    canvasLabel: "Calendula",
    growCardSlug: "calendula",
    category: "apothecary",
    accent: "#e0a03a",
  },
  {
    key: "peppermint",
    label: "Peppermint",
    shortLabel: "Peppermint",
    canvasLabel: "Mint",
    growCardSlug: "peppermint",
    category: "apothecary",
    accent: "#5aa36a",
  },
  {
    key: "lemon-balm",
    label: "Lemon Balm",
    shortLabel: "Lemon Balm",
    canvasLabel: "Lemon Balm",
    growCardSlug: "lemon-balm",
    category: "apothecary",
    accent: "#c6c15a",
  },
  {
    key: "thyme",
    label: "Thyme",
    shortLabel: "Thyme",
    canvasLabel: "Thyme",
    growCardSlug: "thyme",
    category: "apothecary",
    accent: "#7d9a62",
  },
  {
    key: "german-chamomile",
    label: "German Chamomile",
    shortLabel: "Chamomile",
    canvasLabel: "Chamomile",
    growCardSlug: "german-chamomile",
    category: "apothecary",
    accent: "#e6d27a",
  },
  {
    key: "fennel",
    label: "Fennel",
    shortLabel: "Fennel",
    canvasLabel: "Fennel",
    growCardSlug: "fennel",
    category: "apothecary",
    accent: "#9fbf6a",
  },
  {
    key: "horseradish",
    label: "Horseradish",
    shortLabel: "Horseradish",
    canvasLabel: "Horseradish",
    growCardSlug: "horseradish",
    category: "apothecary",
    accent: "#cfc6a8",
  },
  {
    key: "yellow-onion",
    label: "Yellow Onion",
    shortLabel: "Onion",
    canvasLabel: "Onion",
    growCardSlug: "yellow-onion",
    category: "backyard",
    accent: "#d2b15a",
  },
  {
    key: "cayenne-pepper",
    label: "Cayenne Pepper",
    shortLabel: "Cayenne",
    canvasLabel: "Cayenne",
    growCardSlug: "cayenne-pepper",
    category: "apothecary",
    accent: "#c4502a",
  },
  {
    key: "ginger",
    label: "Ginger",
    shortLabel: "Ginger",
    canvasLabel: "Ginger",
    growCardSlug: "ginger",
    category: "apothecary",
    accent: "#c9a15a",
  },
  {
    key: "turmeric",
    label: "Turmeric",
    shortLabel: "Turmeric",
    canvasLabel: "Turmeric",
    growCardSlug: "turmeric",
    category: "apothecary",
    accent: "#d4a017",
  },
];

export const BACKYARD_CROP_KEYS = [
  "tomato",
  "corn",
  "potato",
  "peppers",
  "beans",
  "squash",
  "cucumber",
  "lettuce",
  "carrot",
  "berries",
  "yellow-onion",
  "garlic",
] as const satisfies readonly CropKey[];

export const APOTHECARY_CROP_KEYS = [
  "calendula",
  "peppermint",
  "lemon-balm",
  "thyme",
  "german-chamomile",
  "fennel",
  "horseradish",
  "cayenne-pepper",
  "ginger",
  "turmeric",
] as const satisfies readonly CropKey[];

export const DEFAULT_PLANT_CROP_TAB = "backyard" as const;

export type PlantCropTab = "backyard" | "apothecary";

function catalogFor(keys: readonly CropKey[]): CropMeta[] {
  return keys.map((key) => cropMeta(key));
}

export const BACKYARD_CROPS: CropMeta[] = catalogFor(BACKYARD_CROP_KEYS);
export const APOTHECARY_HERBS: CropMeta[] = catalogFor(APOTHECARY_CROP_KEYS);

export const YARD_PLANT_CROPS: CropMeta[] = [
  ...BACKYARD_CROPS,
  ...APOTHECARY_HERBS,
];

export const CROP_ICON_KEYS = CROP_KEYS.filter(
  (key): key is Exclude<CropKey, "none"> => key !== "none",
);

export function isCropKey(value: unknown): value is CropKey {
  return typeof value === "string" && (CROP_KEYS as readonly string[]).includes(value);
}

export function cropMeta(crop: CropKey | undefined): CropMeta {
  return CROP_CATALOG.find((item) => item.key === crop) ?? CROP_CATALOG[0];
}

export function cropsForPlantTab(tab: PlantCropTab): CropMeta[] {
  return tab === "apothecary" ? APOTHECARY_HERBS : BACKYARD_CROPS;
}

export function growCardSlugForCrop(crop: CropKey | undefined): string | null {
  if (!crop || crop === "none") {
    return null;
  }
  return cropMeta(crop).growCardSlug;
}

export function cropAccentColor(crop: CropKey | undefined): string {
  return cropMeta(crop).accent;
}

export function plantedCrops(
  crops: CropKey[] | undefined,
  fallback: CropKey | undefined,
): CropKey[] {
  const listed = (crops ?? []).filter((crop) => crop !== "none");
  if (listed.length > 0) {
    return listed;
  }
  if (fallback && fallback !== "none") {
    return [fallback];
  }
  return [];
}

export type PlantedCropLabel = {
  text: string;
  extraCount: number;
  accents: string[];
};

export function formatPlantedCropLabel(crops: CropKey[]): PlantedCropLabel | null {
  const planted = crops.filter((crop) => crop !== "none");
  if (planted.length === 0) {
    return null;
  }
  const names = planted.slice(0, 2).map((crop) => cropMeta(crop).canvasLabel);
  return {
    text: names.join(" · "),
    extraCount: Math.max(0, planted.length - 2),
    accents: planted.slice(0, 2).map((crop) => cropAccentColor(crop)),
  };
}

export const MIN_CROP_LABEL_PX = 13;

export function cropLabelFontPx(zoom: number): number {
  const scaled = 12 + Math.max(0.25, zoom) * 3;
  return Math.max(MIN_CROP_LABEL_PX, Math.min(18, scaled));
}

export function formatDimensionFt(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  return String(Number(value.toFixed(1)));
}

export function suggestedCropLabel(
  widthFt: number,
  lengthFt: number,
  crop: CropKey | undefined,
): string | null {
  if (!crop || crop === "none") {
    return null;
  }
  return `${formatDimensionFt(widthFt)}×${formatDimensionFt(lengthFt)} ${cropMeta(crop).shortLabel}`;
}

export function isPlantableKind(kind: string): boolean {
  return (PLANTABLE_KINDS as readonly string[]).includes(kind);
}

export function normalizeCrop(value: unknown): CropKey {
  if (value == null || value === "") {
    return "none";
  }
  return isCropKey(value) ? value : "none";
}

export function normalizeCrops(value: unknown, fallback: CropKey): CropKey[] {
  if (Array.isArray(value)) {
    const crops = value.filter(isCropKey).filter((crop) => crop !== "none");
    if (crops.length > 0) {
      return [...new Set(crops)];
    }
  }
  return fallback !== "none" ? [fallback] : [];
}

export function elementCanvasLabel(
  label: string,
  crop: CropKey | undefined,
  widthFt: number,
  lengthFt: number,
): string {
  const trimmed = label.trim();
  if (trimmed) {
    return trimmed;
  }
  return suggestedCropLabel(widthFt, lengthFt, crop) ?? "Block";
}
