export const PROPERTY_TYPES = [
  "Apartment",
  "Suburban Yard",
  "Rural",
  "Acreage",
] as const;

export const FOCUS_TAGS = [
  "Yard Planner",
  "Apothecary",
  "DIY Builds",
  "Survival",
] as const;

export const EXPERIENCE_LEVELS = [
  "Beginner",
  "Intermediate",
  "Experienced",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type FocusTag = (typeof FOCUS_TAGS)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const SESSION_COOKIE = "rr_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
