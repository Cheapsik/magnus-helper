/**
 * The art library: every picture a page may pick for a campaign, in one place.
 * Files live in public/assets/magnus; ids are stable, paths are not part of any stored data.
 *
 * Art is decoration and never required. The GM's own picture always wins (a card portrait);
 * library art is picked only when a record's words fit it, by a stable rule, never at random;
 * and with nothing fitting, the page shows CATEGORY_FALLBACK instead.
 */

export type ArtCategory = "panorama" | "banner" | "seal" | "parchment" | "frame" | "portrait" | "place" | "icon";

/** Which themes a picture belongs to. Only Grimdark exists today; a picture of another theme is skipped there. */
export type ArtTheme = "grimdark";

export type ArtAsset = {
  path: string;
  category: ArtCategory;
  purpose: string;
  theme: ArtTheme;
  /** Look of the picture, so a future theme or setting can filter the library. */
  style: string[];
  /** Lowercase word stems that make this picture a fair illustration of a record. */
  keywords?: string[];
  /** Native pixel width, so wide art is never stretched past it. */
  width?: number;
};

/** What a page shows when no picture fits. */
export const CATEGORY_FALLBACK: Record<ArtCategory, "none" | "monogram" | "icon"> = {
  panorama: "none",
  banner: "none",
  seal: "none",
  parchment: "none",
  frame: "none",
  portrait: "monogram",
  place: "icon",
  icon: "icon",
};

const ENGRAVING = ["engraving", "sepia", "late-medieval"];

const A = (path: string, category: ArtCategory, purpose: string, keywords?: string[]): ArtAsset => ({
  path,
  category,
  purpose,
  theme: "grimdark",
  style: category === "icon" ? ["brass-line"] : ENGRAVING,
  keywords,
});

