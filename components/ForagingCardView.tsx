"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MapHandoff } from "@/components/MapHandoff";
import { getRecipeBySlug } from "@/lib/apothecary";
import type { FieldNotePayload } from "@/lib/field-notes";
import type { ForagingCard } from "@/lib/foraging";
import { formatCoordinates } from "@/lib/maps";

type ForagingCardViewProps = {
  card: ForagingCard;
};

type GpsFix = {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
};

function parseManualCoord(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? numeric : null;
}

function geolocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) {
    return "Location permission was denied. Enter coordinates manually or save a text note.";
  }
  if (error.code === error.TIMEOUT) {
    return "GPS timed out. Try Pin My GPS again, or enter coordinates manually.";
  }
  return "Could not read a GPS location. Enter coordinates manually if you already know the spot.";
}

export function ForagingCardView({ card }: ForagingCardViewProps) {
  const [mode, setMode] = useState<"plate" | "wild">("plate");
  const [notes, setNotes] = useState<FieldNotePayload[]>([]);
  const [spot, setSpot] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [gps, setGps] = useState<GpsFix | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadNotes() {
      try {
        const response = await fetch(
          `/api/survival/field-notes?plantSlug=${encodeURIComponent(card.slug)}`,
        );
        const payload = (await response.json()) as {
          notes?: FieldNotePayload[];
          error?: string;
        };
        if (!cancelled && payload.notes) {
          setNotes(payload.notes);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load field notes.");
        }
      }
    }
    void loadNotes();
    return () => {
      cancelled = true;
    };
  }, [card.slug]);

  function pinMyGps() {
    if (!navigator.geolocation) {
      setGpsStatus("This browser cannot share a GPS location.");
      setManualOpen(true);
      return;
    }
    setLocating(true);
    setGpsStatus("Reading GPS…");
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next: GpsFix = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters:
            typeof position.coords.accuracy === "number" &&
            Number.isFinite(position.coords.accuracy)
              ? position.coords.accuracy
              : null,
        };
        setGps(next);
        setManualLat(String(next.latitude));
        setManualLng(String(next.longitude));
        setGpsStatus("GPS pin captured.");
        setLocating(false);
      },
      (geoError) => {
        setGpsStatus(geolocationErrorMessage(geoError));
        setManualOpen(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  function applyManualCoordinates() {
    const latitude = parseManualCoord(manualLat);
    const longitude = parseManualCoord(manualLng);
    if (latitude == null || longitude == null) {
      setError("Enter both latitude and longitude.");
      return;
    }
    if (latitude < -90 || latitude > 90) {
      setError("Latitude must be between -90 and 90.");
      return;
    }
    if (longitude < -180 || longitude > 180) {
      setError("Longitude must be between -180 and 180.");
      return;
    }
    setGps({ latitude, longitude, accuracyMeters: null });
    setGpsStatus("Manual coordinates saved for this note.");
    setError("");
  }

  function clearGps() {
    setGps(null);
    setManualLat("");
    setManualLng("");
    setGpsStatus("");
  }

  async function saveNote() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/survival/field-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantSlug: card.slug,
          spot,
          locationLabel,
          latitude: gps?.latitude ?? null,
          longitude: gps?.longitude ?? null,
          accuracyMeters: gps?.accuracyMeters ?? null,
        }),
      });
      const payload = (await response.json()) as {
        notes?: FieldNotePayload[];
        error?: string;
      };
      if (!response.ok || !payload.notes) {
        setError(payload.error || "Could not save that note.");
        return;
      }
      setNotes(payload.notes);
      setSpot("");
      setLocationLabel("");
      clearGps();
      setManualOpen(false);
    } catch {
      setError("Could not save that note.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(id: string) {
    const response = await fetch(
      `/api/survival/field-notes?id=${encodeURIComponent(id)}&plantSlug=${encodeURIComponent(card.slug)}`,
      { method: "DELETE" },
    );
    const payload = (await response.json()) as {
      notes?: FieldNotePayload[];
      error?: string;
    };
    if (!response.ok || !payload.notes) {
      setError(payload.error || "Could not delete that note.");
      return;
    }
    setNotes(payload.notes);
  }

  const image = mode === "plate" ? card.plate : card.wildPhoto;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/survival"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-brass"
        >
          Survival / Foraging
        </Link>
        <Link
          href="/home"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-muted"
        >
          Back to Home
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-olive px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-brass ring-1 ring-brass">
          Wild Foraged
        </span>
        <span className="rounded-full border border-brass/70 px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-brass">
          {card.recipeBadge}
        </span>
      </div>

      <header>
        <h1 className="font-display text-3xl font-semibold uppercase tracking-[0.08em]">
          {card.commonName}
        </h1>
        <p className="mt-1 text-sm italic text-muted">{card.scientificName}</p>
      </header>

      <div className="flex items-center justify-between gap-3">
        <div className="flex rounded-full border border-line bg-recessed p-1">
          <button
            type="button"
            onClick={() => setMode("plate")}
            className={`min-h-10 whitespace-nowrap rounded-full px-3 font-display text-[10px] uppercase tracking-[0.14em] ${
              mode === "plate" ? "bg-brass text-charcoal" : "text-muted"
            }`}
          >
            Naturalist Plate
          </button>
          <button
            type="button"
            onClick={() => setMode("wild")}
            className={`min-h-10 whitespace-nowrap rounded-full px-3 font-display text-[10px] uppercase tracking-[0.14em] ${
              mode === "wild" ? "bg-brass text-charcoal" : "text-muted"
            }`}
          >
            Wild Photo
          </button>
        </div>
      </div>

      <figure className="overflow-hidden rounded-3xl border border-line bg-slate p-3">
        <div className="parchment-frame relative overflow-hidden rounded-2xl p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.src}
            alt={image.alt}
            className="mx-auto w-full object-contain"
          />
          {mode === "plate"
            ? card.callouts.map((callout) => (
                <span
                  key={callout.n}
                  className="absolute flex h-6 w-6 items-center justify-center rounded-full bg-brass font-display text-xs text-charcoal shadow"
                  style={{
                    left: `${callout.x}%`,
                    top: `${callout.y}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  {callout.n}
                </span>
              ))
            : null}
        </div>
        {mode === "plate" ? (
          <ol className="mt-3 space-y-1 text-sm text-offwhite">
            {card.callouts.map((callout) => (
              <li key={callout.n} className="flex gap-2">
                <span className="font-display text-brass">{callout.n}</span>
                <span>{callout.label}</span>
              </li>
            ))}
          </ol>
        ) : null}
        <figcaption className="mt-2 text-xs leading-5 text-muted">
          {image.caption}
        </figcaption>
      </figure>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Distinctive Features
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-offwhite">
          {card.distinctiveFeatures.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Where to Look
        </h2>
        <p className="mt-3 text-sm leading-6 text-offwhite">{card.habitat}</p>
      </section>

      <section className="rounded-3xl border border-rust bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-rust">
          Toxic Lookalikes & Safety
        </h2>
        <ul className="mt-3 space-y-3 text-sm leading-6 text-offwhite">
          {card.lookalikes.map((lookalike) => (
            <li key={lookalike.name}>
              <p className="font-semibold">
                {lookalike.name}{" "}
                <span className="font-normal italic text-muted">
                  ({lookalike.scientificName})
                </span>
              </p>
              <p className="text-muted">{lookalike.warning}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-4 space-y-2 border-t border-rust/40 pt-3 text-sm leading-6 text-offwhite">
          {card.prepRules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Used in Apothecary
        </h2>
        <ul className="mt-3 space-y-2">
          {card.recipeSlugs.map((slug) => {
            const recipe = getRecipeBySlug(slug);
            if (!recipe) {
              return null;
            }
            return (
              <li key={slug}>
                <Link
                  href={`/apothecary/${slug}`}
                  className="text-sm text-brass underline-offset-2 hover:underline"
                >
                  {recipe.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
            My Field Notes
          </h2>
          <p className="text-xs text-muted">Saved to your account</p>
        </div>
        <ul className="mt-3 space-y-2">
          {notes.map((note) => (
            <li
              key={note.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-recessed px-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-[0.12em] text-brass">
                  {new Date(note.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
                {note.locationLabel ? (
                  <p className="mt-1 font-display text-xs uppercase tracking-[0.12em] text-offwhite">
                    {note.locationLabel}
                  </p>
                ) : null}
                <p className="mt-1 text-sm text-offwhite">{note.spot}</p>
                {note.latitude != null && note.longitude != null ? (
                  <MapHandoff
                    latitude={note.latitude}
                    longitude={note.longitude}
                    accuracyMeters={note.accuracyMeters}
                    locationLabel={note.locationLabel}
                    plantName={card.commonName}
                  />
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => void deleteNote(note.id)}
                className="min-h-10 min-w-10 rounded-xl border border-line text-lg text-brass"
                aria-label="Delete field note"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-2">
          <input
            value={locationLabel}
            onChange={(event) => setLocationLabel(event.target.value)}
            placeholder='Spot name (optional), e.g. "Back creek trail"'
            className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-sm text-offwhite"
          />
          <input
            value={spot}
            onChange={(event) => setSpot(event.target.value)}
            placeholder="Log a new spot, landmark, or harvest date"
            className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-sm text-offwhite"
          />
          <button
            type="button"
            disabled={locating}
            onClick={pinMyGps}
            className="min-h-12 w-full rounded-xl border border-brass font-display text-xs uppercase tracking-[0.12em] text-brass"
          >
            {locating ? "Pinning GPS…" : "Pin My GPS"}
          </button>
          {gpsStatus ? <p className="text-sm text-muted">{gpsStatus}</p> : null}
          {gps ? (
            <div className="rounded-2xl border border-line bg-recessed px-3 py-3">
              <p className="text-sm text-offwhite">
                {formatCoordinates(gps.latitude, gps.longitude, gps.accuracyMeters)}
              </p>
              <button
                type="button"
                onClick={clearGps}
                className="mt-2 min-h-10 font-display text-[10px] uppercase tracking-[0.12em] text-muted"
              >
                Clear GPS
              </button>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setManualOpen((open) => !open)}
            className="min-h-10 w-full text-left font-display text-[10px] uppercase tracking-[0.12em] text-muted"
          >
            {manualOpen ? "Hide manual Lat / Lng" : "Enter Lat / Lng manually"}
          </button>
          {manualOpen ? (
            <div className="space-y-2 rounded-2xl border border-line bg-recessed p-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={manualLat}
                  onChange={(event) => setManualLat(event.target.value)}
                  placeholder="Latitude"
                  inputMode="decimal"
                  className="min-h-12 w-full rounded-xl border border-line bg-slate px-3 text-sm text-offwhite"
                />
                <input
                  value={manualLng}
                  onChange={(event) => setManualLng(event.target.value)}
                  placeholder="Longitude"
                  inputMode="decimal"
                  className="min-h-12 w-full rounded-xl border border-line bg-slate px-3 text-sm text-offwhite"
                />
              </div>
              <button
                type="button"
                onClick={applyManualCoordinates}
                className="min-h-11 w-full rounded-xl border border-line font-display text-[10px] uppercase tracking-[0.12em] text-brass"
              >
                Use these coordinates
              </button>
            </div>
          ) : null}
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveNote()}
            className="min-h-12 w-full rounded-xl bg-olive font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            Save Note
          </button>
        </div>
        {error ? <p className="mt-2 text-sm text-brass">{error}</p> : null}
      </section>
    </div>
  );
}
