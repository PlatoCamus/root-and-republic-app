import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { ForagingCardView } from "@/components/ForagingCardView";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { getForagingCard } from "@/lib/foraging";
import { profileSummary } from "@/lib/profile";

type ForagingPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ForagingCardPage({ params }: ForagingPageProps) {
  const session = await getSessionProfile();
  const next = redirectForPath("/survival", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  const { slug } = await params;
  const card = getForagingCard(slug);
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
        <ForagingCardView card={card} />
      </main>
      <BottomNav />
    </div>
  );
}
