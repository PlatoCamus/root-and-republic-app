"use client";

import { useState } from "react";
import {
  appleMapsUrl,
  formatCoordinates,
  googleMapsUrl,
  gpsCopyText,
  mapLabel,
} from "@/lib/maps";

type MapHandoffProps = {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  locationLabel?: string | null;
  plantName: string;
};

export function MapHandoff({
  latitude,
  longitude,
  accuracyMeters,
  locationLabel,
  plantName,
}: MapHandoffProps) {
  const [copied, setCopied] = useState(false);
  const label = mapLabel(locationLabel, plantName);

  async function copyGps() {
    try {
      await navigator.clipboard.writeText(gpsCopyText(latitude, longitude));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-2 space-y-2">
      <p className="text-xs tracking-[0.04em] text-muted">
        {formatCoordinates(latitude, longitude, accuracyMeters)}
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={appleMapsUrl(latitude, longitude, label)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center rounded-xl border border-line px-3 font-display text-[10px] uppercase tracking-[0.12em] text-brass"
        >
          Apple Maps
        </a>
        <a
          href={googleMapsUrl(latitude, longitude)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center rounded-xl border border-line px-3 font-display text-[10px] uppercase tracking-[0.12em] text-brass"
        >
          Google Maps
        </a>
        <button
          type="button"
          onClick={() => void copyGps()}
          className="inline-flex min-h-10 items-center rounded-xl border border-line px-3 font-display text-[10px] uppercase tracking-[0.12em] text-muted"
        >
          {copied ? "Copied" : "Copy GPS"}
        </button>
      </div>
    </div>
  );
}
