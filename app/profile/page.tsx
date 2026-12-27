import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { OpenTutorialButton } from "@/components/OpenTutorialButton";
import { ProfileForm } from "@/components/ProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import { TutorialHost } from "@/components/TutorialHost";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { profileSummary, serializeProfile } from "@/lib/profile";

export default async function ProfilePage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/profile", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session?.profile) {
    redirect("/onboarding");
  }

  const profile = serializeProfile(session.profile);

  return (
    <TutorialHost autoOpen={false}>
      <div className="min-h-dvh bg-charcoal pb-24">
        <AppHeader
          summary={profileSummary(session.profile)}
          fullName={session.profile.full_name}
        />
        <main className="mx-auto w-full max-w-md px-4 py-5">
          <section className="rounded-3xl border border-line bg-slate p-5">
            <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em]">
              Your Profile
            </h1>
            <p className="mt-2 text-sm text-muted">{session.user.email}</p>
            <div className="mt-5">
              <ProfileForm
                email={session.user.email}
                submitLabel="Save Profile"
                successMessage="Profile saved."
                redirectOnSave={false}
                initialValues={{
                  fullName: profile.fullName,
                  phoneNumber: profile.phoneNumber ?? "",
                  streetAddress: profile.streetAddress ?? "",
                  city: profile.city ?? "",
                  state: profile.state ?? "",
                  zipCode: profile.zipCode ?? "",
                  emailMarketingOptIn: profile.emailMarketingOptIn,
                  smsMarketingOptIn: profile.smsMarketingOptIn,
                }}
              />
            </div>
          </section>
          <div className="mt-4">
            <OpenTutorialButton />
          </div>
          <div className="mt-4">
            <SignOutButton />
          </div>
        </main>
        <BottomNav />
      </div>
    </TutorialHost>
  );
}
