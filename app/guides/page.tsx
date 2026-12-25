import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { profileSummary } from "@/lib/profile";

export default async function GuidesPage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/guides", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader summary={profileSummary(session.profile)} />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <section className="rounded-3xl border border-line bg-slate p-5">
          <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
            Coming Soon
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
            Field Guides
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Apothecary recipes, off-grid build plans, and survival field guides
            will land here as offline-ready checklists. For now, start with your
            profile and the planner preview.
          </p>
        </section>
      </main>
      <BottomNav />
    </div>
  );
}
