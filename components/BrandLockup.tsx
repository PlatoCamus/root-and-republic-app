import Image from "next/image";
import Link from "next/link";

type BrandLockupProps = {
  compact?: boolean;
  href?: string;
};

export function BrandLockup({ compact = false, href }: BrandLockupProps) {
  const lockup = compact ? (
    <div className="flex items-center gap-3">
      <Image
        src="/images/r-icon-dark.png"
        alt="Root & Republic"
        width={36}
        height={40}
        className="h-9 w-auto"
        priority
      />
      <div>
        <p className="whitespace-nowrap font-display text-base font-semibold uppercase tracking-[0.08em] text-offwhite">
          Root & Republic
        </p>
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center text-center">
      <Image
        src="/images/logo-primary-dark.png"
        alt="Root & Republic"
        width={220}
        height={172}
        className="h-auto w-[210px]"
        priority
      />
      <p className="mt-3 font-display text-xs font-medium uppercase tracking-[0.28em] text-muted">
        Practical Self-Reliance
      </p>
    </div>
  );

  if (!href) {
    return lockup;
  }

  return (
    <Link href={href} aria-label="Go to home" className="inline-flex min-w-0">
      {lockup}
    </Link>
  );
}
