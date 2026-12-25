import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { FIELD_GUIDES } from "@/lib/guides";
import {
  profileSummary,
  quickStartDetail,
  quickStartMessage,
} from "@/lib/profile";

export default async function HomePage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/home", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  const profile = session.profile;

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader
        summary={profileSummary(profile)}
        fullName={profile.full_name}
      />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <section className="rounded-2xl border border-brass bg-brass px-4 py-4 text-charcoal">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em]">
            Quick Start
          </p>
          <p className="mt-1 text-base font-semibold leading-6">
            {quickStartMessage(profile)}
          </p>
          <p className="mt-1 text-sm leading-5">{quickStartDetail(profile)}</p>
        </section>

        <h2 className="mt-6 font-display text-sm uppercase tracking-[0.18em] text-muted">
          Field Guides
        </h2>
        <div className="mt-3 space-y-3">
          {FIELD_GUIDES.map((guide) => (
            <article
              key={guide.title}
              className="rounded-2xl border border-line bg-slate px-4 py-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg uppercase tracking-[0.06em] text-offwhite">
                    {guide.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted">{guide.description}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] ${
                    guide.next
                      ? "bg-olive text-offwhite"
                      : "bg-recessed text-muted"
                  }`}
                >
                  {guide.status}
                </span>
              </div>
            </article>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
