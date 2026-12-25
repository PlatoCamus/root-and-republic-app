import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { BrandLockup } from "@/components/BrandLockup";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";

export default async function AuthPage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/", sessionGate(session));
  if (next) {
    redirect(next);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <BrandLockup />
      <div className="mt-8">
        <AuthForm />
      </div>
    </main>
  );
}
