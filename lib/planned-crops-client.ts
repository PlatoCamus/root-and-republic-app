export type PlannedCropClientResult = {
  ok: boolean;
  slugs: string[];
  error?: string;
};

export async function fetchPlannedCropSlugs(): Promise<string[]> {
  const response = await fetch("/api/farming/planned-crops");
  const payload = (await response.json()) as {
    crops?: Array<{ cropSlug: string }>;
  };
  if (!response.ok || !payload.crops) {
    return [];
  }
  return payload.crops.map((crop) => crop.cropSlug);
}

export async function postPlannedCrops(
  cropSlugs: string[],
): Promise<PlannedCropClientResult> {
  const response = await fetch("/api/farming/planned-crops", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      cropSlugs.length === 1 ? { cropSlug: cropSlugs[0] } : { cropSlugs },
    ),
  });
  const payload = (await response.json()) as {
    crops?: Array<{ cropSlug: string }>;
    error?: string;
  };
  if (!response.ok || !payload.crops) {
    return {
      ok: false,
      slugs: [],
      error: payload.error || "Could not add those crops to the planting calendar.",
    };
  }
  return {
    ok: true,
    slugs: payload.crops.map((crop) => crop.cropSlug),
  };
}
