export const BOTTOM_NAV_ITEMS = [
  { href: "/home", label: "Home" },
  { href: "/planner", label: "Planner" },
] as const;

export const GUIDES_LEGACY_PATH = "/guides";
export const GUIDES_REDIRECT_PATH = "/home";

export function resolveAppPath(path: string): string {
  if (path === GUIDES_LEGACY_PATH) {
    return GUIDES_REDIRECT_PATH;
  }
  return path;
}

export function isBottomNavActive(href: string, pathname: string): boolean {
  if (href === "/home") {
    return (
      pathname === "/home" ||
      pathname.startsWith("/apothecary") ||
      pathname.startsWith("/survival") ||
      pathname.startsWith("/farming")
    );
  }
  return pathname === href;
}
