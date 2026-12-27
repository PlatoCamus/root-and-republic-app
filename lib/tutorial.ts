export const TUTORIAL_SWIPE_THRESHOLD_PX = 48;

export type TutorialSlideId =
  | "welcome"
  | "apothecary"
  | "foraging"
  | "farming"
  | "yard";

export type TutorialSlide = {
  id: TutorialSlideId;
  title: string;
  body: string;
};

export const TUTORIAL_SLIDES: readonly TutorialSlide[] = [
  {
    id: "welcome",
    title: "Welcome to Root & Republic",
    body: "Home is your Field Guides hub. Planner is your homestead workspace. Those two tabs sit at the bottom. Your account and settings live under the initials in the top-right.",
  },
  {
    id: "apothecary",
    title: "Apothecary & Shopping List",
    body: "Ten household folk remedies scale to your family size and timeframe. Ingredients are tagged Forageable, Growable, or Pantry, and they feed one Shopping List you can filter by source.",
  },
  {
    id: "foraging",
    title: "Survival Foraging & GPS Pins",
    body: "Each plant card has a public-domain naturalist plate, a wild photo, and toxic lookalike warnings. Pin My GPS saves a private Field Note that opens in Apple Maps or Google Maps.",
  },
  {
    id: "farming",
    title: "Farming Grow Cards & Planting Calendar",
    body: "Grow cards are timed to frost dates. Add a crop and it lands on the Planner Gantt and By Month schedule, using your yard's estimated frost dates.",
  },
  {
    id: "yard",
    title: "Yard Blueprint Canvas",
    body: "Trace your yard on satellite view, exclude the house or driveway, then arrange beds, coops, and crops on a full-screen 2D blueprint you can rotate.",
  },
];

export function tutorialSlideCount(
  slides: readonly TutorialSlide[] = TUTORIAL_SLIDES,
): number {
  return slides.length;
}

export function clampTutorialIndex(
  index: number,
  slides: readonly TutorialSlide[] = TUTORIAL_SLIDES,
): number {
  if (slides.length === 0) {
    return 0;
  }
  if (index < 0) {
    return 0;
  }
  if (index >= slides.length) {
    return slides.length - 1;
  }
  return index;
}

export function nextTutorialIndex(
  index: number,
  slides: readonly TutorialSlide[] = TUTORIAL_SLIDES,
): number {
  return clampTutorialIndex(index + 1, slides);
}

export function previousTutorialIndex(
  index: number,
  slides: readonly TutorialSlide[] = TUTORIAL_SLIDES,
): number {
  return clampTutorialIndex(index - 1, slides);
}

export function isLastTutorialSlide(
  index: number,
  slides: readonly TutorialSlide[] = TUTORIAL_SLIDES,
): boolean {
  return slides.length > 0 && clampTutorialIndex(index, slides) === slides.length - 1;
}

export function shouldAutoLaunchTutorial(
  tutorialSeenAt: Date | string | null | undefined,
): boolean {
  return tutorialSeenAt == null;
}

export function tutorialPrimaryActionLabel(
  isReplay: boolean,
  isLastSlide: boolean,
): string {
  if (!isLastSlide) {
    return "Next";
  }
  return isReplay ? "Done" : "Get Started";
}

export function tutorialSwipeDelta(
  startX: number,
  endX: number,
  thresholdPx: number = TUTORIAL_SWIPE_THRESHOLD_PX,
): "next" | "previous" | null {
  const delta = endX - startX;
  if (delta <= -thresholdPx) {
    return "next";
  }
  if (delta >= thresholdPx) {
    return "previous";
  }
  return null;
}
