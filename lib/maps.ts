export function appleMapsUrl(
  latitude: number,
  longitude: number,
  label: string,
): string {
  const query = encodeURIComponent(label.trim() || "Foraging spot");
  return `https://maps.apple.com/?ll=${latitude},${longitude}&q=${query}`;
}

export function googleMapsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

export function formatCoordinates(
  latitude: number,
  longitude: number,
  accuracyMeters?: number | null,
): string {
  const coords = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  if (accuracyMeters != null && Number.isFinite(accuracyMeters)) {
    return `${coords} · ±${Math.round(accuracyMeters)} m`;
  }
  return coords;
}

export function gpsCopyText(latitude: number, longitude: number): string {
  return `${latitude}, ${longitude}`;
}

export function mapLabel(
  locationLabel: string | null | undefined,
  plantName: string,
): string {
  const label = locationLabel?.trim();
  return label || plantName;
}
