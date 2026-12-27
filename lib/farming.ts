export type GrowCard = {
  slug: string;
  commonName: string;
  scientificName: string;
  recipeSlugs: string[];
  recipeBadge: string;
  plate: {
    src: string;
    alt: string;
    caption: string;
  };
  zones: string;
  sun: string;
  spacing: string;
  harvestDaysLabel: string;
  whenToPlant: string;
  soilAndWater: string;
  care: string;
  harvestAndYield: string;
  frost: {
    plantWeeksFromLastSpringFrost: number;
    plantWindowDays: number;
    daysToHarvest: number;
    harvestWindowDays: number;
    growthDurationDays: number;
    fallPlanted: boolean;
    fallPlantWeeksBeforeFirstFrost?: number;
  };
};

export const GROW_CARDS: GrowCard[] = [
  {
    slug: "calendula",
    commonName: "Calendula",
    scientificName: "Calendula officinalis",
    recipeSlugs: ["calendula-plantain-salve"],
    recipeBadge: "Apothecary: Skin Salve",
    plate: {
      src: "/images/farming/calendula-plate.jpg",
      alt: "Köhler botanical plate of Calendula officinalis",
      caption:
        "Köhler's Medizinal-Pflanzen, Tafel 24 (1887) · Public domain",
    },
    zones: "2–11 (Annual)",
    sun: "Full Sun (6+ hrs)",
    spacing: "8–12 in apart",
    harvestDaysLabel: "45–55 days",
    whenToPlant:
      "Direct sow 2–4 weeks before your last spring frost, or again in late summer for a fall crop in mild zones like NC Zone 7b. Thrives in cool spring and fall weather.",
    soilAndWater:
      "Well-drained average soil — avoid over-fertilizing, since rich soil makes more leaves and fewer blooms. Water 1 inch per week.",
    care: "Deadhead spent flowers regularly to keep blooms coming all season. Self-seeds readily.",
    harvestAndYield:
      "Pick whole flower heads at midday once the dew dries and petals are sticky with resin. Dry flat on screens out of direct sun (7–10 days). Expect 1–2 oz dried flowers per 4–6 plants per flush.",
    frost: {
      plantWeeksFromLastSpringFrost: -3,
      plantWindowDays: 14,
      daysToHarvest: 50,
      harvestWindowDays: 70,
      growthDurationDays: 50,
      fallPlanted: false,
    },
  },
  {
    slug: "peppermint",
    commonName: "Peppermint",
    scientificName: "Mentha × piperita",
    recipeSlugs: ["peppermint-ginger-fennel-tincture"],
    recipeBadge: "Apothecary: Digestive Tincture",
    plate: {
      src: "/images/farming/peppermint-plate.jpg",
      alt: "Köhler botanical plate of Mentha piperita",
      caption: "Köhler's Medizinal-Pflanzen, Tafel 95 (1887) · Public domain",
    },
    zones: "3–11 (Perennial)",
    sun: "Full Sun to Part Shade",
    spacing: "18–24 in apart",
    harvestDaysLabel: "70–90 days",
    whenToPlant:
      "Set rooted cuttings or nursery starts 1–2 weeks after the last spring frost. Mint also transplants well in early fall, about 6 weeks before the first frost.",
    soilAndWater:
      "Rich, moisture-retentive soil. Keep evenly watered; mint sulks in drought and in standing water.",
    care: "Grow in a pot or sunk tub — peppermint runs. Cut back after the first flush to force a second harvest.",
    harvestAndYield:
      "Cut stems just before bloom, morning after dew dries. Dry in loose bundles. A mature patch yields several ounces of dried leaf per season.",
    frost: {
      plantWeeksFromLastSpringFrost: 1,
      plantWindowDays: 21,
      daysToHarvest: 80,
      harvestWindowDays: 40,
      growthDurationDays: 80,
      fallPlanted: false,
    },
  },
  {
    slug: "lemon-balm",
    commonName: "Lemon Balm",
    scientificName: "Melissa officinalis",
    recipeSlugs: ["chamomile-lemon-balm-tincture"],
    recipeBadge: "Apothecary: Calm Tincture",
    plate: {
      src: "/images/farming/lemon-balm-plate.jpg",
      alt: "Thomé botanical plate of Melissa officinalis",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland, Österreich und der Schweiz (1885) · Public domain",
    },
    zones: "4–9 (Perennial)",
    sun: "Full Sun to Part Shade",
    spacing: "18 in apart",
    harvestDaysLabel: "70 days",
    whenToPlant:
      "Direct sow or transplant after the last spring frost. In mild winters it overwinters and leafs out early.",
    soilAndWater:
      "Average well-drained soil. Water weekly if rain is short; lemon balm handles brief dry spells once established.",
    care: "Shear plants by half in midsummer to keep leaves tender. It self-seeds freely.",
    harvestAndYield:
      "Harvest leafy tops before flowering for the best lemon scent. Dry quickly out of direct sun. Expect repeated cuttings from each plant.",
    frost: {
      plantWeeksFromLastSpringFrost: 0,
      plantWindowDays: 21,
      daysToHarvest: 70,
      harvestWindowDays: 45,
      growthDurationDays: 70,
      fallPlanted: false,
    },
  },
  {
    slug: "thyme",
    commonName: "Thyme",
    scientificName: "Thymus vulgaris",
    recipeSlugs: ["mullein-thyme-oxymel"],
    recipeBadge: "Apothecary: Throat Oxymel",
    plate: {
      src: "/images/farming/thyme-plate.jpg",
      alt: "Köhler botanical plate of Thymus vulgaris",
      caption: "Köhler's Medizinal-Pflanzen, Tafel 271 (1887) · Public domain",
    },
    zones: "5–9 (Perennial)",
    sun: "Full Sun (6+ hrs)",
    spacing: "12 in apart",
    harvestDaysLabel: "75–90 days",
    whenToPlant:
      "Transplant starts 1–2 weeks after the last spring frost. Direct sow indoors 6–8 weeks before last frost if you are starting from seed.",
    soilAndWater:
      "Lean, sharply drained soil. Water deeply but infrequently; thyme hates wet feet.",
    care: "Trim lightly after flowering to keep plants compact. Mulch with gravel rather than soggy bark.",
    harvestAndYield:
      "Snip sprigs in the morning once plants are 6 inches tall. Dry whole stems, then strip the leaves. A few plants cover a household oxymel batch.",
    frost: {
      plantWeeksFromLastSpringFrost: 1,
      plantWindowDays: 21,
      daysToHarvest: 85,
      harvestWindowDays: 40,
      growthDurationDays: 85,
      fallPlanted: false,
    },
  },
  {
    slug: "german-chamomile",
    commonName: "German Chamomile",
    scientificName: "Matricaria chamomilla",
    recipeSlugs: ["chamomile-lemon-balm-tincture"],
    recipeBadge: "Apothecary: Calm Tincture",
    plate: {
      src: "/images/farming/chamomile-plate.jpg",
      alt: "Thomé botanical plate of Matricaria chamomilla",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland, Österreich und der Schweiz (1885) · Public domain",
    },
    zones: "3–9 (Annual)",
    sun: "Full Sun (6+ hrs)",
    spacing: "6–8 in apart",
    harvestDaysLabel: "60–65 days",
    whenToPlant:
      "Direct sow 2–3 weeks before the last spring frost. Seed needs light to germinate, so press it onto the soil rather than burying it.",
    soilAndWater:
      "Average soil. Keep evenly moist until seedlings establish, then water about 1 inch per week.",
    care: "Thin overcrowded rows. Harvest often so plants keep producing flowers.",
    harvestAndYield:
      "Pick flower heads when the white petals flatten. Dry on screens. A 4-foot row can fill a small apothecary jar over several pickings.",
    frost: {
      plantWeeksFromLastSpringFrost: -2,
      plantWindowDays: 14,
      daysToHarvest: 62,
      harvestWindowDays: 30,
      growthDurationDays: 62,
      fallPlanted: false,
    },
  },
  {
    slug: "fennel",
    commonName: "Fennel",
    scientificName: "Foeniculum vulgare",
    recipeSlugs: ["peppermint-ginger-fennel-tincture"],
    recipeBadge: "Apothecary: Digestive Tincture",
    plate: {
      src: "/images/farming/fennel-plate.jpg",
      alt: "Thomé botanical plate of Foeniculum vulgare",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland, Österreich und der Schweiz (1885) · Public domain",
    },
    zones: "4–9 (Perennial)",
    sun: "Full Sun (6+ hrs)",
    spacing: "12–18 in apart",
    harvestDaysLabel: "90–110 days",
    whenToPlant:
      "Direct sow around the last spring frost. Fennel resents transplanting; sow where it will grow.",
    soilAndWater:
      "Deep, well-drained soil. Water regularly while plants are young.",
    care: "Keep flower heads from shattering if you want seed. Give it a back-of-border spot; it grows tall.",
    harvestAndYield:
      "Collect seed heads when they turn tan, then finish drying indoors. Leaf harvest can start earlier for kitchen use.",
    frost: {
      plantWeeksFromLastSpringFrost: 0,
      plantWindowDays: 21,
      daysToHarvest: 100,
      harvestWindowDays: 25,
      growthDurationDays: 100,
      fallPlanted: false,
    },
  },
  {
    slug: "horseradish",
    commonName: "Horseradish",
    scientificName: "Armoracia rusticana",
    recipeSlugs: ["fire-cider"],
    recipeBadge: "Apothecary: Fire Cider",
    plate: {
      src: "/images/farming/horseradish-plate.jpg",
      alt: "Public-domain botanical plate of horseradish",
      caption:
        "Henry M. Lyman, horse-radish plate · Science History Institute / Wikimedia Commons · Public domain",
    },
    zones: "3–9 (Perennial)",
    sun: "Full Sun to Part Shade",
    spacing: "18–24 in apart",
    harvestDaysLabel: "140–160 days",
    whenToPlant:
      "Plant root cuttings 2–3 weeks before the last spring frost, as soon as the soil can be worked.",
    soilAndWater:
      "Deep, loose soil so roots can size up. Keep evenly moist; drought makes roots woody and extra hot.",
    care: "Contain the bed — horseradish spreads from leftover root pieces. Remove flower stalks if they appear.",
    harvestAndYield:
      "Dig roots after the first fall frost for the best bite, or the following spring. One plant can yield a pound or more of usable root.",
    frost: {
      plantWeeksFromLastSpringFrost: -3,
      plantWindowDays: 21,
      daysToHarvest: 150,
      harvestWindowDays: 30,
      growthDurationDays: 150,
      fallPlanted: false,
    },
  },
  {
    slug: "garlic",
    commonName: "Garlic",
    scientificName: "Allium sativum",
    recipeSlugs: ["fire-cider"],
    recipeBadge: "Apothecary: Fire Cider",
    plate: {
      src: "/images/farming/garlic-plate.jpg",
      alt: "Bentley and Trimen botanical plate of Allium sativum",
      caption:
        "Bentley & Trimen, Medicinal Plants (1880) · Public domain",
    },
    zones: "3–8 (Fall-planted)",
    sun: "Full Sun (6+ hrs)",
    spacing: "4–6 in apart",
    harvestDaysLabel: "90 days after spring growth",
    whenToPlant:
      "Plant cloves 4–6 weeks before your first fall frost so roots establish before the ground freezes. Harvest the following summer.",
    soilAndWater:
      "Loose, fertile, well-drained soil. Water in fall, then again in spring; ease off as tops yellow before harvest.",
    care: "Mulch after planting. Snap off hardneck scapes in late spring if they appear.",
    harvestAndYield:
      "Harvest when lower leaves brown. Cure bulbs in a dry, airy shade for 2–3 weeks. Each clove becomes one bulb.",
    frost: {
      plantWeeksFromLastSpringFrost: 0,
      plantWindowDays: 21,
      daysToHarvest: 240,
      harvestWindowDays: 21,
      growthDurationDays: 240,
      fallPlanted: true,
      fallPlantWeeksBeforeFirstFrost: 5,
    },
  },
  {
    slug: "yellow-onion",
    commonName: "Yellow Onion",
    scientificName: "Allium cepa",
    recipeSlugs: ["fire-cider"],
    recipeBadge: "Apothecary: Fire Cider",
    plate: {
      src: "/images/farming/onion-plate.jpg",
      alt: "Thomé botanical plate of Allium cepa",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland (1885), Allium cepa plate · Public domain",
    },
    zones: "3–9 (Annual)",
    sun: "Full Sun (6+ hrs)",
    spacing: "4–6 in apart",
    harvestDaysLabel: "90–110 days",
    whenToPlant:
      "Set transplants or onion sets 2–4 weeks before the last spring frost. Direct-sown seed goes in about the same window.",
    soilAndWater:
      "Fertile, well-drained soil. Keep evenly watered until bulbs swell, then taper off.",
    care: "Keep beds weeded; onion leaves do not shade out competition. Stop watering as tops fall.",
    harvestAndYield:
      "Pull when most tops have fallen. Cure in shade until necks are dry. A 10-foot row covers a household fire-cider batch.",
    frost: {
      plantWeeksFromLastSpringFrost: -3,
      plantWindowDays: 21,
      daysToHarvest: 100,
      harvestWindowDays: 21,
      growthDurationDays: 100,
      fallPlanted: false,
    },
  },
  {
    slug: "cayenne-pepper",
    commonName: "Cayenne Pepper",
    scientificName: "Capsicum annuum",
    recipeSlugs: ["fire-cider"],
    recipeBadge: "Apothecary: Fire Cider",
    plate: {
      src: "/images/farming/cayenne-plate.jpg",
      alt: "Köhler botanical plate of Capsicum annuum",
      caption: "Köhler's Medizinal-Pflanzen, Tafel 27 (1887) · Public domain",
    },
    zones: "5–11 (Annual)",
    sun: "Full Sun (6+ hrs)",
    spacing: "18 in apart",
    harvestDaysLabel: "70–90 days after transplant",
    whenToPlant:
      "Start seed indoors 8–10 weeks before the last spring frost. Transplant outdoors 1–2 weeks after that frost, once nights stay warm.",
    soilAndWater:
      "Warm, well-drained soil. Water deeply once or twice a week; avoid wetting leaves late in the day.",
    care: "Stake plants if they load up with fruit. Wear gloves when handling ripe pods.",
    harvestAndYield:
      "Pick red ripe pods and dry them whole or in flakes. A few plants yield more than enough cayenne for a household fire cider.",
    frost: {
      plantWeeksFromLastSpringFrost: 2,
      plantWindowDays: 14,
      daysToHarvest: 80,
      harvestWindowDays: 40,
      growthDurationDays: 80,
      fallPlanted: false,
    },
  },
  {
    slug: "ginger",
    commonName: "Ginger",
    scientificName: "Zingiber officinale",
    recipeSlugs: [
      "fire-cider",
      "white-willow-ginger-tincture",
      "elderberry-spice-syrup",
      "peppermint-ginger-fennel-tincture",
    ],
    recipeBadge: "Apothecary: 4 Recipes",
    plate: {
      src: "/images/farming/ginger-plate.jpg",
      alt: "Köhler botanical plate of Zingiber officinale",
      caption: "Köhler's Medizinal-Pflanzen, Tafel 146 (1887) · Public domain",
    },
    zones: "8–12 (Tender perennial)",
    sun: "Part Shade",
    spacing: "8–12 in apart",
    harvestDaysLabel: "8–10 months",
    whenToPlant:
      "Plant seed rhizomes 2–4 weeks after the last spring frost, once soil is warm. In zones colder than 8, grow in pots and bring them in before fall frost.",
    soilAndWater:
      "Rich, loose, moisture-retentive mix. Keep evenly moist, never waterlogged.",
    care: "Mulch to keep roots cool. Feed lightly through summer.",
    harvestAndYield:
      "Harvest young ginger at 4–6 months or mature rhizomes after 8–10 months when leaves yellow. Cure briefly before storing.",
    frost: {
      plantWeeksFromLastSpringFrost: 3,
      plantWindowDays: 21,
      daysToHarvest: 240,
      harvestWindowDays: 40,
      growthDurationDays: 240,
      fallPlanted: false,
    },
  },
  {
    slug: "turmeric",
    commonName: "Turmeric",
    scientificName: "Curcuma longa",
    recipeSlugs: ["fire-cider"],
    recipeBadge: "Apothecary: Fire Cider",
    plate: {
      src: "/images/farming/turmeric-plate.jpg",
      alt: "Köhler botanical plate of Curcuma longa",
      caption: "Köhler's Medizinal-Pflanzen, Tafel 199 (1887) · Public domain",
    },
    zones: "8–11 (Tender perennial)",
    sun: "Part Shade",
    spacing: "12 in apart",
    harvestDaysLabel: "8–10 months",
    whenToPlant:
      "Plant rhizomes 2–4 weeks after the last spring frost in warm soil. In cooler zones, start in pots indoors 6–8 weeks before last frost.",
    soilAndWater:
      "Rich, well-drained soil with steady moisture. Mulch to hold warmth and water.",
    care: "Keep plants out of cold wind. Lift pots before the first fall frost.",
    harvestAndYield:
      "Dig rhizomes after foliage dies back, usually 8–10 months after planting. Boil or steam, then dry slices for the pantry.",
    frost: {
      plantWeeksFromLastSpringFrost: 3,
      plantWindowDays: 21,
      daysToHarvest: 250,
      harvestWindowDays: 30,
      growthDurationDays: 250,
      fallPlanted: false,
    },
  },
];

export function getGrowCard(slug: string): GrowCard | undefined {
  return GROW_CARDS.find((card) => card.slug === slug);
}

export function growCardMatchesQuery(card: GrowCard, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return [card.commonName, card.scientificName, card.recipeBadge, card.zones]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}

export const GROW_CARD_SLUGS = GROW_CARDS.map((card) => card.slug);
