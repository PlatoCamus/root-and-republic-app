export const FIELD_GUIDES = [
  {
    title: "Apothecary Guide",
    description: "Herbal tinctures, salves, syrups & home pantry remedies",
    status: "ACTIVE",
    next: true,
    href: "/apothecary",
  },
  {
    title: "Off-Grid Build Plans",
    description: "Blueprints for water, heat, shelter & practical gear",
    status: "COMING SOON",
    next: false,
    href: null,
  },
  {
    title: "Survival Field Guide",
    description:
      "Offline checklists & playbooks for grid-down and emergency situations",
    status: "ACTIVE",
    next: true,
    href: "/survival",
  },
  {
    title: "Farming Guide",
    description:
      "Soil health, seasonal crops, livestock & homestead growing fundamentals",
    status: "ACTIVE",
    next: true,
    href: "/farming",
  },
] as const;
