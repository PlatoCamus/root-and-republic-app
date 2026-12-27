import type { ReactNode } from "react";
import type { TutorialSlideId } from "@/lib/tutorial";

const CHARCOAL = "#1E1D1A";
const SLATE = "#2B2A25";
const LINE = "#3E3D36";
const OFFWHITE = "#F6F8F2";
const MUTED = "#A8AA9E";
const OLIVE = "#636B58";
const BRASS = "#C48A3A";

type IllustrationProps = {
  slideId: TutorialSlideId;
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 280 168"
      role="img"
      aria-hidden="true"
      className="h-auto w-full"
    >
      <rect width="280" height="168" rx="18" fill={SLATE} />
      <rect
        x="1"
        y="1"
        width="278"
        height="166"
        rx="17"
        fill="none"
        stroke={LINE}
      />
      {children}
    </svg>
  );
}

function WelcomeArt() {
  return (
    <Frame>
      <rect x="22" y="22" width="236" height="124" rx="12" fill={CHARCOAL} />
      <rect x="34" y="34" width="92" height="10" rx="5" fill={OLIVE} />
      <circle cx="232" cy="40" r="12" fill={OLIVE} />
      <circle cx="232" cy="37" r="3.2" fill={OFFWHITE} />
      <path
        d="M225.5 47.5c1.4-3.2 3.6-4.6 6.5-4.6s5.1 1.4 6.5 4.6"
        fill="none"
        stroke={OFFWHITE}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="34" y="56" width="212" height="28" rx="8" fill={SLATE} stroke={LINE} />
      <rect x="34" y="90" width="212" height="28" rx="8" fill={SLATE} stroke={LINE} />
      <rect x="46" y="66" width="70" height="8" rx="4" fill={OFFWHITE} />
      <rect x="46" y="100" width="86" height="8" rx="4" fill={OFFWHITE} />
      <rect x="34" y="126" width="100" height="10" rx="5" fill={BRASS} />
      <rect x="146" y="126" width="100" height="10" rx="5" fill={LINE} />
    </Frame>
  );
}

function ApothecaryArt() {
  return (
    <Frame>
      <rect x="28" y="28" width="92" height="112" rx="12" fill={CHARCOAL} />
      <rect x="42" y="44" width="64" height="8" rx="4" fill={OFFWHITE} />
      <rect x="42" y="60" width="48" height="6" rx="3" fill={MUTED} />
      <rect x="42" y="78" width="40" height="14" rx="7" fill={OLIVE} />
      <rect x="42" y="98" width="46" height="14" rx="7" fill={OLIVE} />
      <rect x="42" y="118" width="36" height="14" rx="7" fill={BRASS} />
      <rect x="132" y="28" width="120" height="112" rx="12" fill={CHARCOAL} />
      <rect x="146" y="44" width="70" height="8" rx="4" fill={OFFWHITE} />
      <rect x="146" y="64" width="92" height="18" rx="6" fill={SLATE} stroke={LINE} />
      <rect x="146" y="88" width="92" height="18" rx="6" fill={SLATE} stroke={LINE} />
      <rect x="146" y="112" width="92" height="18" rx="6" fill={SLATE} stroke={LINE} />
      <circle cx="158" cy="73" r="4" fill={BRASS} />
      <circle cx="158" cy="97" r="4" fill={OLIVE} />
      <circle cx="158" cy="121" r="4" fill={MUTED} />
    </Frame>
  );
}

function ForagingArt() {
  return (
    <Frame>
      <rect x="24" y="24" width="108" height="120" rx="10" fill="#EFE9D8" />
      <ellipse cx="78" cy="78" rx="28" ry="36" fill={OLIVE} />
      <ellipse cx="78" cy="70" rx="16" ry="22" fill="#B7B07A" />
      <rect x="48" y="124" width="60" height="8" rx="4" fill="#5A4A2A" />
      <rect x="144" y="24" width="112" height="72" rx="10" fill={CHARCOAL} />
      <circle cx="176" cy="58" r="16" fill={OLIVE} />
      <path
        d="M176 46c8 6 8 18 0 24-8-6-8-18 0-24z"
        fill={BRASS}
      />
      <rect x="200" y="46" width="42" height="8" rx="4" fill={OFFWHITE} />
      <rect x="200" y="60" width="32" height="6" rx="3" fill={MUTED} />
      <rect x="144" y="106" width="112" height="38" rx="10" fill={CHARCOAL} />
      <circle cx="164" cy="125" r="8" fill={BRASS} />
      <circle cx="164" cy="125" r="3" fill={CHARCOAL} />
      <rect x="180" y="118" width="60" height="7" rx="3.5" fill={OFFWHITE} />
      <rect x="180" y="130" width="44" height="6" rx="3" fill={MUTED} />
    </Frame>
  );
}

function FarmingArt() {
  return (
    <Frame>
      <rect x="22" y="26" width="236" height="28" rx="8" fill={CHARCOAL} />
      <rect x="34" y="36" width="70" height="8" rx="4" fill={OFFWHITE} />
      <rect x="168" y="34" width="76" height="12" rx="6" fill={OLIVE} />
      <rect x="22" y="64" width="236" height="78" rx="10" fill={CHARCOAL} />
      <rect x="36" y="78" width="48" height="8" rx="4" fill={MUTED} />
      <rect x="96" y="76" width="86" height="12" rx="6" fill={BRASS} />
      <rect x="36" y="100" width="48" height="8" rx="4" fill={MUTED} />
      <rect x="118" y="98" width="72" height="12" rx="6" fill={OLIVE} />
      <rect x="36" y="122" width="48" height="8" rx="4" fill={MUTED} />
      <rect x="86" y="120" width="108" height="12" rx="6" fill={BRASS} />
    </Frame>
  );
}

function YardArt() {
  return (
    <Frame>
      <rect x="28" y="22" width="224" height="124" rx="12" fill={CHARCOAL} />
      <path
        d="M52 118 L78 42 L214 50 L232 122 Z"
        fill={OLIVE}
        opacity="0.55"
        stroke={BRASS}
        strokeWidth="2"
      />
      <rect x="92" y="62" width="36" height="28" rx="3" fill={SLATE} stroke={LINE} />
      <rect x="140" y="78" width="42" height="26" rx="3" fill={SLATE} stroke={BRASS} />
      <circle cx="176" cy="58" r="10" fill={BRASS} />
      <rect x="58" y="86" width="22" height="16" rx="2" fill="#9E472A" />
    </Frame>
  );
}

export function TutorialIllustration({ slideId }: IllustrationProps) {
  switch (slideId) {
    case "welcome":
      return <WelcomeArt />;
    case "apothecary":
      return <ApothecaryArt />;
    case "foraging":
      return <ForagingArt />;
    case "farming":
      return <FarmingArt />;
    case "yard":
      return <YardArt />;
  }
}
