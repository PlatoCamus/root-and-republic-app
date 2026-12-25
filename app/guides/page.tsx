import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { redirectForPath, sessionGate } from "@/lib/auth-routes";
import { GUIDES_REDIRECT_PATH } from "@/lib/nav";

export default async function GuidesPage() {
  const session = await getSessionProfile();
  const next = redirectForPath("/guides", sessionGate(session));
  if (next) {
    redirect(next);
  }

  redirect(GUIDES_REDIRECT_PATH);
}
