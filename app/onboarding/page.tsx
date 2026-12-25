import { redirect } from "next/navigation";
import { BrandLockup } from "@/components/BrandLockup";
import { ProfileForm } from "@/components/ProfileForm";
import { getSessionProfile } from "@/lib/auth";

export default async function OnboardingPage() {
  const session = await getSessionProfile();
  if (!session) {
    redirect("/");
  }
  if (session.profile) {
    redirect("/home");
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8">
      <BrandLockup />
      <section className="mt-6 rounded-3xl border border-line bg-slate p-5">
        <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.08em] text-offwhite">
          Set Up Your Homestead Profile
        </h1>
        <p className="mt-2 text-sm text-muted">
          Tailor plans to your land & household.
        </p>
        <div className="mt-5">
          <ProfileForm submitLabel="Create Profile" />
        </div>
      </section>
    </main>
  );
}
