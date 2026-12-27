"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppTutorial } from "@/components/AppTutorial";

type TutorialContextValue = {
  openTour: () => void;
};

const TutorialContext = createContext<TutorialContextValue | null>(null);

type TutorialHostProps = {
  autoOpen: boolean;
  children: ReactNode;
};

export function TutorialHost({ autoOpen, children }: TutorialHostProps) {
  const [open, setOpen] = useState(autoOpen);
  const [replay, setReplay] = useState(!autoOpen);

  const markSeen = useCallback(async () => {
    try {
      await fetch("/api/tutorial/seen", { method: "POST" });
    } catch {
      // Closing the tour still matters if the network blip is brief.
    }
  }, []);

  const dismiss = useCallback(() => {
    setOpen(false);
    void markSeen();
  }, [markSeen]);

  const openTour = useCallback(() => {
    setReplay(true);
    setOpen(true);
  }, []);

  const value = useMemo(() => ({ openTour }), [openTour]);

  return (
    <TutorialContext.Provider value={value}>
      {children}
      <AppTutorial open={open} replay={replay} onDismiss={dismiss} />
    </TutorialContext.Provider>
  );
}

export function useTutorial() {
  const context = useContext(TutorialContext);
  if (!context) {
    throw new Error("useTutorial must be used within TutorialHost.");
  }
  return context;
}
