"use client";

import { useTutorial } from "@/components/TutorialHost";

export function TourButton() {
  const { openTour } = useTutorial();

  return (
    <button
      type="button"
      onClick={openTour}
      aria-label="Open app tour"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-recessed font-display text-lg leading-none text-brass"
    >
      ?
    </button>
  );
}
