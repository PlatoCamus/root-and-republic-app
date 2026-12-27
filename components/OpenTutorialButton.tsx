"use client";

import { useTutorial } from "@/components/TutorialHost";

export function OpenTutorialButton() {
  const { openTour } = useTutorial();

  return (
    <button
      type="button"
      onClick={openTour}
      className="min-h-12 w-full rounded-xl border border-line bg-recessed font-display text-sm uppercase tracking-[0.14em] text-offwhite"
    >
      App Tour / Tutorial
    </button>
  );
}
