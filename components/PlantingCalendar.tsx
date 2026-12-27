"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { GROW_CARDS, getGrowCard } from "@/lib/farming";
import {
  formatMonthDay,
  USDA_ZONE_OPTIONS,
  type ClimateEstimate,
} from "@/lib/frost";
import {
  monthAgenda,
  MONTH_LABELS,
  scheduleCrops,
  segmentStyle,
  todayMarkerPercent,
} from "@/lib/planting-calendar";

type PlannedCrop = { cropSlug: string };

type ClimateResponse = {
  climate?: ClimateEstimate;
  crops?: PlannedCrop[];
  error?: string;
};

export function PlantingCalendar() {
  const year = new Date().getFullYear();
  const [climate, setClimate] = useState<ClimateEstimate | null>(null);
  const [cropSlugs, setCropSlugs] = useState<string[]>([]);
  const [view, setView] = useState<"gantt" | "month">("gantt");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [zone, setZone] = useState("6b");
  const [lastFrost, setLastFrost] = useState("04-20");
  const [firstFrost, setFirstFrost] = useState("10-15");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const ganttRef = useRef<HTMLDivElement>(null);

  async function load() {
    const response = await fetch("/api/planner/climate");
    const payload = (await response.json()) as ClimateResponse;
    if (!response.ok || !payload.climate) {
      setError(payload.error || "Could not load the planting calendar.");
      return;
    }
    setClimate(payload.climate);
    setZone(payload.climate.usdaZone);
    setLastFrost(payload.climate.lastSpringFrost);
    setFirstFrost(payload.climate.firstFallFrost);
    setCropSlugs((payload.crops ?? []).map((crop) => crop.cropSlug));
    setError("");
  }

  useEffect(() => {
    void load();
  }, []);

  const schedules = useMemo(() => {
    if (!climate) {
      return [];
    }
    return scheduleCrops(cropSlugs, climate, year);
  }, [climate, cropSlugs, year]);

  const agenda = useMemo(() => monthAgenda(schedules, year), [schedules, year]);
  const todayLeft = todayMarkerPercent(new Date(), year);

  useEffect(() => {
    if (view !== "gantt" || todayLeft == null || !ganttRef.current) {
      return;
    }
    const scroller = ganttRef.current;
    const target = (todayLeft / 100) * scroller.scrollWidth - scroller.clientWidth * 0.45;
    scroller.scrollLeft = Math.max(0, target);
  }, [todayLeft, view, schedules.length]);

  async function saveOverride() {
    setSaving(true);
    try {
      const response = await fetch("/api/planner/climate", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usdaZone: zone,
          lastSpringFrost: lastFrost,
          firstFallFrost: firstFrost,
        }),
      });
      const payload = (await response.json()) as ClimateResponse;
      if (!response.ok || !payload.climate) {
        setError(payload.error || "Could not save frost dates.");
        return;
      }
      setClimate(payload.climate);
    } finally {
      setSaving(false);
    }
  }

  async function addCrop(slug: string) {
    const response = await fetch("/api/farming/planned-crops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cropSlug: slug }),
    });
    const payload = (await response.json()) as { crops?: PlannedCrop[]; error?: string };
    if (!response.ok || !payload.crops) {
      setError(payload.error || "Could not add that crop.");
      return;
    }
    setCropSlugs(payload.crops.map((crop) => crop.cropSlug));
    setPickerOpen(false);
  }

  async function removeCrop(slug: string) {
    const response = await fetch(
      `/api/farming/planned-crops?cropSlug=${encodeURIComponent(slug)}`,
      { method: "DELETE" },
    );
    const payload = (await response.json()) as { crops?: PlannedCrop[]; error?: string };
    if (!response.ok || !payload.crops) {
      setError(payload.error || "Could not remove that crop.");
      return;
    }
    setCropSlugs(payload.crops.map((crop) => crop.cropSlug));
  }

  if (!climate && !error) {
    return (
      <div className="mx-4 mt-5 flex h-40 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
        Loading planting calendar…
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 py-5">
      <section className="rounded-3xl border border-line bg-slate p-4">
        <p className="font-display text-xs uppercase tracking-[0.16em] text-muted">
          Region & Frost Dates
        </p>
        <p className="mt-2 text-sm text-offwhite">
          USDA Zone {climate?.usdaZone} · Last spring frost{" "}
          {climate ? formatMonthDay(climate.lastSpringFrost) : "—"} · First fall
          frost {climate ? formatMonthDay(climate.firstFallFrost) : "—"}
        </p>
        <p className="mt-1 text-xs text-muted">{climate?.label}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <label className="text-xs text-muted">
            Zone
            <select
              value={zone}
              onChange={(event) => setZone(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-recessed px-2 text-sm text-offwhite"
            >
              {USDA_ZONE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-muted">
            Last frost
            <input
              value={lastFrost}
              onChange={(event) => setLastFrost(event.target.value)}
              placeholder="MM-DD"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-recessed px-2 text-sm text-offwhite"
            />
          </label>
          <label className="text-xs text-muted">
            First frost
            <input
              value={firstFrost}
              onChange={(event) => setFirstFrost(event.target.value)}
              placeholder="MM-DD"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-recessed px-2 text-sm text-offwhite"
            />
          </label>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void saveOverride()}
          className="mt-3 min-h-11 w-full rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
        >
          {saving ? "Saving" : "Save Frost Override"}
        </button>
      </section>

      <div className="flex items-center justify-between gap-3">
        <div className="flex rounded-full border border-line bg-recessed p-1">
          <button
            type="button"
            onClick={() => setView("gantt")}
            className={`min-h-10 rounded-full px-3 font-display text-[10px] uppercase tracking-[0.14em] ${
              view === "gantt" ? "bg-brass text-charcoal" : "text-muted"
            }`}
          >
            Gantt
          </button>
          <button
            type="button"
            onClick={() => setView("month")}
            className={`min-h-10 rounded-full px-3 font-display text-[10px] uppercase tracking-[0.14em] ${
              view === "month" ? "bg-brass text-charcoal" : "text-muted"
            }`}
          >
            By Month
          </button>
        </div>
        <button
          type="button"
          onClick={() => setPickerOpen((open) => !open)}
          className="min-h-11 rounded-xl bg-olive px-3 font-display text-xs uppercase tracking-[0.12em] text-offwhite"
        >
          + Add Crop
        </button>
      </div>

      {pickerOpen ? (
        <section className="rounded-3xl border border-line bg-slate p-4">
          <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
            Add a Grow Card
          </h2>
          <ul className="mt-3 space-y-2">
            {GROW_CARDS.filter((card) => !cropSlugs.includes(card.slug)).map(
              (card) => (
                <li key={card.slug}>
                  <button
                    type="button"
                    onClick={() => void addCrop(card.slug)}
                    className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line px-3 text-left text-sm text-offwhite"
                  >
                    <span>{card.commonName}</span>
                    <span className="text-brass">Add</span>
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ) : null}

      {error ? <p className="text-sm text-brass">{error}</p> : null}

      {cropSlugs.length === 0 ? (
        <p className="text-sm text-muted">
          No crops planned yet. Add a grow card here or from the Farming Guide.
        </p>
      ) : null}

      {view === "gantt" && schedules.length > 0 ? (
        <section className="rounded-3xl border border-line bg-slate p-3">
          <div className="mb-2 flex gap-3 text-[10px] uppercase tracking-[0.12em] text-muted">
            <span className="text-brass">Plant</span>
            <span className="text-olive">Growing</span>
            <span className="text-sage">Harvest</span>
          </div>
          <div className="flex">
            <div className="w-24 shrink-0 space-y-2 pr-2">
              <div className="h-6" />
              {schedules.map((schedule) => (
                <Link
                  key={schedule.slug}
                  href={`/farming/${schedule.slug}`}
                  className="flex h-10 items-center text-xs font-semibold text-offwhite"
                >
                  {schedule.name}
                </Link>
              ))}
            </div>
            <div ref={ganttRef} className="gantt-scroll min-w-0 flex-1">
              <div className="relative min-w-[42rem]">
                <div className="grid h-6 grid-cols-12 text-center font-display text-[10px] uppercase tracking-[0.12em] text-muted">
                  {MONTH_LABELS.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
                {todayLeft != null ? (
                  <div
                    className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-brass"
                    style={{ left: `${todayLeft}%` }}
                    title="Today"
                  >
                    <span className="absolute -top-0 left-1 font-display text-[9px] uppercase tracking-[0.12em] text-brass">
                      Today
                    </span>
                  </div>
                ) : null}
                <div className="space-y-2">
                  {schedules.map((schedule) => (
                    <div
                      key={schedule.slug}
                      className="relative h-10 rounded-lg bg-recessed"
                    >
                      {schedule.segments.map((segment, index) => {
                        const style = segmentStyle(segment, year);
                        const color =
                          segment.phase === "plant"
                            ? "bg-brass"
                            : segment.phase === "grow"
                              ? "bg-olive"
                              : "bg-sage";
                        return (
                          <Link
                            key={`${segment.phase}-${index}`}
                            href={`/farming/${schedule.slug}`}
                            className={`absolute top-2 h-6 rounded-full ${color}`}
                            style={style}
                            aria-label={`${schedule.name} ${segment.phase}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {view === "month" ? (
        <div className="space-y-3">
          {agenda.map((row) => (
            <section
              key={row.month}
              className="rounded-3xl border border-line bg-slate p-4"
            >
              <h2 className="font-display text-sm uppercase tracking-[0.16em] text-brass">
                {row.label}
              </h2>
              {row.plant.length > 0 ? (
                <div className="mt-3">
                  <p className="text-xs uppercase tracking-[0.12em] text-muted">
                    Plant this month
                  </p>
                  <ul className="mt-1 space-y-1">
                    {row.plant.map((item) => (
                      <li key={`plant-${item.slug}`}>
                        <Link
                          href={`/farming/${item.slug}`}
                          className="text-sm text-offwhite"
                        >
                          {item.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {row.harvest.length > 0 ? (
                <div className="mt-3">
                  <p className="text-xs uppercase tracking-[0.12em] text-muted">
                    Harvest this month
                  </p>
                  <ul className="mt-1 space-y-1">
                    {row.harvest.map((item) => (
                      <li key={`harvest-${item.slug}`}>
                        <Link
                          href={`/farming/${item.slug}`}
                          className="text-sm text-offwhite"
                        >
                          {item.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ))}
        </div>
      ) : null}

      {cropSlugs.length > 0 ? (
        <section className="rounded-3xl border border-line bg-slate p-4">
          <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
            Planned Crops
          </h2>
          <ul className="mt-3 space-y-2">
            {cropSlugs.map((slug) => {
              const card = getGrowCard(slug);
              return (
                <li
                  key={slug}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-recessed px-3 py-2"
                >
                  <Link href={`/farming/${slug}`} className="text-sm text-offwhite">
                    {card?.commonName ?? slug}
                  </Link>
                  <button
                    type="button"
                    onClick={() => void removeCrop(slug)}
                    className="min-h-10 min-w-10 rounded-xl border border-line text-lg text-brass"
                    aria-label={`Remove ${card?.commonName ?? slug}`}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