export const ART = {
  "panorama.river-city": { ...A("panoramas/imperial-river-city.webp", "panorama", "campaign hero engraving"), width: 1604 },
  "panorama.harbour": { ...A("panoramas/merchant-harbour.webp", "panorama", "campaign hero engraving"), width: 783 },
  "panorama.mountain-fortress": { ...A("panoramas/mountain-fortress.webp", "panorama", "campaign hero engraving"), width: 782 },
  "panorama.forest": { ...A("panoramas/ancient-forest.webp", "panorama", "campaign hero engraving"), width: 782 },
  "panorama.ruins": { ...A("panoramas/ruined-abbey.webp", "panorama", "campaign hero engraving"), width: 783 },
  "banner.griffin": A("heraldry/banners/griffin-banner.webp", "banner", "hero banner, gold frame over a cloth backing"),
  "banner.griffin-red": A("heraldry/banners/griffin-red.webp", "banner", "hero banner, small opaque"),
  "banner.wolf-black": A("heraldry/banners/wolf-black.webp", "banner", "hero banner, small opaque"),
  "banner.tree-green": A("heraldry/banners/tree-green.webp", "banner", "hero banner, small opaque"),
  "banner.serpent-purple": A("heraldry/banners/serpent-purple.webp", "banner", "hero banner, small opaque"),
  "banner.skull-black": A("heraldry/banners/skull-black.webp", "banner", "hero banner, small opaque"),
  "banner.cross-ivory": A("heraldry/banners/cross-ivory.webp", "banner", "hero banner, small opaque"),
  "seal.griffin-cord": A("heraldry/seals/griffin-wax-seal-with-cord.webp", "seal", "wax seal on the next-session parchment"),
  // These two are drawn by border-image in index.css (.document-surface, .surface-ornate); keep the paths in step.
  "parchment.torn": A("parchment/torn-blank-sheet.webp", "parchment", "next-session card, 9-slice"),
  "frame.acanthus": A("frames/acanthus-frame.webp", "frame", "campaign status panel, 9-slice"),

  "portrait.aged-merchant": A("portraits/aged-merchant.webp", "portrait", "npc", ["kupi", "kupc", "kupca", "handl", "merchant", "trader", "lichwiar", "bankier"]),
  "portrait.bald-mercenary": A("portraits/bald-mercenary.webp", "portrait", "npc", ["najemni", "mercenar", "zbir", "osiłek", "ochroniarz", "zabijak"]),
  "portrait.bearded-traveller": A("portraits/bearded-traveller.webp", "portrait", "npc", ["podróż", "pielgrzym", "travel", "woźnic", "przewodni"]),
  "portrait.courtier": A("portraits/courtier.webp", "portrait", "npc", ["dworza", "urzędni", "radc", "burmistrz", "poseł", "courtier", "official"]),
  "portrait.cultist": A("portraits/cultist.webp", "portrait", "npc", ["kult", "heret", "cultist", "nekromant", "czarnoksięż"]),
  "portrait.dwarf-warrior": A("portraits/dwarf-warrior.webp", "portrait", "npc", ["krasnolud", "dwarf"]),
  "portrait.elder-scholar": A("portraits/elder-scholar.webp", "portrait", "npc", ["uczon", "mędrc", "medrc", "magist", "mag ", "alchemi", "skryb", "bibliotek", "scholar", "wizard", "profesor", "lekarz", "medyk"]),
  "portrait.elf-woman": A("portraits/elf-woman.webp", "portrait", "npc", ["elf$", "elfk", "elfi", "elfa$", "elfów"]),
  "portrait.helmeted-guard": A("portraits/helmeted-guard.webp", "portrait", "npc", ["straż", "strażni", "wartown", "guard", "kapitan", "sierżant", "rycerz", "knight"]),
  "portrait.hooded-scout": A("portraits/hooded-scout.webp", "portrait", "npc", ["zwiad", "tropiciel", "łowc", "myśliw", "scout", "ranger", "hunter"]),
  "portrait.hooded-wanderer": A("portraits/hooded-wanderer.webp", "portrait", "npc", ["wędrow", "tułacz", "nieznajom", "zakapturz", "wanderer", "stranger"]),
  "portrait.innkeeper": A("portraits/innkeeper.webp", "portrait", "npc", ["karczm", "oberż", "gospodar", "szynk", "innkeeper", "barman"]),
  "portrait.monk": A("portraits/monk.webp", "portrait", "npc", ["mnich", "kapłan", "kaplan", "zakonni", "opat", "przeor", "monk", "priest", "duchown"]),
  "portrait.street-rogue": A("portraits/street-rogue.webp", "portrait", "npc", ["złodziej", "łotr", "rzezimieszek", "przemytni", "szpieg", "rogue", "thief", "kieszonkow"]),
  "portrait.veteran": A("portraits/veteran.webp", "portrait", "npc", ["weteran", "żołnierz", "zolnierz", "wojak", "veteran", "soldier", "sierżant"]),
  "portrait.young-noble": A("portraits/young-noble.webp", "portrait", "npc", ["szlachci", "szlachet", "hrabi", "baron", "książ", "dziedzic", "noble", "lord$", "dama$", "damy$", "lady$"]),

  "place.cathedral": A("locations/cathedral.webp", "place", "map pin", ["katedr", "świątyni", "swiatyni", "kości", "kaplic", "klasztor", "opactw", "temple", "church"]),
  "place.cavern": A("locations/cavern.webp", "place", "map pin", ["jaskin", "grot", "pieczar", "kopalni", "loch", "krypt", "kanał", "cave", "crypt"]),
  "place.city-alley": A("locations/city-alley.webp", "place", "map pin", ["zaułek", "zaulek", "slums", "nory", "alley"]),
  "place.city-gate": A("locations/city-gate.webp", "place", "map pin", ["bram", "mury$", "murów", "murach", "gate", "rogatk"]),
  "place.harbour-docks": A("locations/harbour-docks.webp", "place", "map pin", ["doki", "doków", "dokach", "dok ", "port ", "portu", "porcie", "portow", "przystań", "nabrzeż", "harbour", "harbor"]),
  "place.market-square": A("locations/market-square.webp", "place", "map pin", ["targ", "rynek", "bazar", "jarmark", "market"]),
  "place.old-town-street": A("locations/old-town-street.webp", "place", "map pin", ["ulic", "dzielnic", "miast", "stare", "street", "district", "town"]),
  "place.roadside-inn": A("locations/roadside-inn.webp", "place", "map pin", ["zajazd", "gospod", "oberż", "inn"]),
  "place.shipyard": A("locations/shipyard.webp", "place", "map pin", ["stoczni", "magazyn", "skład", "warehouse", "shipyard"]),
  "place.tavern-exterior": A("locations/tavern-exterior.webp", "place", "map pin", ["karczm", "tawern", "szynk", "tavern", "pub"]),
  "place.town-square": A("locations/town-square.webp", "place", "map pin", ["plac$", "placu", "placem", "ratusz", "square", "wieś", "wies", "osad", "village"]),
  "place.watchtower": A("locations/watchtower.webp", "place", "map pin", ["wież", "wiez", "strażnic", "twierdz", "zamek", "zamk", "fort", "tower", "castle"]),

  "icon.book": A("icons/book.png", "icon", "sessions, tables, lore", ["księg", "ksieg", "bibliotek", "lektur", "kronik", "wspomn", "retrospek"]),
  "icon.campfire": A("icons/campfire.png", "icon", "rest scenes", ["ognisk", "obóz", "oboz", "odpoczyn", "nocleg", "karczm", "gospod", "zajazd", "uczt"]),
  "icon.coins": A("icons/coins.png", "icon", "trade scenes", ["handel", "targ", "kupi", "kupc", "zapłat", "zaplat", "łapów", "lapow", "skarb", "nagrod"]),
  "icon.compass": A("icons/compass.png", "icon", "travel scenes", ["podróż", "podroz", "droga$", "drodze", "drogą", "drogę", "wypraw", "przybyc", "wyjazd", "rzek", "barka", "statek", "rejs"]),
  "icon.crown": A("icons/crown.png", "icon", "court scenes", ["dwór", "dwor", "audiencj", "hrabi", "baron", "król", "krol", "książ", "ksiaz", "szlacht"]),
  "icon.dice": A("icons/dice.png", "icon", "dice roller"),
  "icon.eye": A("icons/eye.png", "icon", "investigation scenes", ["śledz", "sledz", "obserw", "szpieg", "przeszuk", "tropy", "trop", "inwigil", "podsłuch", "podsluch", "zwiad"]),
  "icon.key": A("icons/key.png", "icon", "secrets", ["sekret", "tajemn", "klucz", "zagadk", "skrytk", "włam", "wlam"]),
  "icon.map": A("icons/map.png", "icon", "maps, places", ["map", "eksplor", "teren", "okolic"]),
  "icon.quill": A("icons/quill.png", "icon", "sessions, notes"),
  "icon.scales": A("icons/scales.png", "icon", "tests, trials", ["sąd", "proces", "rozpraw", "negocj", "układ", "uklad", "umow"]),
  "icon.scroll": A("icons/scroll.png", "icon", "threads, default scene"),
  "icon.skull": A("icons/skull.png", "icon", "danger scenes", ["śmier", "smier", "trup", "ciał", "cial", "nieumar", "kult", "rytuał", "rytual", "krypt", "cmentarz", "morderst", "zabój"]),
  "icon.swords": A("icons/swords.png", "icon", "combat", ["walk", "bitw", "atak", "zasadzk", "starci", "pojedyn", "bójk", "bojk", "napad", "obron"]),
  "icon.tent": A("icons/tent.png", "icon", "camp scenes", ["namiot", "biwak", "las$", "lasu", "lesie", "lasem", "lasy", "puszcz", "dzicz", "postój", "postoj"]),
} as const satisfies Record<string, ArtAsset>;

