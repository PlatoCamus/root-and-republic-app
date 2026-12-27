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

export type CropMeta = {
  key: CropKey;
  label: string;
  shortLabel: string;
  growCardSlug: string | null;
};

export const CROP_CATALOG: CropMeta[] = [
  { key: "none", label: "None", shortLabel: "None", growCardSlug: null },
  { key: "corn", label: "Corn", shortLabel: "Corn", growCardSlug: null },
  { key: "tomato", label: "Tomato", shortLabel: "Tomatoes", growCardSlug: null },
  { key: "potato", label: "Potato", shortLabel: "Potatoes", growCardSlug: null },
  { key: "garlic", label: "Garlic", shortLabel: "Garlic", growCardSlug: "garlic" },
  { key: "herbs", label: "Herbs", shortLabel: "Herbs", growCardSlug: null },
  { key: "peppers", label: "Peppers", shortLabel: "Peppers", growCardSlug: "cayenne-pepper" },
  { key: "squash", label: "Squash", shortLabel: "Squash", growCardSlug: null },
  { key: "beans", label: "Beans", shortLabel: "Beans", growCardSlug: null },
  { key: "berries", label: "Berries", shortLabel: "Berries", growCardSlug: null },
  { key: "mixed_veg", label: "Mixed Veg", shortLabel: "Mixed Veg", growCardSlug: null },
  { key: "calendula", label: "Calendula", shortLabel: "Calendula", growCardSlug: "calendula" },
  { key: "peppermint", label: "Peppermint", shortLabel: "Peppermint", growCardSlug: "peppermint" },
  { key: "lemon-balm", label: "Lemon Balm", shortLabel: "Lemon Balm", growCardSlug: "lemon-balm" },
  { key: "thyme", label: "Thyme", shortLabel: "Thyme", growCardSlug: "thyme" },
  {
    key: "german-chamomile",
    label: "Chamomile",
    shortLabel: "Chamomile",
    growCardSlug: "german-chamomile",
  },
  { key: "fennel", label: "Fennel", shortLabel: "Fennel", growCardSlug: "fennel" },
  {
    key: "horseradish",
    label: "Horseradish",
    shortLabel: "Horseradish",
    growCardSlug: "horseradish",
  },
  {
    key: "yellow-onion",
    label: "Yellow Onion",
    shortLabel: "Onion",
    growCardSlug: "yellow-onion",
  },
  {
    key: "cayenne-pepper",
    label: "Cayenne",
    shortLabel: "Cayenne",
    growCardSlug: "cayenne-pepper",
  },
  { key: "ginger", label: "Ginger", shortLabel: "Ginger", growCardSlug: "ginger" },
  { key: "turmeric", label: "Turmeric", shortLabel: "Turmeric", growCardSlug: "turmeric" },
];

export const YARD_PLANT_CROPS: CropMeta[] = [
  ...CROP_CATALOG.filter((crop) =>
    [
      "calendula",
      "peppermint",
      "lemon-balm",
      "thyme",
      "german-chamomile",
      "fennel",
      "horseradish",
      "garlic",
      "yellow-onion",
      "cayenne-pepper",
      "ginger",
      "turmeric",
      "corn",
      "tomato",
      "potato",
    ].includes(crop.key),
  ),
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

export function growCardSlugForCrop(crop: CropKey | undefined): string | null {
  if (!crop || crop === "none") {
    return null;
  }
  return cropMeta(crop).growCardSlug;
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
