export const FORAGING_SAFETY_BANNER =
  "Educational field reference only—never forage or consume wild plants from a single app alone. Cross-check with a regional field guide or expert.";

export type PlateCallout = {
  n: 1 | 2 | 3;
  label: string;
  x: number;
  y: number;
};

export type GuideImage = {
  src: string;
  alt: string;
  caption: string;
};

export type ToxicLookalike = {
  name: string;
  scientificName: string;
  warning: string;
};

export type ForagingCard = {
  slug: string;
  commonName: string;
  scientificName: string;
  apothecaryItems: string[];
  recipeSlugs: string[];
  recipeBadge: string;
  plate: GuideImage;
  wildPhoto: GuideImage;
  callouts: PlateCallout[];
  distinctiveFeatures: string[];
  habitat: string;
  usdaZones: string;
  lookalikes: ToxicLookalike[];
  prepRules: string[];
};

export const FORAGING_CARDS: ForagingCard[] = [
  {
    slug: "plantain-leaf",
    commonName: "Plantain Leaf",
    scientificName: "Plantago major / P. lanceolata",
    apothecaryItems: ["Dried plantain leaf"],
    recipeSlugs: ["calendula-plantain-salve"],
    recipeBadge: "Used in 1 Apothecary Recipe",
    plate: {
      src: "/images/foraging/plantain-plate.jpg",
      alt: "Naturalist botanical plate of Plantago major",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland, Österreich und der Schweiz (1885) · Public domain",
    },
    wildPhoto: {
      src: "/images/foraging/plantain-wild.jpg",
      alt: "Wild Plantago major flower spikes",
      caption: "Rasbak · Wikimedia Commons · CC BY-SA 3.0",
    },
    callouts: [
      { n: 1, label: "Basal rosette of broad oval leaves", x: 48, y: 62 },
      { n: 2, label: "Strong parallel veins running the length of the leaf", x: 32, y: 78 },
      { n: 3, label: "Narrow, rat-tail flower spike", x: 42, y: 28 },
    ],
    distinctiveFeatures: [
      "Grows as a low basal rosette; common plantain (P. major) has wide oval leaves, while English plantain (P. lanceolata) has narrower lance-shaped leaves.",
      "Leaf veins run in strong parallel lines from base to tip and stay intact if you gently tear the leaf.",
      "Sends up a leafless stalk topped with a dense, greenish-brown flower spike that later turns into tiny seed capsules.",
    ],
    habitat:
      "Lawns, packed paths, field edges, and sunny disturbed ground. USDA Zones 3–9; common across North Carolina and most of the continental U.S.",
    usdaZones: "3–9",
    lookalikes: [
      {
        name: "Foxglove seedlings",
        scientificName: "Digitalis purpurea",
        warning:
          "Young foxglove leaves can look like a plantain rosette but lack the strong parallel veins and are highly toxic if eaten.",
      },
    ],
    prepRules: [
      "Harvest leaves from clean, unsprayed ground away from roadsides and pet traffic.",
      "Rinse well, strip damaged leaves, and dry thoroughly before oil infusion.",
      "Plantain is a traditional topical herb; this card is not a license to eat unidentified yard weeds.",
    ],
  },
  {
    slug: "mullein-leaf",
    commonName: "Mullein Leaf",
    scientificName: "Verbascum thapsus",
    apothecaryItems: ["Dried mullein leaf"],
    recipeSlugs: ["mullein-thyme-oxymel"],
    recipeBadge: "Used in 1 Apothecary Recipe",
    plate: {
      src: "/images/foraging/mullein-plate.jpg",
      alt: "Naturalist botanical plate of woolly mullein",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland (1885), Verbascum phlomoides plate · Public domain. Compare with common mullein V. thapsus in the wild photo.",
    },
    wildPhoto: {
      src: "/images/foraging/mullein-wild.jpg",
      alt: "Wild Verbascum thapsus in flower",
      caption: "Forest & Kim Starr · Wikimedia Commons · CC BY 3.0",
    },
    callouts: [
      { n: 1, label: "Tall flower spike with yellow blooms", x: 38, y: 28 },
      { n: 2, label: "Large, densely woolly leaves", x: 62, y: 58 },
      { n: 3, label: "Basal rosette in the first year", x: 58, y: 78 },
    ],
    distinctiveFeatures: [
      "First-year plants form a gray-green rosette of thick, felted leaves that feel like flannel.",
      "Second-year plants send up a single stout stalk, often 4–7 feet tall, lined with yellow flowers.",
      "Leaves clasp the stem and stay densely hairy on both sides; the whole plant looks dusty or woolly.",
    ],
    habitat:
      "Dry fields, gravelly banks, railroad edges, and sunny waste ground. USDA Zones 3–9; widespread in North Carolina.",
    usdaZones: "3–9",
    lookalikes: [
      {
        name: "Foxglove",
        scientificName: "Digitalis purpurea",
        warning:
          "Foxglove also makes a tall flower spike, but the leaves are not woolly and the tubular flowers are typically pink-purple with spotted throats. Foxglove is deadly if eaten.",
      },
      {
        name: "Comfrey",
        scientificName: "Symphytum officinale",
        warning:
          "Comfrey leaves are hairy but bristly rather than felted, and the plant carries nodding bell-shaped flowers. Do not substitute comfrey for mullein leaf.",
      },
    ],
    prepRules: [
      "Wear gloves if the hairs irritate your skin.",
      "Harvest first-year leaves or clean second-year leaves, dry them fully, and strain teas or oxymels through fine cloth so the hairs do not reach the throat.",
      "Never harvest a mystery spike without confirming the woolly leaves.",
    ],
  },
  {
    slug: "stinging-nettle",
    commonName: "Stinging Nettle",
    scientificName: "Urtica dioica",
    apothecaryItems: ["Dried nettle leaf"],
    recipeSlugs: ["nettle-elderflower-tincture"],
    recipeBadge: "Used in 1 Apothecary Recipe",
    plate: {
      src: "/images/foraging/nettle-plate.jpg",
      alt: "Naturalist botanical plate of Urtica dioica",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland, Österreich und der Schweiz (1885) · Public domain",
    },
    wildPhoto: {
      src: "/images/foraging/nettle-wild.jpg",
      alt: "Wild Urtica dioica plants",
      caption: "MARKELLOS · Wikimedia Commons · Public domain",
    },
    callouts: [
      { n: 1, label: "Opposite, coarsely toothed leaves", x: 48, y: 42 },
      { n: 2, label: "Stinging hairs along stem and leaf stalks", x: 62, y: 78 },
      { n: 3, label: "Drooping green flower clusters in the leaf axils", x: 58, y: 28 },
    ],
    distinctiveFeatures: [
      "Erect stems with opposite pairs of pointed, sharply serrated leaves.",
      "Hollow stinging hairs cover stems and the undersides of leaves; a brush against bare skin raises a welt.",
      "Tiny green flowers hang in branched clusters from the leaf axils in summer.",
    ],
    habitat:
      "Moist woods edges, stream banks, fence rows, and rich disturbed soil. USDA Zones 3–10; common in western and piedmont North Carolina.",
    usdaZones: "3–10",
    lookalikes: [
      {
        name: "Dead-nettle / purple dead-nettle",
        scientificName: "Lamium spp.",
        warning:
          "Lamium has similar opposite toothed leaves but square mint-family stems, no true sting, and usually purple or white hooded flowers. It is not the nettle used in this tincture.",
      },
      {
        name: "Wood nettle",
        scientificName: "Laportea canadensis",
        warning:
          "Wood nettle also stings and has alternate rather than opposite leaves. Confirm opposite leaves before you harvest Urtica dioica.",
      },
    ],
    prepRules: [
      "Always wear gloves. Blanching, drying, or tincturing quiets the sting; raw leaves do not belong in a salad unless you know the preparation.",
      "Harvest young tops before flowering when possible, away from sprayed ditches.",
      "Nettle is traditionally considered drying; this card is field identification, not dosing advice.",
    ],
  },
  {
    slug: "american-elderberry",
    commonName: "American Elderberry",
    scientificName: "Sambucus canadensis",
    apothecaryItems: ["Dried elderflower", "Dried elderberries"],
    recipeSlugs: ["nettle-elderflower-tincture", "elderberry-spice-syrup"],
    recipeBadge: "Used in 2 Apothecary Recipes",
    plate: {
      src: "/images/foraging/elderberry-plate.jpg",
      alt: "Naturalist botanical plate of elder with flower umbels and dark berries",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland (1885), Sambucus nigra plate · Public domain. American elderberry (S. canadensis) shares the same flat umbels and dark berry clusters.",
    },
    wildPhoto: {
      src: "/images/foraging/elderberry-wild.jpg",
      alt: "Wild American elderberry with ripe dark fruit",
      caption:
        "Sambucus nigra subsp. canadensis, Indiana · Wikimedia Commons · CC BY 2.5",
    },
    callouts: [
      { n: 1, label: "Opposite serrated leaflets", x: 62, y: 48 },
      { n: 2, label: "Flat-topped white flower clusters", x: 48, y: 22 },
      { n: 3, label: "Dark purple-black drooping berries", x: 78, y: 78 },
    ],
    distinctiveFeatures: [
      "Opposite compound leaves with 5–11 finely toothed leaflets.",
      "Lacy, flat-topped white flower clusters (umbels) in late spring.",
      "Dark purple-black berry clusters that droop in late summer; stems have a soft, white, warty pith.",
    ],
    habitat:
      "Damp woods, creek banks, drainage ditches, and sunny woodland edges. USDA Zones 3–9; common across North Carolina.",
    usdaZones: "3–9",
    lookalikes: [
      {
        name: "Pokeweed",
        scientificName: "Phytolacca americana",
        warning:
          "Smooth, purple-tinged stalks and elongated, hanging berry spikes (not flat-topped clusters). All parts toxic.",
      },
      {
        name: "Water hemlock",
        scientificName: "Cicuta maculata",
        warning:
          "White umbrella-shaped flowers in wet areas, but hollow stems with purple streaks and deadly roots.",
      },
    ],
    prepRules: [
      "Never eat raw berries, leaves, or stems — always cook ripe berries thoroughly.",
      "Harvest only fully ripe dark berry clusters or fully open flower umbels from plants you have confirmed in flower and fruit.",
      "Strip berries from the stems; stems, leaves, bark, and unripe fruit are not food.",
    ],
  },
  {
    slug: "white-willow-bark",
    commonName: "White Willow Bark",
    scientificName: "Salix alba / native Salix spp.",
    apothecaryItems: ["Dried white willow bark, cut"],
    recipeSlugs: ["white-willow-ginger-tincture"],
    recipeBadge: "Used in 1 Apothecary Recipe",
    plate: {
      src: "/images/foraging/willow-plate.jpg",
      alt: "Naturalist botanical plate of Salix alba",
      caption:
        "Otto Wilhelm Thomé, Flora von Deutschland, Österreich und der Schweiz (1885) · Public domain",
    },
    wildPhoto: {
      src: "/images/foraging/willow-wild.jpg",
      alt: "White willow foliage on a living tree",
      caption: "Wikimedia Commons file Salix alba 002.jpg · CC BY-SA 2.5",
    },
    callouts: [
      { n: 1, label: "Narrow lance-shaped leaves with finely toothed edges", x: 42, y: 32 },
      { n: 2, label: "Silky pale underside on white willow leaves", x: 28, y: 48 },
      { n: 3, label: "Catkins on a separate flowering shoot", x: 72, y: 42 },
    ],
    distinctiveFeatures: [
      "White willow has long, narrow leaves that are green above and silky-white beneath.",
      "Trees and large shrubs grow along water; twigs are flexible and often yellowish to olive.",
      "Early spring catkins appear before or with the leaves. Bark used by herbalists is taken from young twigs, not stripped from a living trunk.",
    ],
    habitat:
      "Streambanks, pond edges, wet meadows, and floodplains. USDA Zones 2–9; native willows are common across North Carolina.",
    usdaZones: "2–9",
    lookalikes: [
      {
        name: "Oleander",
        scientificName: "Nerium oleander",
        warning:
          "Oleander has willow-like leaves but milky sap, showy pink or white flowers, and is highly toxic. It is an ornamental, not a streambank willow.",
      },
    ],
    prepRules: [
      "Harvest only small amounts of young twig bark from abundant stands, and never girdle a living tree.",
      "Willow bark contains salicylates. Do not use if you take aspirin or blood thinners, have a salicylate allergy, or have been told to avoid aspirin.",
      "Positive identification of willow is still not a substitute for a regional woody-plant guide.",
    ],
  },
];

export function getForagingCard(slug: string): ForagingCard | undefined {
  return FORAGING_CARDS.find((card) => card.slug === slug);
}

export function foragingCardMatchesQuery(card: ForagingCard, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return [card.commonName, card.scientificName, card.habitat, ...card.apothecaryItems]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}
