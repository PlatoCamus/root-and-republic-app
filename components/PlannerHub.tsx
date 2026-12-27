"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PlantingCalendar } from "@/components/PlantingCalendar";
import { YardPlanner } from "@/components/YardPlanner";

type PlannerHubProps = {
  defaultAddress: string;
};

export function PlannerHub({ defaultAddress }: PlannerHubProps) {
  const searchParams = useSearchParams();
  const initial =
    searchParams.get("view") === "calendar" ? "calendar" : "canvas";
  const [view, setView] = useState<"canvas" | "calendar">(initial);

  return (
    <div>
      <div className="px-4 pt-4">
        <div className="flex rounded-full border border-line bg-recessed p-1">
          <button
            type="button"
            onClick={() => setView("canvas")}
            className={`min-h-11 flex-1 rounded-full font-display text-xs uppercase tracking-[0.14em] ${
              view === "canvas" ? "bg-brass text-charcoal" : "text-muted"
            }`}
          >
            Yard Canvas
          </button>
          <button
            type="button"
            onClick={() => setView("calendar")}
            className={`min-h-11 flex-1 rounded-full font-display text-xs uppercase tracking-[0.14em] ${
              view === "calendar" ? "bg-brass text-charcoal" : "text-muted"
            }`}
          >
            Planting Calendar
          </button>
        </div>
      </div>
      {view === "canvas" ? (
        <YardPlanner defaultAddress={defaultAddress} />
      ) : (
        <PlantingCalendar />
      )}
    </div>
  );
}
