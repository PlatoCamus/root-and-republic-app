import type { ReactNode } from "react";
import type { CropKey } from "@/lib/yard-crops";

type CropIconProps = {
  crop: CropKey;
  size?: number;
  className?: string;
  title?: string;
};

const STROKE = "#f6f8f2";
const BRASS = "#c48a3a";
const OLIVE = "#9aa584";

function IconFrame({
  size,
  className,
  title,
  children,
}: {
  size: number;
  className?: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function CropIcon({ crop, size = 22, className, title }: CropIconProps) {
  if (crop === "none") {
    return null;
  }

  if (crop === "corn") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <path d="M16 28 V12" stroke={OLIVE} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 18 C10 16 8 12 9 8" stroke={OLIVE} strokeWidth="1.6" />
        <path d="M16 18 C22 16 24 12 23 8" stroke={OLIVE} strokeWidth="1.6" />
        <rect x="13" y="6" width="6" height="12" rx="3" stroke={BRASS} strokeWidth="1.7" />
        <path d="M14.5 9 H17.5 M14.5 12 H17.5 M14.5 15 H17.5" stroke={BRASS} strokeWidth="1.1" />
      </IconFrame>
    );
  }

  if (crop === "tomato") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <circle cx="16" cy="18" r="8" stroke={BRASS} strokeWidth="1.8" />
        <path d="M16 10 C16 7 18 5 20 5" stroke={OLIVE} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M12 11 C14 9 18 9 20 11" stroke={OLIVE} strokeWidth="1.6" />
      </IconFrame>
    );
  }

  if (crop === "potato") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <ellipse cx="16" cy="17" rx="9" ry="7" stroke={BRASS} strokeWidth="1.8" />
        <circle cx="12" cy="16" r="0.9" fill={STROKE} />
        <circle cx="18" cy="15" r="0.9" fill={STROKE} />
        <circle cx="16" cy="20" r="0.9" fill={STROKE} />
      </IconFrame>
    );
  }

  if (crop === "garlic") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <path
          d="M16 6 C16 10 12 12 11 17 C10 22 13 26 16 26 C19 26 22 22 21 17 C20 12 16 10 16 6 Z"
          stroke={STROKE}
          strokeWidth="1.7"
        />
        <path d="M16 12 V25" stroke={OLIVE} strokeWidth="1.3" />
        <path d="M13 16 C14 18 14 22 13.5 24" stroke={OLIVE} strokeWidth="1.2" />
        <path d="M19 16 C18 18 18 22 18.5 24" stroke={OLIVE} strokeWidth="1.2" />
      </IconFrame>
    );
  }

  if (crop === "herbs") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <path d="M16 27 V14" stroke={OLIVE} strokeWidth="1.7" strokeLinecap="round" />
        <path d="M16 16 C11 15 9 11 11 8 C14 10 16 13 16 16 Z" stroke={OLIVE} strokeWidth="1.5" />
        <path d="M16 18 C21 17 23 13 21 10 C18 12 16 15 16 18 Z" stroke={BRASS} strokeWidth="1.5" />
        <path d="M16 13 C14 10 16 6 18 7 C18 10 17 12 16 13 Z" stroke={STROKE} strokeWidth="1.4" />
      </IconFrame>
    );
  }

  if (crop === "peppers") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <path
          d="M13 12 C10 14 10 22 14 25 C16 26.5 19 25 20 22 C22 17 20 13 17 12"
          stroke={BRASS}
          strokeWidth="1.7"
        />
        <path d="M16 12 C16 8 18 6 20 7" stroke={OLIVE} strokeWidth="1.6" strokeLinecap="round" />
      </IconFrame>
    );
  }

  if (crop === "squash") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <ellipse cx="16" cy="18" rx="10" ry="7" stroke={BRASS} strokeWidth="1.7" />
        <path d="M16 11 V25 M11 13 C12 18 12 22 11 24 M21 13 C20 18 20 22 21 24" stroke={OLIVE} strokeWidth="1.2" />
        <path d="M16 11 C16 8 18 6 20 7" stroke={OLIVE} strokeWidth="1.5" strokeLinecap="round" />
      </IconFrame>
    );
  }

  if (crop === "beans") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <path
          d="M8 20 C10 12 18 8 24 12 C22 16 16 18 14 24 C11 23 8 22 8 20 Z"
          stroke={OLIVE}
          strokeWidth="1.7"
        />
        <circle cx="13" cy="18" r="1.3" stroke={BRASS} strokeWidth="1.2" />
        <circle cx="17" cy="15.5" r="1.3" stroke={BRASS} strokeWidth="1.2" />
        <circle cx="20.5" cy="13.5" r="1.3" stroke={BRASS} strokeWidth="1.2" />
      </IconFrame>
    );
  }

  if (crop === "berries") {
    return (
      <IconFrame size={size} className={className} title={title}>
        <circle cx="12" cy="18" r="4" stroke={BRASS} strokeWidth="1.6" />
        <circle cx="20" cy="18" r="4" stroke={BRASS} strokeWidth="1.6" />
        <circle cx="16" cy="13" r="4" stroke={BRASS} strokeWidth="1.6" />
        <path d="M16 9 C16 6 18 5 20 6" stroke={OLIVE} strokeWidth="1.5" strokeLinecap="round" />
      </IconFrame>
    );
  }

  return (
    <IconFrame size={size} className={className} title={title}>
      <path d="M8 22 C10 14 14 10 16 8 C18 12 22 14 24 22" stroke={OLIVE} strokeWidth="1.6" />
      <circle cx="12" cy="20" r="2.2" stroke={BRASS} strokeWidth="1.4" />
      <circle cx="20" cy="19" r="2.4" stroke={BRASS} strokeWidth="1.4" />
      <path d="M16 16 V24" stroke={STROKE} strokeWidth="1.4" />
    </IconFrame>
  );
}