export type ArtId = keyof typeof ART;

export function artUrl(id: ArtId): string {
  return `${import.meta.env.BASE_URL}assets/magnus/${ART[id].path}`;
}

function idsOf(category: ArtCategory): ArtId[] {
  return (Object.keys(ART) as ArtId[]).filter((id) => ART[id].category === category);
}

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Keywords match at the start of a word ("kup" never fires inside "skupisko"); a trailing "$" asks for the whole
 * word ("elf$" skips "Elfriede"). No lookbehind, which older Safari cannot parse. Compiled once per category.
 */
const matchers = new Map<ArtCategory, { id: ArtId; re: RegExp }[]>();
function matchersOf(category: ArtCategory) {
  let list = matchers.get(category);
  if (!list) {
    list = idsOf(category).flatMap((id) =>
      ((ART[id] as ArtAsset).keywords ?? []).map((word) => {
        const whole = word.endsWith("$");
        const stem = escape(whole ? word.slice(0, -1) : word);
        return { id, re: new RegExp(`[^\\p{L}]${stem}${whole ? "(?![\\p{L}])" : ""}`, "u") };
      }),
    );
    matchers.set(category, list);
  }
  return list;
}

/** The asset whose keyword starts a word earliest in the text; ties go to registry order. */
function matchByKeyword(text: string, category: ArtCategory): ArtId | null {
  const haystack = ` ${text.toLowerCase()} `;
  let best: { id: ArtId; at: number } | null = null;
  for (const { id, re } of matchersOf(category)) {
    const at = haystack.search(re);
    if (at >= 0 && (!best || at < best.at)) best = { id, at };
  }
  return best?.id ?? null;
}

/**
 * A stock engraving for an NPC only when its own words say what it is;
 * otherwise null, and the caller shows a neutral plate instead of a misleading face.
 */
export function portraitArtFor(text: string): ArtId | null {
  return matchByKeyword(text, "portrait");
}

/** A place gets a picture only when its words name what one shows; otherwise the caller shows the pin's icon. */
export function placeArtFor(text: string): ArtId | null {
  return matchByKeyword(text, "place");
}

export function sceneIconFor(text: string): ArtId {
  return matchByKeyword(text, "icon") ?? "icon.scroll";
}
