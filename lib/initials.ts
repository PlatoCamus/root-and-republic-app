export function getInitials(fullName: string | null | undefined): string {
  const parts = (fullName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  const first = Array.from(parts[0])[0] ?? "";
  if (parts.length === 1) {
    return first.toUpperCase() || "?";
  }

  const last = Array.from(parts[parts.length - 1])[0] ?? "";
  const initials = `${first}${last}`.toUpperCase();
  return initials || "?";
}
