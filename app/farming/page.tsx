import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { FarmingBrowser } from "@/components/FarmingBrowser";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { profileSummary } from "@/lib/profile";

export default async function FarmingPage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/farming", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader
        summary={profileSummary(session.profile)}
        fullName={session.profile.full_name}
      />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <FarmingBrowser />
      </main>
      <BottomNav />
    </div>
  );
}
