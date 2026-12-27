import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { PlannerHub } from "@/components/PlannerHub";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { mailingAddressLine } from "@/lib/profile";

export default async function PlannerPage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/planner", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-dvh bg-charcoal pb-[calc(4.75rem+env(safe-area-inset-bottom))]">
      <AppHeader fullName={session.profile.full_name} />
      <main className="mx-auto w-full max-w-md">
        <Suspense
          fallback={
            <div className="mx-4 mt-5 flex h-40 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
              Loading planner…
            </div>
          }
        >
          <PlannerHub defaultAddress={mailingAddressLine(session.profile)} />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
