import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { GrowCardView } from "@/components/GrowCardView";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { getGrowCard } from "@/lib/farming";
import { profileSummary } from "@/lib/profile";

type GrowCardPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function GrowCardPage({ params }: GrowCardPageProps) {
  const session = await getSessionProfile();
  const next = redirectForPath("/farming", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  const { slug } = await params;
  const card = getGrowCard(slug);
  if (!card) {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader
        summary={profileSummary(session.profile)}
        fullName={session.profile.full_name}
      />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <GrowCardView card={card} />
      </main>
      <BottomNav />
    </div>
  );
}
