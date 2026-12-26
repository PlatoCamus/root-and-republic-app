export type ShoppingUnitKind = "weight" | "volume" | "count";

export type ShoppingListItemInput = {
  name: string;
  amount: number;
  unit: string;
  shoppingName?: string;
  container?: boolean;
};

export type ShoppingListEntryInput = {
  id?: string;
  recipeSlug: string;
  recipeTitle: string;
  familySize: number;
  months: number;
  items: ShoppingListItemInput[];
};

export type AggregatedShoppingItem = {
  key: string;
  name: string;
  amount: number;
  unit: string;
  displayAmount: string;
  kind: ShoppingUnitKind;
  container: boolean;
};

const WEIGHT_TO_OZ: Record<string, number> = {
  oz: 1,
  ounce: 1,
  ounces: 1,
  lb: 16,
  lbs: 16,
  pound: 16,
  pounds: 16,
};

const VOLUME_TO_TSP: Record<string, number> = {
  tsp: 1,
  tsps: 1,
  teaspoon: 1,
  teaspoons: 1,
  tbsp: 3,
  tbsps: 3,
  tablespoon: 3,
  tablespoons: 3,
  "fl oz": 6,
  "fl. oz": 6,
  "fluid ounce": 6,
  "fluid ounces": 6,
  cup: 48,
  cups: 48,
  pint: 96,
  pints: 96,
  pt: 96,
  quart: 192,
  quarts: 192,
  qt: 192,
};

const UNIT_ALIASES: Record<string, string> = {
  ounce: "oz",
  ounces: "oz",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  tsps: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tbsps: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  "fl. oz": "fl oz",
  "fluid ounce": "fl oz",
  "fluid ounces": "fl oz",
  cups: "cup",
  pints: "pint",
  pt: "pint",
  quarts: "quart",
  qt: "quart",
};

function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeIngredientName(
  name: string,
  shoppingName?: string,
): string {
  const raw = collapseWhitespace(shoppingName || name).toLowerCase();
  const withoutPrep = raw.split(",")[0] ?? raw;
  return collapseWhitespace(withoutPrep.replace(/\([^)]*\)/g, " "));
}

export function displayIngredientName(
  name: string,
  shoppingName?: string,
): string {
  const source = collapseWhitespace(shoppingName || name);
  const withoutPrep = collapseWhitespace((source.split(",")[0] ?? source).replace(/\([^)]*\)/g, " "));
  return withoutPrep || source;
}

export function canonicalUnit(unit: string): string {
  const trimmed = collapseWhitespace(unit).toLowerCase();
  return UNIT_ALIASES[trimmed] ?? trimmed;
}

export function unitKind(unit: string, container = false): ShoppingUnitKind {
  if (container) {
    return "count";
  }
  const canonical = canonicalUnit(unit);
  if (canonical in WEIGHT_TO_OZ || WEIGHT_TO_OZ[unit.trim().toLowerCase()]) {
    return "weight";
  }
  if (canonical in VOLUME_TO_TSP || VOLUME_TO_TSP[unit.trim().toLowerCase()]) {
    return "volume";
  }
  return "count";
}

