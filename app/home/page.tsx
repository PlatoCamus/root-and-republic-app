import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { TutorialHost } from "@/components/TutorialHost";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { FIELD_GUIDES } from "@/lib/guides";
import { profileSummary } from "@/lib/profile";
import { shouldAutoLaunchTutorial } from "@/lib/tutorial";
import { getTutorialStatus } from "@/lib/tutorial-store";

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
  const tutorial = await getTutorialStatus(session.user.id);

  return (
    <TutorialHost autoOpen={shouldAutoLaunchTutorial(tutorial.tutorialSeenAt)}>
      <div className="min-h-dvh bg-charcoal pb-24">
        <AppHeader
          summary={profileSummary(profile)}
          fullName={profile.full_name}
          showTourButton
        />
        <main className="mx-auto w-full max-w-md px-4 py-5">
          <h2 className="font-display text-sm uppercase tracking-[0.18em] text-muted">
            Field Guides
          </h2>
          <div className="mt-3 space-y-3">
            {FIELD_GUIDES.map((guide) => {
              const badgeClass = guide.next
                ? "bg-olive text-brass ring-1 ring-brass"
                : "bg-recessed text-muted";
              const card = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg uppercase tracking-[0.06em] text-offwhite">
                        {guide.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted">{guide.description}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] ${badgeClass}`}
                    >
                      {guide.status}
                    </span>
                  </div>
                </>
              );

              if (guide.href) {
                return (
                  <Link
                    key={guide.title}
                    href={guide.href}
                    className="block rounded-2xl border border-line bg-slate px-4 py-4 hover:border-brass"
                  >
                    {card}
                  </Link>
                );
              }

              return (
                <article
                  key={guide.title}
                  className="rounded-2xl border border-line bg-slate px-4 py-4"
                >
                  {card}
                </article>
              );
            })}
          </div>
        </main>
        <BottomNav />
      </div>
    </TutorialHost>
  );
}
