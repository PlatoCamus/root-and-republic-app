import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { RecipeWorkbench } from "@/components/RecipeWorkbench";
import { getRecipeBySlug } from "@/lib/apothecary";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { profileSummary } from "@/lib/profile";

type RecipePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function RecipePage({ params }: RecipePageProps) {
  const session = await getSessionProfile();
  const next = redirectForPath("/apothecary", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  const { slug } = await params;
  const recipe = getRecipeBySlug(slug);
  if (!recipe) {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader
        summary={profileSummary(session.profile)}
        fullName={session.profile.full_name}
      />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <RecipeWorkbench recipe={recipe} />
      </main>
      <BottomNav />
    </div>
  );
}
