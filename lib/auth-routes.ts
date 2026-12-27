export const PROTECTED_APP_PATHS = [
  "/home",
  "/profile",
  "/planner",
  "/guides",
  "/apothecary",
  "/survival",
  "/farming",
] as const;

export type AppPath =
  | "/"
  | "/onboarding"
  | (typeof PROTECTED_APP_PATHS)[number];

export type SessionGate = {
  signedIn: boolean;
  profileComplete: boolean;
};

export function sessionGate(session: {
  user: unknown;
  profile: unknown;
} | null): SessionGate {
  return {
    signedIn: Boolean(session?.user),
    profileComplete: Boolean(session?.profile),
  };
}

export function redirectForPath(
  path: AppPath,
  gate: SessionGate,
): string | null {
  if (path === "/") {
    if (gate.profileComplete) {
      return "/home";
    }
    if (gate.signedIn) {
      return "/onboarding";
    }
    return null;
  }

  if (path === "/onboarding") {
    if (!gate.signedIn) {
      return "/";
    }
    if (gate.profileComplete) {
      return "/home";
    }
    return null;
  }

  if (!gate.signedIn) {
    return "/";
  }
  if (!gate.profileComplete) {
    return "/onboarding";
  }
  return null;
}
