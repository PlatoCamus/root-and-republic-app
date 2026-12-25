import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { getSessionProfile } from "@/lib/auth";
import { profileSummary } from "@/lib/profile";

export default async function PlannerPage() {
  const session = await getSessionProfile();
  if (!session) {
    redirect("/");
  }
  if (!session.profile) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader summary={profileSummary(session.profile)} />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <section className="rounded-3xl border border-line bg-slate p-5">
          <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
            Next Up
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
            Yard & Homestead Planner
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            The planner will map raised beds, water, sun, and storage against
            your {session.profile.property_type.toLowerCase()}
            {session.profile.lot_size ? ` (${session.profile.lot_size})` : ""}.
            This module is next in the Root & Republic field kit.
          </p>
        </section>
      </main>
      <BottomNav />
    </div>
  );
}
