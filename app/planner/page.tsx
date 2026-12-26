import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { YardPlanner } from "@/components/YardPlanner";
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
        <YardPlanner defaultAddress={mailingAddressLine(session.profile)} />
      </main>
      <BottomNav />
    </div>
  );
}