export function CropIconSvg({
  crop,
  x,
  y,
  size,
}: {
  crop: CropKey;
  x: number;
  y: number;
  size: number;
}) {
  if (crop === "none") {
    return null;
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 32})`} pointerEvents="none">
      {crop === "corn" ? (
        <>
          <path d="M16 28 V12" stroke={OLIVE} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M16 18 C10 16 8 12 9 8" stroke={OLIVE} strokeWidth="1.6" />
          <path d="M16 18 C22 16 24 12 23 8" stroke={OLIVE} strokeWidth="1.6" />
          <rect x="13" y="6" width="6" height="12" rx="3" stroke={BRASS} strokeWidth="1.7" fill="none" />
        </>
      ) : null}
      {crop === "tomato" ? (
        <>
          <circle cx="16" cy="18" r="8" stroke={BRASS} strokeWidth="1.8" fill="none" />
          <path d="M16 10 C16 7 18 5 20 5" stroke={OLIVE} strokeWidth="1.6" fill="none" />
          <path d="M12 11 C14 9 18 9 20 11" stroke={OLIVE} strokeWidth="1.6" fill="none" />
        </>
      ) : null}
      {crop === "potato" ? (
        <>
          <ellipse cx="16" cy="17" rx="9" ry="7" stroke={BRASS} strokeWidth="1.8" fill="none" />
          <circle cx="12" cy="16" r="0.9" fill={STROKE} />
          <circle cx="18" cy="15" r="0.9" fill={STROKE} />
          <circle cx="16" cy="20" r="0.9" fill={STROKE} />
        </>
      ) : null}
      {crop === "garlic" ? (
        <path
          d="M16 6 C16 10 12 12 11 17 C10 22 13 26 16 26 C19 26 22 22 21 17 C20 12 16 10 16 6 Z"
          stroke={STROKE}
          strokeWidth="1.7"
          fill="none"
        />
      ) : null}
      {crop === "herbs" ? (
        <>
          <path d="M16 27 V14" stroke={OLIVE} strokeWidth="1.7" />
          <path d="M16 16 C11 15 9 11 11 8 C14 10 16 13 16 16 Z" stroke={OLIVE} strokeWidth="1.5" fill="none" />
          <path d="M16 18 C21 17 23 13 21 10 C18 12 16 15 16 18 Z" stroke={BRASS} strokeWidth="1.5" fill="none" />
        </>
      ) : null}
      {crop === "peppers" ? (
        <>
          <path
            d="M13 12 C10 14 10 22 14 25 C16 26.5 19 25 20 22 C22 17 20 13 17 12"
            stroke={BRASS}
            strokeWidth="1.7"
            fill="none"
          />
          <path d="M16 12 C16 8 18 6 20 7" stroke={OLIVE} strokeWidth="1.6" fill="none" />
        </>
      ) : null}
      {crop === "squash" ? (
        <>
          <ellipse cx="16" cy="18" rx="10" ry="7" stroke={BRASS} strokeWidth="1.7" fill="none" />
          <path d="M16 11 V25" stroke={OLIVE} strokeWidth="1.2" />
        </>
      ) : null}
      {crop === "beans" ? (
        <path
          d="M8 20 C10 12 18 8 24 12 C22 16 16 18 14 24 C11 23 8 22 8 20 Z"
          stroke={OLIVE}
          strokeWidth="1.7"
          fill="none"
        />
      ) : null}
      {crop === "berries" ? (
        <>
          <circle cx="12" cy="18" r="4" stroke={BRASS} strokeWidth="1.6" fill="none" />
          <circle cx="20" cy="18" r="4" stroke={BRASS} strokeWidth="1.6" fill="none" />
          <circle cx="16" cy="13" r="4" stroke={BRASS} strokeWidth="1.6" fill="none" />
        </>
      ) : null}
      {crop === "mixed_veg" ? (
        <>
          <path d="M8 22 C10 14 14 10 16 8 C18 12 22 14 24 22" stroke={OLIVE} strokeWidth="1.6" fill="none" />
          <circle cx="12" cy="20" r="2.2" stroke={BRASS} strokeWidth="1.4" fill="none" />
          <circle cx="20" cy="19" r="2.4" stroke={BRASS} strokeWidth="1.4" fill="none" />
        </>
      ) : null}
    </g>
  );
}
