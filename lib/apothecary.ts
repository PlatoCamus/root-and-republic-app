export const APOTHECARY_CATEGORIES = [
  "All",
  "Tinctures",
  "Syrups & Tonics",
  "Topicals",
] as const;

export type ApothecaryCategory = (typeof APOTHECARY_CATEGORIES)[number];
export type RecipeCategory = Exclude<ApothecaryCategory, "All">;

export const BASE_FAMILY_SIZE = 4;
export const BASE_DURATION_MONTHS = 3;
export const FAMILY_SIZE_MIN = 1;
export const FAMILY_SIZE_MAX = 12;
export const DURATION_OPTIONS = [1, 3, 6, 12] as const;
export type DurationMonths = (typeof DURATION_OPTIONS)[number];

export const EDUCATIONAL_DISCLAIMER =
  "Traditional folk herbalism reference for educational purposes only—not medical advice. Consult a qualified healthcare professional before use, especially if pregnant, nursing, taking medications, or giving to children.";

export const INGREDIENT_SOURCES = ["forageable", "growable", "pantry"] as const;
export type IngredientSource = (typeof INGREDIENT_SOURCES)[number];
export type GuideType = "foraging" | "farming";

export type RecipeIngredient = {
  name: string;
  amount: number;
  unit: string;
  shoppingName?: string;
  container?: boolean;
  note?: string;
  source?: IngredientSource;
  guideSlug?: string;
  guideType?: GuideType;
};

export type ScaledIngredient = RecipeIngredient & {
  scaledAmount: number;
  displayAmount: string;
};

export type ApothecaryRecipe = {
  slug: string;
  title: string;
  category: RecipeCategory;
  summary: string;
  traditionalUse: string;
  shelfLife: string;
  storage: string;
  yieldAmount: number;
  yieldUnit: string;
  safety: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
};

const COUNT_UNITS = new Set([
  "medium onion",
  "medium onions",
  "clove",
  "cloves",
  "lemon",
  "lemons",
  "cinnamon stick",
  "cinnamon sticks",
  "quart mason jar",
  "quart mason jars",
  "pint mason jar",
  "pint mason jars",
  "2 oz dropper bottle",
  "2 oz dropper bottles",
  "2 oz tin",
  "2 oz tins",
  "4 oz bottle",
  "4 oz bottles",
  "8 oz jar",
  "8 oz jars",
]);

function clampFamilySize(familySize: number): number {
  if (!Number.isFinite(familySize)) {
    return BASE_FAMILY_SIZE;
  }
  return Math.min(
    FAMILY_SIZE_MAX,
    Math.max(FAMILY_SIZE_MIN, Math.round(familySize)),
  );
}

function clampDuration(durationMonths: number): DurationMonths {
  if (DURATION_OPTIONS.includes(durationMonths as DurationMonths)) {
    return durationMonths as DurationMonths;
  }
  return BASE_DURATION_MONTHS;
}