function singularizeCountUnit(unit: string): string {
  const canonical = collapseWhitespace(unit).toLowerCase();
  const map: Record<string, string> = {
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
  return map[canonical] ?? canonical.replace(/s$/, (match, offset, text) => {
    if (text.endsWith("ss")) {
      return match;
    }
    return "";
  });
}

function pluralizeCountUnit(amount: number, unit: string): string {
  const singular = singularizeCountUnit(unit);
  if (amount <= 1) {
    return singular;
  }
  const plurals: Record<string, string> = {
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
  return plurals[singular] ?? `${singular}s`;
}

function nearlyEqual(a: number, b: number, epsilon = 1e-6): boolean {
  return Math.abs(a - b) < epsilon;
}

function roundNice(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function formatShoppingQuantity(amount: number, unit: string): string {
  const whole = Math.floor(amount + 1e-9);
  const fraction = roundNice(amount - whole);
  const fractionLabel =
    nearlyEqual(fraction, 0.25)
      ? "1/4"
      : nearlyEqual(fraction, 0.5)
        ? "1/2"
        : nearlyEqual(fraction, 0.75)
          ? "3/4"
          : nearlyEqual(fraction, 0.125)
            ? "1/8"
            : nearlyEqual(fraction, 0.375)
              ? "3/8"
              : nearlyEqual(fraction, 0.625)
                ? "5/8"
                : nearlyEqual(fraction, 0.875)
                  ? "7/8"
                  : null;

  let amountLabel: string;
  if (fractionLabel && whole === 0) {
    amountLabel = fractionLabel;
  } else if (fractionLabel) {
    amountLabel = `${whole} ${fractionLabel}`;
  } else if (Number.isInteger(amount) || nearlyEqual(amount, Math.round(amount))) {
    amountLabel = String(Math.round(amount));
  } else {
    amountLabel = amount.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  }

  return `${amountLabel} ${unit}`.trim();
}

function formatWeight(ounces: number): { amount: number; unit: string; displayAmount: string } {
  const oz = roundNice(ounces);
  if (oz >= 16) {
    const pounds = Math.floor(oz / 16 + 1e-9);
    const remainder = roundNice(oz - pounds * 16);
    if (remainder <= 0.05) {
      return {
        amount: roundNice(oz / 16),
        unit: "lb",
        displayAmount: formatShoppingQuantity(roundNice(oz / 16), "lb"),
      };
    }
    if (nearlyEqual(remainder, Math.round(remainder))) {
      return {
        amount: roundNice(oz / 16),
        unit: "lb",
        displayAmount: `${pounds} lb ${Math.round(remainder)} oz`,
      };
    }
    return {
      amount: roundNice(oz / 16),
      unit: "lb",
      displayAmount: formatShoppingQuantity(roundNice(oz / 16), "lb"),
    };
  }
  return {
    amount: oz,
    unit: "oz",
    displayAmount: formatShoppingQuantity(oz, "oz"),
  };
}

function formatVolume(teaspoons: number): { amount: number; unit: string; displayAmount: string } {
  const tsp = roundNice(teaspoons);
  if (tsp >= 192 - 1e-6) {
    const quarts = tsp / 192;
    const wholeQuarts = Math.floor(quarts + 1e-9);
    const remainderTsp = roundNice(tsp - wholeQuarts * 192);
    if (remainderTsp <= 0.05) {
      return {
        amount: roundNice(quarts),
        unit: quarts === 1 ? "quart" : "quarts",
        displayAmount: formatShoppingQuantity(
          roundNice(quarts),
          quarts === 1 ? "quart" : "quarts",
        ),
      };
    }
    const remainderCups = remainderTsp / 48;
    if (remainderCups >= 0.24) {
      return {
        amount: roundNice(quarts),
        unit: "quart",
        displayAmount: `${wholeQuarts} ${wholeQuarts === 1 ? "quart" : "quarts"} ${formatShoppingQuantity(roundNice(remainderCups), remainderCups === 1 ? "cup" : "cups")}`,
      };
    }
  }

  if (tsp >= 12 - 1e-6) {
    const cups = tsp / 48;
    const wholeCups = Math.floor(cups + 1e-9);
    const remainderTsp = roundNice(tsp - wholeCups * 48);
    const cupUnit = cups <= 1 ? "cup" : "cups";
    if (remainderTsp <= 0.05) {
      return {
        amount: roundNice(cups),
        unit: cupUnit,
        displayAmount: formatShoppingQuantity(roundNice(cups), cupUnit),
      };
    }
    const remainderTbsp = remainderTsp / 3;
    if (remainderTbsp >= 0.24 && wholeCups > 0) {
      return {
        amount: roundNice(cups),
        unit: "cup",
        displayAmount: `${wholeCups} ${wholeCups === 1 ? "cup" : "cups"} ${formatShoppingQuantity(roundNice(remainderTbsp), "tbsp")}`,
      };
    }
    return {
      amount: roundNice(cups),
      unit: cupUnit,
      displayAmount: formatShoppingQuantity(roundNice(cups), cupUnit),
    };
  }

  if (tsp >= 3 - 1e-6) {
    const tbsp = tsp / 3;
    return {
      amount: roundNice(tbsp),
      unit: "tbsp",
      displayAmount: formatShoppingQuantity(roundNice(tbsp), "tbsp"),
    };
  }

  return {
    amount: tsp,
    unit: "tsp",
    displayAmount: formatShoppingQuantity(tsp, "tsp"),
  };
}

function mergeKey(item: ShoppingListItemInput): {
  key: string;
  kind: ShoppingUnitKind;
  name: string;
} {
  const kind = unitKind(item.unit, item.container);
  const name = normalizeIngredientName(item.name, item.shoppingName);
  if (kind === "count") {
    const unit = singularizeCountUnit(item.unit);
    return {
      key: `${name}::count::${unit}`,
      kind,
      name,
    };
  }
  return {
    key: `${name}::${kind}`,
    kind,
    name,
  };
}

function toBaseAmount(item: ShoppingListItemInput, kind: ShoppingUnitKind): number {
  const unit = item.unit.trim().toLowerCase();
  const canonical = canonicalUnit(item.unit);
  if (kind === "weight") {
    const factor = WEIGHT_TO_OZ[canonical] ?? WEIGHT_TO_OZ[unit] ?? 1;
    return item.amount * factor;
  }
  if (kind === "volume") {
    const factor = VOLUME_TO_TSP[canonical] ?? VOLUME_TO_TSP[unit] ?? 1;
    return item.amount * factor;
  }
  return item.amount;
}

export function aggregateShoppingList(
  entries: ShoppingListEntryInput[],
): AggregatedShoppingItem[] {
  const buckets = new Map<
    string,
    {
      key: string;
      name: string;
      kind: ShoppingUnitKind;
      container: boolean;
      baseAmount: number;
      countUnit: string;
    }
  >();

  for (const entry of entries) {
    for (const item of entry.items) {
      if (!Number.isFinite(item.amount) || item.amount <= 0) {
        continue;
      }
      const merged = mergeKey(item);
      const existing = buckets.get(merged.key);
      const baseAmount = toBaseAmount(item, merged.kind);
      if (existing) {
        existing.baseAmount += baseAmount;
        existing.container = existing.container || Boolean(item.container);
        continue;
      }
      buckets.set(merged.key, {
        key: merged.key,
        name: displayIngredientName(item.name, item.shoppingName),
        kind: merged.kind,
        container: Boolean(item.container),
        baseAmount,
        countUnit: singularizeCountUnit(item.unit),
      });
    }
  }

  return [...buckets.values()]
    .map((bucket) => {
      if (bucket.kind === "weight") {
        const formatted = formatWeight(bucket.baseAmount);
        return {
          key: bucket.key,
          name: bucket.name,
          amount: formatted.amount,
          unit: formatted.unit,
          displayAmount: formatted.displayAmount,
          kind: bucket.kind,
          container: bucket.container,
        };
      }
      if (bucket.kind === "volume") {
        const formatted = formatVolume(bucket.baseAmount);
        return {
          key: bucket.key,
          name: bucket.name,
          amount: formatted.amount,
          unit: formatted.unit,
          displayAmount: formatted.displayAmount,
          kind: bucket.kind,
          container: bucket.container,
        };
      }
      const amount = roundNice(bucket.baseAmount);
      const unit = pluralizeCountUnit(amount, bucket.countUnit);
      return {
        key: bucket.key,
        name: bucket.name,
        amount,
        unit,
        displayAmount: formatShoppingQuantity(amount, unit),
        kind: bucket.kind,
        container: bucket.container,
      };
    })
    .sort((a, b) => {
      if (a.container !== b.container) {
        return a.container ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });
}

export function removeShoppingEntry(
  entries: ShoppingListEntryInput[],
  entryId: string,
): ShoppingListEntryInput[] {
  return entries.filter((entry) => entry.id !== entryId);
}

export function combinedItemLabel(item: AggregatedShoppingItem): string {
  const name = collapseWhitespace(item.name);
  const nameLower = name.toLowerCase();
  const unit = collapseWhitespace(item.unit).toLowerCase();
  const singularUnit = unit.endsWith("s") ? unit.slice(0, -1) : unit;
  if (item.kind !== "count") {
    return `${item.displayAmount} ${name}`;
  }
  if (item.container) {
    return `${item.amount} ${name}`;
  }
  if (nameLower === unit || nameLower === singularUnit) {
    return item.displayAmount;
  }
  if (nameLower.endsWith(` ${unit}`) || nameLower.endsWith(` ${singularUnit}`)) {
    const stem = name
      .slice(
        0,
        name.length - (nameLower.endsWith(` ${unit}`) ? unit.length : singularUnit.length),
      )
      .trim();
    if (stem) {
      return `${item.displayAmount} ${stem}`;
    }
  }
  return `${item.displayAmount} ${name}`;
}

export function formatCombinedShoppingList(
  items: AggregatedShoppingItem[],
): string {
  return items.map((item) => combinedItemLabel(item)).join("\n");
}

export function shoppingListItemCount(entries: ShoppingListEntryInput[]): number {
  return aggregateShoppingList(entries).length;
}
