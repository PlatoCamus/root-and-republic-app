import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { ProfileForm } from "@/components/ProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import { getSessionProfile } from "@/lib/auth";
import { profileSummary, serializeProfile } from "@/lib/profile";

export default async function ProfilePage() {
  const session = await getSessionProfile();
  if (!session) {
    redirect("/");
  }
  if (!session.profile) {
    redirect("/onboarding");
  }

  const profile = serializeProfile(session.profile);

  return (
    <div className="min-h-dvh bg-charcoal pb-24">
      <AppHeader summary={profileSummary(session.profile)} />
      <main className="mx-auto w-full max-w-md px-4 py-5">
        <section className="rounded-3xl border border-line bg-slate p-5">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em]">
            Homestead Profile
          </h1>
          <p className="mt-2 text-sm text-muted">{session.user.email}</p>
          <div className="mt-5">
            <ProfileForm
              submitLabel="Save Profile"
              successMessage="Profile saved."
              redirectOnSave={false}
              initialValues={{
                fullName: profile.fullName,
                zipCode: profile.zipCode,
                propertyType: profile.propertyType,
                lotSize: profile.lotSize ?? "",
                householdSize: String(profile.householdSize),
                primaryFocus: profile.primaryFocus,
                experienceLevel: profile.experienceLevel,
                marketingOptIn: profile.marketingOptIn,
              }}
            />
          </div>
        </section>
        <div className="mt-4">
          <SignOutButton />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
