import { BrandLockup } from "./BrandLockup";

type AppHeaderProps = {
  summary?: string;
};

export function AppHeader({ summary }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-header px-4 pb-3 pt-[max(0.9rem,env(safe-area-inset-top))]">
      <div className="mx-auto max-w-md">
        <BrandLockup compact />
        {summary ? (
          <p className="mt-2 text-xs leading-4 text-muted">{summary}</p>
        ) : null}
      </div>
    </header>
  );
}
