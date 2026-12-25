import { BrandLockup } from "./BrandLockup";
import { ProfileAvatar } from "./ProfileAvatar";

type AppHeaderProps = {
  summary?: string;
  fullName?: string;
};

export function AppHeader({ summary, fullName = "" }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-header px-4 pb-3 pt-[max(0.9rem,env(safe-area-inset-top))]">
      <div className="mx-auto flex max-w-md items-start justify-between gap-3">
        <div className="min-w-0">
          <BrandLockup compact href="/home" />
          {summary ? (
            <p className="mt-2 text-xs leading-4 text-muted">{summary}</p>
          ) : null}
        </div>
        <ProfileAvatar fullName={fullName} />
      </div>
    </header>
  );
}
