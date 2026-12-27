"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { TutorialIllustration } from "@/components/TutorialIllustrations";
import {
  TUTORIAL_SLIDES,
  isLastTutorialSlide,
  nextTutorialIndex,
  previousTutorialIndex,
  tutorialPrimaryActionLabel,
  tutorialSlideCount,
  tutorialSwipeDelta,
} from "@/lib/tutorial";

type AppTutorialProps = {
  open: boolean;
  replay: boolean;
  onDismiss: () => void;
};

export function AppTutorial({ open, replay, onDismiss }: AppTutorialProps) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const slideCount = tutorialSlideCount();
  const slide = TUTORIAL_SLIDES[index] ?? TUTORIAL_SLIDES[0];
  const lastSlide = isLastTutorialSlide(index);

  useEffect(() => {
    if (open) {
      setIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onDismiss();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (lastSlide) {
          onDismiss();
        } else {
          setIndex((current) => nextTutorialIndex(current));
        }
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((current) => previousTutorialIndex(current));
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, lastSlide, onDismiss]);

  if (!open || !slide) {
    return null;
  }

  function goNext() {
    if (lastSlide) {
      onDismiss();
      return;
    }
    setIndex((current) => nextTutorialIndex(current));
  }

  function goBack() {
    setIndex((current) => previousTutorialIndex(current));
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (startX == null || endX == null) {
      return;
    }
    const direction = tutorialSwipeDelta(startX, endX);
    if (direction === "next") {
      goNext();
    }
    if (direction === "previous") {
      goBack();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/92 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-tutorial-title"
    >
      <div
        className="flex max-h-[min(42rem,100%)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-line bg-slate shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4">
          <p className="font-display text-[11px] uppercase tracking-[0.18em] text-muted">
            Quick Tour · {index + 1} / {slideCount}
          </p>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-10 rounded-full px-3 font-display text-xs uppercase tracking-[0.16em] text-brass"
          >
            Skip
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <TutorialIllustration slideId={slide.id} />
          <h2
            id="app-tutorial-title"
            className="mt-4 font-display text-2xl font-semibold uppercase tracking-[0.06em] text-offwhite"
          >
            {slide.title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">{slide.body}</p>
        </div>

        <div className="border-t border-line px-4 py-4">
          <div className="mb-4 flex items-center justify-center gap-2" aria-hidden="true">
            {TUTORIAL_SLIDES.map((item, slideIndex) => (
              <span
                key={item.id}
                className={`h-2 rounded-full ${
                  slideIndex === index ? "w-5 bg-brass" : "w-2 bg-line"
                }`}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={goBack}
              disabled={index === 0}
              className="min-h-12 rounded-xl border border-line bg-recessed font-display text-sm uppercase tracking-[0.14em] text-offwhite disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={goNext}
              className="min-h-12 rounded-xl bg-olive font-display text-sm uppercase tracking-[0.14em] text-offwhite"
            >
              {tutorialPrimaryActionLabel(replay, lastSlide)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
