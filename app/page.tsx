import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { BrandLockup } from "@/components/BrandLockup";
import { getSessionProfile } from "@/lib/auth";

export default async function AuthPage() {
  const session = await getSessionProfile();
  if (session?.profile) {
    redirect("/home");
  }
  if (session?.user) {
    redirect("/onboarding");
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
