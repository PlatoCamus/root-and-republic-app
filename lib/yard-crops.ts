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
] as const;

export type CropKey = (typeof CROP_KEYS)[number];

export const PLANTABLE_KINDS = ["raised_bed", "garden_plot", "custom"] as const;

export type CropMeta = {
  key: CropKey;
  label: string;
  shortLabel: string;
};

export const CROP_CATALOG: CropMeta[] = [
  { key: "none", label: "None", shortLabel: "None" },
  { key: "corn", label: "Corn", shortLabel: "Corn" },
  { key: "tomato", label: "Tomato", shortLabel: "Tomatoes" },
  { key: "potato", label: "Potato", shortLabel: "Potatoes" },
  { key: "garlic", label: "Garlic", shortLabel: "Garlic" },
  { key: "herbs", label: "Herbs", shortLabel: "Herbs" },
  { key: "peppers", label: "Peppers", shortLabel: "Peppers" },
  { key: "squash", label: "Squash", shortLabel: "Squash" },
  { key: "beans", label: "Beans", shortLabel: "Beans" },
  { key: "berries", label: "Berries", shortLabel: "Berries" },
  { key: "mixed_veg", label: "Mixed Veg", shortLabel: "Mixed Veg" },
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