export function scaleFactor(
  familySize: number = BASE_FAMILY_SIZE,
  durationMonths: number = BASE_DURATION_MONTHS,
): number {
  return (
    (clampFamilySize(familySize) / BASE_FAMILY_SIZE) *
    (clampDuration(durationMonths) / BASE_DURATION_MONTHS)
  );
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function roundScaledAmount(
  amount: number,
  unit: string,
  container = false,
): number {
  if (container || COUNT_UNITS.has(unit)) {
    return Math.max(1, Math.ceil(amount - 1e-9));
  }
  if (unit === "tsp" || unit === "tbsp") {
    return Math.max(0.25, roundTo(amount, 0.25));
  }
  if (unit === "cup" || unit === "cups" || unit === "oz") {
    if (amount < 1) {
      return Math.max(0.25, roundTo(amount, 0.25));
    }
    return Math.max(0.25, roundTo(amount, 0.25));
  }
  return Math.max(0.1, roundTo(amount, 0.1));
}

function pluralizeUnit(amount: number, unit: string): string {
  const singularToPlural: Record<string, string> = {
    cup: "cups",
    "medium onion": "medium onions",
    clove: "cloves",
    lemon: "lemons",
    "cinnamon stick": "cinnamon sticks",
    "quart mason jar": "quart mason jars",
    "pint mason jar": "pint mason jars",
    "2 oz dropper bottle": "2 oz dropper bottles",
    "2 oz tin": "2 oz tins",
    "4 oz bottle": "4 oz bottles",
    "8 oz jar": "8 oz jars",
  };
  const pluralToSingular: Record<string, string> = {
    cups: "cup",
    "medium onions": "medium onion",
    cloves: "clove",
    lemons: "lemon",
    "cinnamon sticks": "cinnamon stick",
    "quart mason jars": "quart mason jar",
    "pint mason jars": "pint mason jar",
    "2 oz dropper bottles": "2 oz dropper bottle",
    "2 oz tins": "2 oz tin",
    "4 oz bottles": "4 oz bottle",
    "8 oz jars": "8 oz jar",
  };

  if (amount <= 1) {
    return pluralToSingular[unit] ?? unit;
  }
  return singularToPlural[unit] ?? unit;
}

export function formatQuantity(amount: number, unit: string): string {
  const whole = Math.floor(amount);
  const fraction = Number((amount - whole).toFixed(2));
  const fractionLabel =
    fraction === 0.25
      ? "1/4"
      : fraction === 0.5
        ? "1/2"
        : fraction === 0.75
          ? "3/4"
          : null;

  let amountLabel: string;
  if (fractionLabel && whole === 0) {
    amountLabel = fractionLabel;
  } else if (fractionLabel) {
    amountLabel = `${whole} ${fractionLabel}`;
  } else if (Number.isInteger(amount)) {
    amountLabel = String(amount);
  } else {
    amountLabel = amount.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  }

  return `${amountLabel} ${pluralizeUnit(amount, unit)}`;
}

export function scaleRecipeIngredients(
  recipe: Pick<ApothecaryRecipe, "ingredients">,
  familySize: number = BASE_FAMILY_SIZE,
  durationMonths: number = BASE_DURATION_MONTHS,
): ScaledIngredient[] {
  const factor = scaleFactor(familySize, durationMonths);
  return recipe.ingredients.map((ingredient) => {
    const scaledAmount = roundScaledAmount(
      ingredient.amount * factor,
      ingredient.unit,
      ingredient.container,
    );
    return {
      ...ingredient,
      scaledAmount,
      displayAmount: formatQuantity(scaledAmount, ingredient.unit),
    };
  });
}

export function scaleYield(
  recipe: Pick<ApothecaryRecipe, "yieldAmount" | "yieldUnit">,
  familySize: number = BASE_FAMILY_SIZE,
  durationMonths: number = BASE_DURATION_MONTHS,
): string {
  const scaled = roundScaledAmount(
    recipe.yieldAmount * scaleFactor(familySize, durationMonths),
    recipe.yieldUnit,
    COUNT_UNITS.has(recipe.yieldUnit),
  );
  return formatQuantity(scaled, recipe.yieldUnit);
}

export function shoppingListLines(
  recipe: ApothecaryRecipe,
  familySize: number = BASE_FAMILY_SIZE,
  durationMonths: number = BASE_DURATION_MONTHS,
): string[] {
  return scaleRecipeIngredients(recipe, familySize, durationMonths).map(
    (ingredient) =>
      `${ingredient.shoppingName ?? ingredient.name} — ${ingredient.displayAmount}`,
  );
}

export function formatShoppingList(
  recipe: ApothecaryRecipe,
  familySize: number = BASE_FAMILY_SIZE,
  durationMonths: number = BASE_DURATION_MONTHS,
): string {
  const header = `${recipe.title} shopping list (Family of ${clampFamilySize(familySize)} · ${clampDuration(durationMonths)} mo)`;
  return [header, ...shoppingListLines(recipe, familySize, durationMonths)].join(
    "\n",
  );
}

export function recipeMatchesQuery(
  recipe: ApothecaryRecipe,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  const haystack = [
    recipe.title,
    recipe.summary,
    recipe.traditionalUse,
    recipe.category,
    ...recipe.ingredients.map((ingredient) => ingredient.name),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export const APOTHECARY_RECIPES: ApothecaryRecipe[] = [
  {
    slug: "fire-cider",
    title: "Fire Cider / Garlic-Honey Immune Tonic",
    category: "Syrups & Tonics",
    summary:
      "A traditional vinegar tonic of garlic, ginger, horseradish, onion, and honey for household immune and antimicrobial support.",
    traditionalUse:
      "Folk herbalists keep fire cider on hand as a warming kitchen tonic during cold months, used by the spoonful or stirred into broth.",
    shelfLife: "6–12 months cool and dark, or refrigerated after opening",
    storage:
      "Keep the strained tonic in a sealed jar in a cool cupboard. Refrigerate after opening and use a clean spoon.",
    yieldAmount: 2,
    yieldUnit: "quart mason jars",
    safety: [
      "This is a traditional kitchen tonic, not a substitute for medical care.",
      "Vinegar can aggravate reflux or sensitive stomachs; start with a small spoonful.",
      "Do not give raw honey to children under 1 year old.",
      "Skip or dilute for anyone with a garlic, onion, or nightshade sensitivity.",
    ],
    ingredients: [
      { name: "Fresh ginger, grated", amount: 1, unit: "cup",
        source: "growable",
        guideSlug: "ginger",
        guideType: "farming",
      },
      { name: "Fresh horseradish, grated", amount: 1, unit: "cup",
        source: "growable",
        guideSlug: "horseradish",
        guideType: "farming",
      },
      { name: "Yellow onion, chopped", amount: 2, unit: "medium onions",
        source: "growable",
        guideSlug: "yellow-onion",
        guideType: "farming",
      },
      { name: "Garlic cloves, chopped", amount: 20, unit: "cloves",
        source: "growable",
        guideSlug: "garlic",
        guideType: "farming",
      },
      { name: "Lemons, sliced", amount: 2, unit: "lemons",
        source: "pantry",
      },
      { name: "Fresh turmeric, grated (or 1 tbsp dried)", amount: 2, unit: "tbsp",
        source: "growable",
        guideSlug: "turmeric",
        guideType: "farming",
      },
      { name: "Cayenne powder", amount: 2, unit: "tsp",
        source: "growable",
        guideSlug: "cayenne-pepper",
        guideType: "farming",
      },
      { name: "Raw apple cider vinegar", amount: 8, unit: "cups",
        source: "pantry",
      },
      { name: "Raw honey", amount: 1, unit: "cup",
        source: "pantry",
      },
      {
        name: "Quart mason jars with lids",
        amount: 2,
        unit: "quart mason jars",
        container: true,
      },
    ],
    steps: [
      "Wash and chop the ginger, horseradish, onion, garlic, and lemons. Work in a ventilated space; horseradish is sharp on the eyes.",
      "Pack the roots, onion, garlic, lemon, turmeric, and cayenne into clean quart jars.",
      "Pour raw apple cider vinegar over the herbs until they are fully covered, leaving a little headspace.",
      "Cap with a plastic lid or parchment under a metal lid so the vinegar does not pit the metal.",
      "Shake daily for 3–4 weeks in a cool, dark cupboard.",
      "Strain through cloth, pressing the mash well. Stir in honey to taste.",
      "Bottle, label with the date, and store cool. Refrigerate after opening.",
    ],
  },
  {
    slug: "nettle-elderflower-tincture",
    title: "Stinging Nettle & Elderflower Seasonal Tincture",
    category: "Tinctures",
    summary:
      "A traditional alcohol or glycerite extract of mineral-rich nettle leaf and fragrant elderflower for seasonal sinus and allergy support.",
    traditionalUse:
      "Herbalists pair nettle and elderflower as a classic spring and fall seasonal blend, taken in small dropper doses as a folk wellness extract.",
    shelfLife: "2–3 years in alcohol; about 1 year as a glycerite",
    storage:
      "Store dropper bottles tightly capped in a cool, dark cupboard away from heat and sunlight.",
    yieldAmount: 4,
    yieldUnit: "2 oz dropper bottles",
    safety: [
      "Alcohol tinctures are not appropriate for children, pregnancy, or anyone avoiding alcohol. Use the glycerite method instead.",
      "Nettle leaf is traditionally considered drying; drink water alongside it.",
      "Stop use and seek care if a rash, swelling, or breathing trouble appears.",
      "Harvest or buy elderflower only; do not use raw elder leaves, stems, or unripe berries.",
    ],
    ingredients: [
      { name: "Dried nettle leaf", amount: 2, unit: "oz",
        source: "forageable",
        guideSlug: "stinging-nettle",
        guideType: "foraging",
      },
      { name: "Dried elderflower", amount: 2, unit: "oz",
        source: "forageable",
        guideSlug: "american-elderberry",
        guideType: "foraging",
      },
      {
        name: "80-proof vodka or brandy (alcohol method)",
        amount: 4,
        unit: "cups",
        note: "For an alcohol-free glycerite, use 3 cups vegetable glycerin plus 1 cup distilled water instead.",
      
        source: "pantry",
      },
      {
        name: "2 oz amber dropper bottles",
        amount: 4,
        unit: "2 oz dropper bottles",
        container: true,
      },
    ],
    steps: [
      "Fill a clean pint or quart jar about halfway with the dried nettle and elderflower.",
      "Cover completely with alcohol, or with the glycerin-and-water mix for a glycerite. Stir to release air pockets.",
      "Cap, label, and keep in a cool cupboard for 4–6 weeks, shaking every day or two.",
      "Strain through fine cloth, bottle in amber droppers, and label with herbs, menstruum, and date.",
      "Traditional adult use is a dropperful in water as needed during seasonal shifts. Glycerites are the usual choice for children, used only with professional guidance.",
    ],
  },
  {
    slug: "white-willow-ginger-tincture",
    title: "White Willow Bark & Ginger Soothing Tincture",
    category: "Tinctures",
    summary:
      "A warming bark-and-root extract traditionally used for everyday tension, aches, and inflammation support.",
    traditionalUse:
      "White willow bark is the classic folk bitter for occasional aches, while ginger adds warmth and movement to the blend.",
    shelfLife: "2–3 years",
    storage: "Keep amber bottles capped in a cool, dark cupboard.",
    yieldAmount: 3,
    yieldUnit: "2 oz dropper bottles",
    safety: [
      "White willow bark contains salicylates. Do not use if you take aspirin or blood thinners, have a salicylate allergy, or have been told to avoid aspirin.",
      "Not for children or teens with viral illness, and not for pregnancy or nursing unless a qualified clinician agrees.",
      "Alcohol extracts are not for children. This recipe is an adult folk preparation.",
      "Willow bark can upset the stomach; take with food and stop if irritation occurs.",
    ],
    ingredients: [
      { name: "Dried white willow bark, cut", amount: 2, unit: "oz",
        source: "forageable",
        guideSlug: "white-willow-bark",
        guideType: "foraging",
      },
      { name: "Dried ginger root, cut", amount: 1, unit: "oz",
        source: "growable",
        guideSlug: "ginger",
        guideType: "farming",
      },
      { name: "80-proof vodka or brandy", amount: 3, unit: "cups",
        source: "pantry",
      },
      {
        name: "2 oz amber dropper bottles",
        amount: 3,
        unit: "2 oz dropper bottles",
        container: true,
      },
    ],
    steps: [
      "Place the willow bark and ginger in a clean jar.",
      "Cover with alcohol by at least an inch. Stir, cap, and label.",
      "Macerate 4–6 weeks in a cool cupboard, shaking daily.",
      "Strain, bottle, and label with the date and a salicylate caution.",
      "Traditional adult use is a small dropper dose in water, not exceeding the herbalist’s usual short-term pattern.",
    ],
  },
  {
    slug: "elderberry-spice-syrup",
    title: "Elderberry & Spice Syrup",
    category: "Syrups & Tonics",
    summary:
      "A cooked household syrup of elderberries, ginger, cinnamon, and honey for the cold-season pantry.",
    traditionalUse:
      "Families keep elderberry syrup as a winter kitchen staple, taken by the spoonful or stirred into tea.",
    shelfLife: "2–3 months refrigerated",
    storage:
      "Refrigerate in a clean jar. Discard if it molds, ferments, or smells off.",
    yieldAmount: 2,
    yieldUnit: "cups",
    safety: [
      "Always cook elderberries. Raw or undercooked berries, leaves, and stems can cause nausea.",
      "Do not give honey-sweetened syrup to children under 1 year old.",
      "Use only ripe Sambucus berries from a trusted source; ornamental elder is not interchangeable.",
      "This is a traditional food syrup, not a treatment for influenza or other illness.",
    ],
    ingredients: [
      { name: "Dried elderberries", amount: 1, unit: "cup",
        source: "forageable",
        guideSlug: "american-elderberry",
        guideType: "foraging",
      },
      { name: "Water", amount: 4, unit: "cups",
        source: "pantry",
      },
      { name: "Fresh ginger, sliced", amount: 2, unit: "tbsp",
        source: "growable",
        guideSlug: "ginger",
        guideType: "farming",
      },
      { name: "Cinnamon sticks", amount: 2, unit: "cinnamon sticks",
        source: "pantry",
      },
      { name: "Whole cloves", amount: 1, unit: "tsp",
        source: "pantry",
      },
      { name: "Raw honey", amount: 1, unit: "cup",
        source: "pantry",
      },
      {
        name: "Pint mason jars or 8 oz jars",
        amount: 2,
        unit: "8 oz jars",
        container: true,
      },
    ],
    steps: [
      "Combine elderberries, water, ginger, cinnamon, and cloves in a saucepan.",
      "Bring to a simmer and cook uncovered until the liquid reduces by about half, 30–40 minutes.",
      "Cool slightly, then strain through cloth, pressing the berries.",
      "When the liquid is warm rather than hot, stir in honey until dissolved.",
      "Pour into clean jars, refrigerate, and label with the date.",
    ],
  },
  {
    slug: "calendula-plantain-salve",
    title: "Calendula & Plantain Skin Salve",
    category: "Topicals",
    summary:
      "A beeswax balm of calendula and plantain-infused oil for dry skin and minor scrapes.",
    traditionalUse:
      "Homestead herbalists keep this tin for garden-rough hands, windburn, and small kitchen nicks after the skin is cleaned.",
    shelfLife: "12–18 months",
    storage:
      "Keep tins tightly closed in a cool cupboard. If the oil smells rancid, discard the batch.",
    yieldAmount: 4,
    yieldUnit: "2 oz tins",
    safety: [
      "For unbroken or freshly cleaned minor scrapes only. Do not pack into deep wounds.",
      "Avoid calendula if you have a ragweed or daisy-family allergy.",
      "Discontinue if redness or itching appears.",
      "This salve is a traditional topical, not a treatment for infection.",
    ],
    ingredients: [
      { name: "Dried calendula flowers", amount: 1, unit: "oz",
        source: "growable",
        guideSlug: "calendula",
        guideType: "farming",
      },
      { name: "Dried plantain leaf", amount: 1, unit: "oz",
        source: "forageable",
        guideSlug: "plantain-leaf",
        guideType: "foraging",
      },
      { name: "Olive oil", amount: 2, unit: "cups",
        source: "pantry",
      },
      { name: "Beeswax pastilles", amount: 1, unit: "oz",
        source: "pantry",
      },
      {
        name: "2 oz tins or jars",
        amount: 4,
        unit: "2 oz tins",
        container: true,
      },
    ],
    steps: [
      "Place calendula and plantain in a jar, cover with olive oil, and infuse 4–6 weeks in a warm cupboard, or warm gently in a double boiler for 2–3 hours without frying the herbs.",
      "Strain well through cloth.",
      "Melt beeswax with the infused oil in a double boiler. Start with 1 oz wax per 1 cup oil and adjust for a firmer or softer balm.",
      "Pour into tins, cool uncovered, then cap and label.",
    ],
  },
  {
    slug: "peppermint-ginger-fennel-tincture",
    title: "Peppermint, Ginger & Fennel Digestive Tincture",
    category: "Tinctures",
    summary:
      "A carminative kitchen extract for stomach comfort and digestion support after meals.",
    traditionalUse:
      "Peppermint, ginger, and fennel are classic after-dinner herbs, combined here as a portable dropper tincture.",
    shelfLife: "2–3 years",
    storage: "Store amber bottles in a cool, dark cupboard.",
    yieldAmount: 3,
    yieldUnit: "2 oz dropper bottles",
    safety: [
      "Peppermint can aggravate reflux in some people.",
      "Fennel seed is a traditional culinary herb; concentrated extracts are not for young children unless a clinician agrees.",
      "Alcohol tinctures are not for children or anyone avoiding alcohol. A strong tea of the same herbs is the usual kitchen alternative.",
      "Seek care for severe or persistent abdominal pain.",
    ],
    ingredients: [
      { name: "Dried peppermint leaf", amount: 1, unit: "oz",
        source: "growable",
        guideSlug: "peppermint",
        guideType: "farming",
      },
      { name: "Dried ginger root", amount: 1, unit: "oz",
        source: "growable",
        guideSlug: "ginger",
        guideType: "farming",
      },
      { name: "Fennel seed, lightly crushed", amount: 1, unit: "oz",
        source: "growable",
        guideSlug: "fennel",
        guideType: "farming",
      },
      { name: "80-proof vodka or brandy", amount: 3, unit: "cups",
        source: "pantry",
      },
      {
        name: "2 oz amber dropper bottles",
        amount: 3,
        unit: "2 oz dropper bottles",
        container: true,
      },
    ],
    steps: [
      "Combine the peppermint, ginger, and fennel in a clean jar.",
      "Cover with alcohol, stir, cap, and label.",
      "Macerate 4 weeks, shaking daily.",
      "Strain, bottle, and label with the date.",
      "Traditional adult use is a few drops to a dropperful in water after meals.",
    ],
  },
  {
    slug: "chamomile-lemon-balm-tincture",
    title: "Chamomile & Lemon Balm Calm & Sleep Tincture",
    category: "Tinctures",
    summary:
      "A gentle evening extract of chamomile and lemon balm for rest and nervous-system wind-down.",
    traditionalUse:
      "Both herbs are classic bedtime teas; this tincture is the concentrated cupboard version for evenings when a full pot of tea is inconvenient.",
    shelfLife: "2–3 years",
    storage: "Keep capped amber bottles away from heat and light.",
    yieldAmount: 3,
    yieldUnit: "2 oz dropper bottles",
    safety: [
      "Chamomile can bother people with ragweed or daisy-family allergies.",
      "Lemon balm may add to the effect of sedating medications; check with a clinician if you take them.",
      "Alcohol extracts are not for children. A weak tea is the usual children’s preparation, used only with professional guidance.",
      "Do not drive if the blend makes you drowsy.",
    ],
    ingredients: [
      { name: "Dried chamomile flowers", amount: 1.5, unit: "oz",
        source: "growable",
        guideSlug: "german-chamomile",
        guideType: "farming",
      },
      { name: "Dried lemon balm leaf", amount: 1.5, unit: "oz",
        source: "growable",
        guideSlug: "lemon-balm",
        guideType: "farming",
      },
      { name: "80-proof vodka or brandy", amount: 3, unit: "cups",
        source: "pantry",
      },
      {
        name: "2 oz amber dropper bottles",
        amount: 3,
        unit: "2 oz dropper bottles",
        container: true,
      },
    ],
    steps: [
      "Fill a jar loosely with chamomile and lemon balm.",
      "Cover completely with alcohol, stir, cap, and label.",
      "Macerate 4 weeks, shaking daily.",
      "Strain, bottle, and label.",
      "Traditional adult use is a dropperful in warm water in the evening.",
    ],
  },
  {
    slug: "mullein-thyme-oxymel",
    title: "Mullein & Thyme Throat Oxymel",
    category: "Syrups & Tonics",
    summary:
      "An herbal honey-vinegar syrup traditionally kept for throat and chest comfort.",
    traditionalUse:
      "Oxymels are old kitchen syrups. Mullein and thyme are classic respiratory herbs, taken by the spoonful or stirred into warm water.",
    shelfLife: "6–12 months",
    storage:
      "Keep tightly closed in a cool cupboard. Refrigerate after opening if the kitchen runs warm.",
    yieldAmount: 2,
    yieldUnit: "cups",
    safety: [
      "Strain mullein through fine cloth or a coffee filter; the leaf hairs can irritate the throat.",
      "Do not give honey preparations to children under 1 year old.",
      "Thyme is potent; stay with culinary amounts for children.",
      "This oxymel is a traditional comfort syrup, not a treatment for infection or breathing emergencies. Seek care for high fever or difficulty breathing.",
    ],
    ingredients: [
      { name: "Dried mullein leaf", amount: 1, unit: "oz",
        source: "forageable",
        guideSlug: "mullein-leaf",
        guideType: "foraging",
      },
      { name: "Dried thyme leaf", amount: 0.5, unit: "oz",
        source: "growable",
        guideSlug: "thyme",
        guideType: "farming",
      },
      { name: "Raw apple cider vinegar", amount: 2, unit: "cups",
        source: "pantry",
      },
      { name: "Raw honey", amount: 2, unit: "cups",
        source: "pantry",
      },
      {
        name: "Pint mason jars or 8 oz jars",
        amount: 2,
        unit: "8 oz jars",
        container: true,
      },
    ],
    steps: [
      "Place mullein and thyme in a jar and cover with apple cider vinegar.",
      "Cap with a non-metal lid and macerate 2 weeks, shaking daily.",
      "Strain carefully through fine cloth, pressing the herbs.",
      "Warm the honey gently until pourable and stir it into the vinegar extract. Do not boil.",
      "Bottle, label, and store cool.",
    ],
  },
  {
    slug: "arnica-muscle-rub",
    title: "Arnica-Infused Muscle & Joint Rub Oil",
    category: "Topicals",
    summary:
      "A topical massage oil for sore muscles and hard-worked joints. For unbroken skin only.",
    traditionalUse:
      "Arnica oil is a classic sports and garden rub, massaged into tired shoulders, knees, and hands after work.",
    shelfLife: "12 months",
    storage:
      "Keep the bottle capped in a cool cupboard. Discard if the oil smells stale.",
    yieldAmount: 2,
    yieldUnit: "4 oz bottles",
    safety: [
      "Apply to unbroken skin only. Never use arnica on cuts, rashes, or broken skin.",
      "Arnica is for external use only. Do not swallow the oil or the flowers.",
      "Not for children, pregnancy, or anyone allergic to arnica or other daisy-family plants.",
      "Stop use if irritation appears. This is a traditional massage oil, not a treatment for injury that needs medical care.",
    ],
    ingredients: [
      { name: "Dried arnica flowers", amount: 1, unit: "oz",
        source: "pantry",
      },
      { name: "Olive oil", amount: 2, unit: "cups",
        source: "pantry",
      },
      {
        name: "Optional beeswax for a thicker rub",
        amount: 0.5,
        unit: "oz",
      
        source: "pantry",
      },
      {
        name: "4 oz bottles or jars",
        amount: 2,
        unit: "4 oz bottles",
        container: true,
      },
    ],
    steps: [
      "Cover dried arnica flowers with olive oil in a clean jar.",
      "Infuse 4–6 weeks in a warm cupboard, or warm gently in a double boiler for 2–3 hours.",
      "Strain thoroughly.",
      "For a thicker rub, melt in a little beeswax. For a massage oil, leave it plain.",
      "Bottle, label “external use, unbroken skin only,” and date the batch.",
    ],
  },
  {
    slug: "honey-acv-shrub",
    title: "Honey & Apple Cider Vinegar Rehydration Shrub",
    category: "Syrups & Tonics",
    summary:
      "An everyday electrolyte-style concentrate of honey and apple cider vinegar, diluted in water as a household drinking shrub.",
    traditionalUse:
      "Shrubs are old vinegar drinking syrups. This simple honey-and-ACV version is mixed with water after yard work, heat, or a long day outside.",
    shelfLife: "6 months refrigerated",
    storage:
      "Keep the concentrate refrigerated. Mix only what you will drink and use a clean spoon.",
    yieldAmount: 3,
    yieldUnit: "cups",
    safety: [
      "Do not give honey to children under 1 year old.",
      "Vinegar can aggravate reflux or tooth enamel; dilute well and rinse with water afterward.",
      "This shrub is a kitchen drink, not a medical rehydration solution for severe dehydration, vomiting, or heat illness.",
      "People watching sugar or potassium intake should check with a clinician before regular use.",
    ],
    ingredients: [
      { name: "Raw apple cider vinegar", amount: 2, unit: "cups",
        source: "pantry",
      },
      { name: "Raw honey", amount: 1, unit: "cup",
        source: "pantry",
      },
      { name: "Fine sea salt", amount: 0.5, unit: "tsp",
        source: "pantry",
      },
      {
        name: "Pint mason jar",
        amount: 1,
        unit: "pint mason jar",
        container: true,
      },
    ],
    steps: [
      "Warm the honey just enough to pour; do not boil.",
      "Stir honey, vinegar, and salt together until the salt dissolves.",
      "Pour into a clean jar, refrigerate, and label.",
      "To serve, mix 1–2 tablespoons of concentrate into a cup of cold water. Adjust to taste.",
    ],
  },
];

export function sourceLabel(source: IngredientSource): string {
  if (source === "forageable") return "Forageable";
  if (source === "growable") return "Growable";
  return "Pantry";
}

export function guideHref(
  guideType: GuideType | undefined,
  guideSlug: string | undefined,
): string | null {
  if (!guideType || !guideSlug) {
    return null;
  }
  if (guideType === "foraging") {
    return `/survival/foraging/${guideSlug}`;
  }
  return `/farming/${guideSlug}`;
}

export function lookupIngredientMeta(name: string, shoppingName?: string): {
  source?: IngredientSource;
  guideSlug?: string;
  guideType?: GuideType;
  container: boolean;
} {
  const needles = [name, shoppingName]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.trim().toLowerCase());
  for (const recipe of APOTHECARY_RECIPES) {
    for (const ingredient of recipe.ingredients) {
      const names = [ingredient.name, ingredient.shoppingName]
        .filter((value): value is string => Boolean(value))
        .map((value) => value.trim().toLowerCase());
      if (needles.some((needle) => names.includes(needle))) {
        return {
          source: ingredient.source,
          guideSlug: ingredient.guideSlug,
          guideType: ingredient.guideType,
          container: Boolean(ingredient.container),
        };
      }
    }
  }
  const normalized = (shoppingName || name).trim().toLowerCase().split(",")[0] ?? "";
  for (const recipe of APOTHECARY_RECIPES) {
    for (const ingredient of recipe.ingredients) {
      const candidate = (ingredient.shoppingName || ingredient.name)
        .trim()
        .toLowerCase()
        .split(",")[0] ?? "";
      if (candidate && candidate === normalized) {
        return {
          source: ingredient.source,
          guideSlug: ingredient.guideSlug,
          guideType: ingredient.guideType,
          container: Boolean(ingredient.container),
        };
      }
    }
  }
  return { container: false };
}

export function recipesUsingGuide(
  guideType: GuideType,
  guideSlug: string,
): ApothecaryRecipe[] {
  return APOTHECARY_RECIPES.filter((recipe) =>
    recipe.ingredients.some(
      (ingredient) =>
        ingredient.guideType === guideType && ingredient.guideSlug === guideSlug,
    ),
  );
}

export function getRecipeBySlug(slug: string): ApothecaryRecipe | undefined {
  return APOTHECARY_RECIPES.find((recipe) => recipe.slug === slug);
}
