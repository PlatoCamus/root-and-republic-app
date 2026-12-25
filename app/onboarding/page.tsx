import { redirect } from "next/navigation";
import { BrandLockup } from "@/components/BrandLockup";
import { ProfileForm } from "@/components/ProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";

export default async function OnboardingPage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/onboarding", sessionGate(session));
  if (next) {
    redirect(next);
  }
  if (!session) {
    redirect("/");
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8">
      <BrandLockup />
      <section className="mt-6 rounded-3xl border border-line bg-slate p-5">
        <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em] text-offwhite">
          Complete Your Profile
        </h1>
        <p className="mt-2 text-sm text-muted">
          Add your details and choose how you want to hear from Root & Republic.
        </p>
        <div className="mt-5">
          <ProfileForm email={session.user.email} submitLabel="Create Profile" />
        </div>
        <SignOutButton
          variant="subtle"
          label="Sign out / Use a different account"
        />
      </section>
    </main>
  );
}
