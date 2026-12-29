import { JAPANESE_ITEMS, JAPANESE_MATCHES, JAPANESE_NAMES } from './japaneseLife';
import type { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';
import { retainerCost, showmanCost } from './traits';
import { householdBackground } from './backgrounds';
import { GERMAN_ITEMS, GERMAN_MATCHES, GERMAN_NAMES } from './germanLife';
import { coin } from './money';
import { priced } from './prices';
import { noteIncome } from './yearbook';
import { isBritain, onEra, refill, inNation } from './era';
import { CHARITIES, TRIPS, inYear, LEGACY_VARIANT, PAINTINGS, PRICE_SCALE, VARIANTS, type Painting, type Variant, type VariantKind } from './spendingCatalog';
import { coolAll } from './backlash';
export { CHARITIES, TRIPS, PAINTINGS, type Charity, type Trip, type Painting, type Variant, type VariantKind } from './spendingCatalog';

// Your private life. A house in the right city, a cottage at Newport, a
// yacht, a box at the opera: they cost money to buy and to keep, and they buy
// standing in society, which bankers, shareholders and legislators notice.
// A good marriage brings money or connections; children follow.

export type ItemId = 'rooms' | 'townhouse' | 'mansion' | 'newport' | 'yacht' | 'railcar' | 'art' | 'opera' | 'trotters' | 'church' | 'university';

export interface Item {
  label: string;
  blurb: string;
  cost: number;
  /** Dollars a month to keep up. */
  upkeep: number;
  /** Social standing it brings, while you own it. */
  standing: number;
  /** Share of the cost it would fetch if sold: 0 for gifts. */
  resale: number;
  /** Notoriety it washes away when given. */
  absolves?: number;
}

export const ITEMS: Record<ItemId, Item> = {
  rooms: { label: 'Rooms at the Fifth Avenue Hotel', blurb: 'A suite with a parlor, the hotel\'s table and its servants. Respectable, and nobody calls on you there.', cost: 0, upkeep: 300, standing: 0, resale: 0 },
  townhouse: { label: 'A Brownstone House', blurb: 'Four stories on a good side street, a cook, a maid and a coachman. A man of business lives so.', cost: 60_000, upkeep: 800, standing: 8, resale: 0.7 },
  mansion: { label: 'A Mansion', blurb: 'Brownstone and marble on the best street in town, with a ballroom for two hundred.', cost: 400_000, upkeep: 3_000, standing: 20, resale: 0.6 },
  newport: { label: 'A Summer Cottage', blurb: 'Forty rooms on the cliffs. Society spends July and August there, and so must you.', cost: 250_000, upkeep: 2_000, standing: 15, resale: 0.6 },
  yacht: { label: 'A Steam Yacht', blurb: 'Teak decks and a crew of twenty, for the races and for entertaining senators.', cost: 150_000, upkeep: 1_500, standing: 10, resale: 0.5 },
  railcar: { label: 'A Private Railroad Car', blurb: 'Walnut paneling, a parlor and a cook. You arrive everywhere rested.', cost: 30_000, upkeep: 300, standing: 5, resale: 0.5 },
  art: { label: 'Old Masters', blurb: 'Paintings bought in Paris and London. They hold their value.', cost: 100_000, upkeep: 0, standing: 8, resale: 1 },
  opera: { label: 'A Box at the Theater', blurb: 'Where the old families can see you, and you them.', cost: 20_000, upkeep: 500, standing: 6, resale: 0 },
  trotters: { label: 'A Stable of Horses', blurb: 'The Commodore races his trotters up Harlem Lane. So can you.', cost: 60_000, upkeep: 800, standing: 7, resale: 0.5 },
  church: { label: 'Build a Church', blurb: 'A brownstone church with your name on the cornerstone. The pious forgive a great deal.', cost: 100_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
  university: { label: 'Endow a University', blurb: 'A university that bears your name for ever, as Vanderbilt, Cornell and Drew did.', cost: 1_000_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

/** Where you live: you always have exactly one, from rooms at a hotel to a mansion. */
export const HOMES: ItemId[] = ['rooms', 'townhouse', 'mansion'];
export const isHome = (id: ItemId) => HOMES.includes(id);

/** The home you live in. A game from before homes were kept has its rooms at the hotel. */
export function homeOf(p: Pick<Personal, 'owned'>): ItemId {
  return HOMES.find((h) => p.owned[h]) ?? 'rooms';
}

/** The home a new player can afford to keep: a mansion for a great fortune, a house for a comfortable one, rooms otherwise. */
export function startingHome(cash: number): ItemId {
  if (cash >= ITEMS.mansion.cost * 5) return 'mansion';
  if (cash >= ITEMS.townhouse.cost * 2.5) return 'townhouse';
  return 'rooms';
}

/** What you own, with the rooms you live in when a game from before homes were kept has none. */
export function livingIn(p: Pick<Personal, 'owned'>): ItemId[] {
  const ids = Object.keys(p.owned) as ItemId[];
  return HOMES.some((h) => p.owned[h]) ? ids : ['rooms', ...ids];
}

/** See that you live somewhere. Mutates the personal record. */
export function ensureHome(p: Pick<Personal, 'owned'>): void {
  if (!HOMES.some((h) => p.owned[h])) p.owned.rooms = true;
}

/** What moving to another home costs: its price, less what your present one fetches. */
export function homeCost(state: RailGameState, id: ItemId): number {
  const p = state.personal;
  const now = p ? homeOf(p) : 'rooms';
  return priced(state, ITEMS[id].cost) - priced(state, ITEMS[now].cost) * ITEMS[now].resale;
}

/** What a man of means bought in the London of the forties. The same nine things, as an Englishman had them. */
const BRITISH_ITEMS: Record<ItemId, Item> = {
  rooms: { label: 'Chambers in the Albany', blurb: 'A set of rooms off Piccadilly, with a man to look after you. Respectable, and nobody calls on you there.', cost: 0, upkeep: 75, standing: 0, resale: 0 },
  townhouse: { label: 'A House in Bloomsbury', blurb: 'A tall house on a good square, a cook, a maid and a man. A man of business lives so.', cost: 15_000, upkeep: 200, standing: 8, resale: 0.7 },
  mansion: { label: 'A House in Belgravia', blurb: 'Stucco and marble, with a ballroom for two hundred, where the Season can see you.', cost: 100_000, upkeep: 750, standing: 20, resale: 0.6 },
  newport: { label: 'A Country House', blurb: 'A great house and five thousand acres. Society goes to the country in August, and a gentleman has land.', cost: 120_000, upkeep: 600, standing: 18, resale: 0.7 },
  yacht: { label: 'A Yacht', blurb: 'A schooner of two hundred tons, and the Royal Yacht Squadron to sail her with, if they will have you.', cost: 30_000, upkeep: 400, standing: 10, resale: 0.5 },
  railcar: { label: 'A Private Saloon Carriage', blurb: 'Your own carriage, coupled to any express. You arrive everywhere rested.', cost: 5_000, upkeep: 75, standing: 5, resale: 0.5 },
  art: { label: 'Old Masters', blurb: 'Paintings bought from impoverished Italian princes. They hold their value.', cost: 25_000, upkeep: 0, standing: 8, resale: 1 },
  opera: { label: 'A Box at the Theater', blurb: 'In the Haymarket, where the old families can see you, and you them.', cost: 5_000, upkeep: 125, standing: 6, resale: 0 },
  trotters: { label: 'A Stable of Horses', blurb: 'A string at Newmarket and hunters at Melton Mowbray. Lords will talk to a man about horses who will talk to him of nothing else.', cost: 15_000, upkeep: 200, standing: 7, resale: 0.5 },
  church: { label: 'Build a Church', blurb: 'A Gothic church for a new railway town, with your name on the foundation stone. The pious forgive a great deal.', cost: 25_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
  university: { label: 'Endow a College', blurb: 'A college at Oxford or Cambridge, or a Mechanics\' Institute in every town on your line, that bears your name for ever.', cost: 250_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
};
const AMERICAN_ITEMS = { ...ITEMS };

/** What it costs to move house to another city. */
export const MOVE_COST = 25_000;

export type Match = 'heiress' | 'banker' | 'political' | 'love';

export const MATCHES: Record<Match, { label: string; blurb: string }> = {
  heiress: { label: 'An heiress', blurb: 'Her father settles $300,000 on the marriage.' },
  banker: { label: "A banker's daughter", blurb: 'Her family\'s bank sells your roads\' bonds a quarter-point cheaper.' },
  political: { label: "A senator's daughter", blurb: 'Her father\'s friends in the legislatures look kindly on your charters.' },
  love: { label: 'A love match', blurb: 'No money and no connections, but a happy home, a steadier name, and notoriety fades faster.' },
};

export const DOWRY = 300_000;
const BRITISH_MATCHES: typeof MATCHES = {
  heiress: { label: 'An heiress', blurb: 'Her father, a Manchester cottonspinner, settles a fortune on the marriage.' },
  banker: { label: "A banker's daughter", blurb: 'Her family\'s bank places your lines\' debentures a quarter-point cheaper.' },
  political: { label: "A peer's daughter", blurb: 'Her father\'s friends in both Houses look kindly on your bills.' },
  love: { label: 'A love match', blurb: 'No money and no connections, but a happy home, a steadier name, and notoriety fades faster.' },
};
const AMERICAN_MATCHES = { ...MATCHES };

const BRIDES = ['Margaret Livingston', 'Caroline Schermerhorn', 'Louisa Biddle', 'Eleanor Carroll', 'Harriet Lenox', 'Julia Rhinelander', 'Augusta Stuyvesant', 'Clara Jerome'];
export const SONS = ['Cornelius', 'William', 'George', 'Frederick', 'Edward', 'Henry', 'Charles', 'Robert'];
export const DAUGHTERS = ['Florence', 'Emily', 'Margaret', 'Eliza', 'Louisa', 'Alice', 'Helen', 'Anna'];
const AMERICAN_NAMES = { brides: [...BRIDES], sons: [...SONS], daughters: [...DAUGHTERS] };
const BRITISH_NAMES = {
  brides: ['Arabella Fanshawe', 'Lady Caroline Ashcombe', 'Georgiana Pelham-Ross', 'Emily Thornleigh', 'Harriet Clavering', 'Lady Augusta Merrion', 'Louisa Wentworth-Hale', 'Charlotte Brabazon'],
  sons: ['George', 'William', 'Henry', 'Edward', 'Frederick', 'Charles', 'Albert', 'John'],
  daughters: ['Victoria', 'Charlotte', 'Emily', 'Mary', 'Louisa', 'Adelaide', 'Harriet', 'Anne'],
};

onEra((id) => {
  refill(ITEMS, inNation(id, AMERICAN_ITEMS, BRITISH_ITEMS, GERMAN_ITEMS, JAPANESE_ITEMS));
  refill(MATCHES, inNation(id, AMERICAN_MATCHES, BRITISH_MATCHES, GERMAN_MATCHES, JAPANESE_MATCHES));
  const names = inNation(id, AMERICAN_NAMES, BRITISH_NAMES, GERMAN_NAMES, JAPANESE_NAMES);
  refill(BRIDES, names.brides);
  refill(SONS, names.sons);
  refill(DAUGHTERS, names.daughters);
});

export interface Personal {
  /** City you live in. */
  home: string;
  /** Standing in society, 0 to 100. */
  standing: number;
  owned: Partial<Record<ItemId, true>>;
  /** Which choice of each possession you own, where it comes in several. A game from before choices were kept has the old one. */
  variant?: Partial<Record<VariantKind, string>>;
  /** Churches and colleges given, as 'church:cathedral'. */
  gifts?: string[];
  /** Old Masters in your gallery, by painting. */
  paintings?: string[];
  spouse?: { name: string; match: Match };
  children: { name: string; born: number; daughter?: true; adopted?: true }[];
  /** The child you named to inherit, by name and year born. */
  heir?: string;
  /** Standing that comes with an old name, whatever you own. */
  base?: number;
  /** When a family last refused your suit. */
  refused?: { year: number; month: number };
  /** Year of your last gift to charity. */
  charityYear?: number;
  /** Year of your last season away. */
  tripYear?: number;
  /** Month (year * 12 + month) until which the dealers give you a price, and how much off. */
  dealers?: { until: number; off: number };
}

/** Kinds that are given away rather than owned: each choice once, and they count for ever. */
export const GIFTS: ItemId[] = ['church', 'university'];
export const isGift = (id: ItemId) => GIFTS.includes(id);
/** Whether a kind comes in several choices. */
export const hasVariants = (id: ItemId): id is VariantKind => id in VARIANTS;
/** Kinds you own one of at a time, not homes, gifts or the gallery. */
const isPossession = (id: ItemId) => !isHome(id) && !isGift(id) && id !== 'art';

/** The choices of a kind, those to be had this year first. */
export function variantsOf(id: VariantKind, year?: number): Variant[] {
  const all = VARIANTS[id] ?? [];
  return year === undefined ? all : all.filter((v) => inYear(v, year));
}

/** What a choice is called in a sentence: "A Summer Cottage at Newport". */
export function variantLabel(id: VariantKind, v: Variant): string {
  if (id === 'newport') return /^(A|An) /.test(v.name) ? v.name : `A Summer Cottage at ${v.name}`;
  if (id === 'opera') return `A Box at ${v.name.replace(/^The /, 'the ')}`;
  return v.name;
}

/** The choice you own of a kind, the old one for a game from before choices were kept. */
export function ownedVariant(p: Pick<Personal, 'variant'>, id: VariantKind): Variant | undefined {
  const all = VARIANTS[id] ?? [];
  return all.find((v) => v.id === (p.variant?.[id] ?? LEGACY_VARIANT[id])) ?? all.find((v) => v.id === LEGACY_VARIANT[id]);
}

/** What you own of a kind, priced and named as the choice you made. */
export function ownedItem(p: Pick<Personal, 'variant'>, id: ItemId): Item {
  const base = ITEMS[id];
  if (!hasVariants(id) || isGift(id)) return base;
  const v = ownedVariant(p, id);
  return v ? { label: variantLabel(id, v), blurb: v.blurb, cost: v.cost, upkeep: v.upkeep, standing: v.standing, resale: v.resale } : base;
}

/** Churches and colleges given, with those of a game from before choices were kept. */
export function giftsOf(p: Pick<Personal, 'owned' | 'gifts'>): string[] {
  const out = [...(p.gifts ?? [])];
  for (const id of GIFTS) if (p.owned[id] && !out.some((g) => g.startsWith(`${id}:`))) out.push(`${id}:${LEGACY_VARIANT[id as VariantKind]}`);
  return out;
}

/** A gift by its key, 'church:cathedral'. */
export function giftOf(key: string): { kind: VariantKind; v: Variant } | undefined {
  const [kind, id] = key.split(':') as [VariantKind, string];
  const v = VARIANTS[kind]?.find((x) => x.id === id);
  return v ? { kind, v } : undefined;
}

/** The paintings in your gallery, with the old "Old Masters" of a game from before the gallery was kept. */
export function paintingsOf(p: Pick<Personal, 'owned' | 'paintings'>): Painting[] {
  const ids = [...(p.paintings ?? [])];
  if (p.owned.art && !ids.includes('europa')) ids.push('europa');
  return ids.map((id) => PAINTINGS.find((x) => x.id === id)).filter((x): x is Painting => !!x);
}

/** Bring a game from before choices were kept up to date. Mutates the personal record. */
export function tidyPersonal(p: Personal): void {
  if (p.owned.church || p.owned.university) {
    p.gifts = giftsOf(p);
    delete p.owned.church;
    delete p.owned.university;
  }
  if (p.owned.art) {
    p.paintings = paintingsOf(p).map((x) => x.id);
    delete p.owned.art;
  }
}

/** The possessions you own one of at a time (not homes, gifts or paintings). */
export function possessionsOf(p: Pick<Personal, 'owned'>): ItemId[] {
  return (Object.keys(p.owned) as ItemId[]).filter(isPossession);
}

/** What changing one possession for another choice costs: its price, less what the old one fetches. */
export function swapCost(state: RailGameState, id: VariantKind, v: Variant): number {
  const p = state.personal;
  if (!p?.owned[id]) return priced(state, v.cost);
  const old = ownedItem(p, id);
  return priced(state, v.cost) - priced(state, old.cost) * old.resale;
}

export function itemProblem(state: RailGameState, id: ItemId, variant?: string): string | null {
  const p = state.personal;
  if (!p) return 'Not in this game.';
  if (isHome(id)) {
    if (homeOf(p) === id) return 'You live there now.';
    return state.cash < homeCost(state, id) ? 'You do not have the cash.' : null;
  }
  if (id === 'art') return 'Choose a painting.';
  if (hasVariants(id)) {
    const v = VARIANTS[id].find((x) => x.id === (variant ?? LEGACY_VARIANT[id]));
    if (!v) return 'Not to be had.';
    if (!inYear(v, state.year)) return v.from && state.year < v.from ? `Not until ${v.from}.` : 'No longer to be had.';
    if (isGift(id)) {
      if (giftsOf(p).includes(`${id}:${v.id}`)) return 'Already given.';
      return state.cash < priced(state, v.cost) ? 'You do not have the cash.' : null;
    }
    if (p.owned[id] && ownedVariant(p, id)?.id === v.id) return 'You own this one.';
    return state.cash < swapCost(state, id, v) ? 'You do not have the cash.' : null;
  }
  if (p.owned[id]) return 'You already own one.';
  if (state.cash < priced(state, ITEMS[id].cost)) return 'You do not have the cash.';
  return null;
}


/** Buy or give. Mutates the state; the caller checks itemProblem first. */
export function buyItem(state: RailGameState, id: ItemId, cityName: string, variant?: string): void {
  const p = state.personal!;
  tidyPersonal(p);
  if (hasVariants(id)) {
    const v = VARIANTS[id].find((x) => x.id === (variant ?? LEGACY_VARIANT[id]))!;
    if (isGift(id)) {
      state.cash -= priced(state, v.cost);
      (p.gifts ??= []).push(`${id}:${v.id}`);
      p.standing = Math.min(100, p.standing + v.standing / 2);
      if (v.absolves) state.notoriety = Math.max(0, state.notoriety - v.absolves);
      const label = v.name.replace(/^(A|An) /, (a) => a.toLowerCase());
      state.news.push({ kind: 'personal', text: id === 'church'
        ? `You give ${label}. ${v.id === 'cathedral' ? 'The bishop lays the cornerstone and calls you a pillar of the faith.' : 'The preacher calls you a Christian gentleman.'}`
        : `You give ${label}. The papers that called you a robber now call you a benefactor.` });
      return;
    }
    const had = p.owned[id] ? ownedItem(p, id) : undefined;
    state.cash -= swapCost(state, id, v);
    if (had) p.standing = Math.max(0, p.standing - had.standing / 2);
    p.owned[id] = true;
    (p.variant ??= {})[id] = v.id;
    p.standing = Math.min(100, p.standing + v.standing / 2);
    const name = variantLabel(id, v).replace(/^(A|An) /, (a) => a.toLowerCase());
    const text: Record<VariantKind, string> = {
      newport: `You buy ${name}. The old families leave their cards.`,
      yacht: `Your new yacht, ${name}, is launched to a salute of guns.`,
      railcar: `The car builders deliver your private car, ${name}.`,
      opera: `You take ${name}.`,
      trotters: `You buy ${name}.`,
      church: '', university: '',
    };
    state.news.push({ kind: 'personal', text: `${text[id]}${had ? ` The old one fetches ${coin(priced(state, had.cost) * had.resale)}.` : ''}`, ...(id === 'newport' ? { pop: 'mansion' as const } : {}) });
    return;
  }
  const item = ITEMS[id];
  if (isHome(id)) {
    // Moving house: the old home is sold, or the hotel given notice.
    const old = homeOf(p);
    state.cash -= homeCost(state, id);
    delete p.owned[old];
    p.standing = Math.max(0, p.standing - ITEMS[old].standing / 2);
  } else state.cash -= priced(state, item.cost);
  p.owned[id] = true;
  p.standing = Math.min(100, p.standing + item.standing / 2);
  if (item.absolves) state.notoriety = Math.max(0, state.notoriety - item.absolves);
  const text: Partial<Record<ItemId, string>> = {
    rooms: `You give up your house and take rooms at the best hotel in ${cityName}.`,
    townhouse: `You take a brownstone house in ${cityName}, with a cook, a maid and a coachman.`,
    mansion: `You build a mansion in ${cityName}. The housewarming ball is the talk of the season.`,
  };
  state.news.push({ kind: 'personal', text: text[id] ?? `You buy ${item.label.toLowerCase()}.`, ...(id === 'mansion' ? { pop: 'mansion' as const } : {}) });
}

/** Sell something you own. Mutates the state. */
export function sellItem(state: RailGameState, id: ItemId): void {
  const p = state.personal;
  if (!p?.owned[id]) return;
  const it = ownedItem(p, id);
  if (it.resale <= 0) return;
  delete p.owned[id];
  if (hasVariants(id)) delete p.variant?.[id];
  // A house sold leaves you in rooms at the hotel.
  ensureHome(p);
  state.cash += priced(state, it.cost) * it.resale;
  p.standing = Math.max(0, p.standing - it.standing / 2);
}

// The gallery. The dealers bring a few pictures each season; buy as many as
// you like, and each adds its own standing.

/** What a painting fetches, and what it costs before any dealer's price, at this year's prices. */
export function paintingValue(state: Pick<RailGameState, 'priceDrift'>, pt: Painting): number {
  return priced(state, Math.round(pt.cost * PRICE_SCALE));
}

/** What the dealers ask of you for a painting just now. */
export function paintingPrice(state: RailGameState, pt: Painting): number {
  const d = state.personal?.dealers;
  const off = d && d.until >= state.year * 12 + state.month ? d.off : 0;
  return Math.round(paintingValue(state, pt) * (1 - off));
}

/** How many pictures the dealers show at once. */
export const ON_MARKET = 4;

/** The pictures on the market this season: a few you do not own, changing each quarter. */
export function artMarket(state: RailGameState): Painting[] {
  const owned = new Set(state.personal ? paintingsOf(state.personal).map((x) => x.id) : []);
  const season = state.year * 4 + Math.floor((state.month - 1) / 3);
  const free = PAINTINGS.filter((x) => !owned.has(x.id));
  // A fixed shuffle for the season, so the list holds still between visits.
  const keyed = free.map((x, i) => ({ x, k: Math.sin((season + 1) * 12.9898 + (i + 1) * 78.233 + x.cost / 1000) * 43758.5453 }));
  return keyed.map(({ x, k }) => ({ x, k: k - Math.floor(k) })).sort((a, b) => a.k - b.k).slice(0, ON_MARKET).map(({ x }) => x).sort((a, b) => a.cost - b.cost);
}

export function paintingProblem(state: RailGameState, id: string): string | null {
  const p = state.personal;
  if (!p) return 'Not in this game.';
  const pt = artMarket(state).find((x) => x.id === id);
  if (!pt) return paintingsOf(p).some((x) => x.id === id) ? 'It hangs in your gallery.' : 'Not on the market this season.';
  return state.cash < paintingPrice(state, pt) ? 'You do not have the cash.' : null;
}

/** Buy a painting for the gallery. Mutates the state; the caller checks paintingProblem first. */
export function buyPainting(state: RailGameState, id: string): void {
  const p = state.personal!;
  tidyPersonal(p);
  const pt = PAINTINGS.find((x) => x.id === id)!;
  state.cash -= paintingPrice(state, pt);
  (p.paintings ??= []).push(id);
  p.standing = Math.min(100, p.standing + pt.standing / 2);
  state.news.push({ kind: 'personal', text: `Your agents bring home ${pt.artist}'s ${pt.title}. The papers print the price.` });
}

/** Sell a painting from the gallery. Mutates the state. */
export function sellPainting(state: RailGameState, id: string): void {
  const p = state.personal;
  if (!p) return;
  tidyPersonal(p);
  const pt = PAINTINGS.find((x) => x.id === id);
  if (!pt || !p.paintings?.includes(id)) return;
  p.paintings = p.paintings.filter((x) => x !== id);
  state.cash += paintingValue(state, pt);
  p.standing = Math.max(0, p.standing - pt.standing / 2);
}

/** Something that could be sold: a possession, by its kind, or a painting, as 'art:mill'. */
export interface Lot { key: string; label: string; value: number; upkeep: number; standing: number }

/** Everything you own that would fetch money, most valuable first. */
export function saleLots(state: RailGameState): Lot[] {
  const p = state.personal;
  if (!p) return [];
  const goods = (Object.keys(p.owned) as ItemId[]).filter((id) => id !== 'art' && !isGift(id)).map((id) => ({ id, it: ownedItem(p, id) }))
    .filter(({ it }) => it.resale > 0)
    .map(({ id, it }) => ({ key: id as string, label: it.label, value: priced(state, it.cost) * it.resale, upkeep: priced(state, it.upkeep), standing: it.standing }));
  const art = paintingsOf(p).map((pt) => ({ key: `art:${pt.id}`, label: `${pt.artist}'s ${pt.title}`, value: paintingValue(state, pt), upkeep: 0, standing: pt.standing }));
  return [...goods, ...art].sort((a, b) => b.value - a.value);
}

/** Sell a lot by its key. Mutates the state. */
export function sellLot(state: RailGameState, key: string): void {
  if (key.startsWith('art:')) sellPainting(state, key.slice(4));
  else sellItem(state, key as ItemId);
}

// Charity and seasons away: once a year each.

export function charityProblem(state: RailGameState, id = 'hospital'): string | null {
  if (!state.personal) return 'Not in this game.';
  if (state.personal.charityYear === state.year) return 'You have given this year.';
  const c = CHARITIES.find((x) => x.id === id);
  if (!c) return 'Not to be had.';
  if (state.cash < priced(state, c.cost)) return 'You do not have the cash.';
  return null;
}

export function giveCharity(state: RailGameState, id = 'hospital'): void {
  const p = state.personal!;
  const c = CHARITIES.find((x) => x.id === id)!;
  state.cash -= priced(state, c.cost);
  p.charityYear = state.year;
  p.standing = Math.min(100, p.standing + c.standing);
  state.notoriety = Math.max(0, state.notoriety - c.absolves);
  coolAll(state, c.absolves / 200);
  state.news.push({ kind: 'personal', text: `You give ${c.name.replace(/^(A|An) /, (a) => a.toLowerCase())}. ${c.absolves >= 10 ? 'The papers that called you a robber print your portrait.' : 'The clergy speak well of you.'}` });
}

export function tripProblem(state: RailGameState, id: string): string | null {
  if (!state.personal) return 'Not in this game.';
  if (state.personal.tripYear === state.year) return 'You have been away this year.';
  const t = TRIPS.find((x) => x.id === id);
  if (!t) return 'Not to be had.';
  if (!inYear(t, state.year)) return `Not until ${t.from}.`;
  if (state.cash < priced(state, t.cost)) return 'You do not have the cash.';
  return null;
}

/** Go away for the season. Mutates the state; the caller checks tripProblem first. */
export function takeTrip(state: RailGameState, id: string): void {
  const p = state.personal!;
  const t = TRIPS.find((x) => x.id === id)!;
  state.cash -= priced(state, t.cost);
  p.tripYear = state.year;
  p.standing = Math.min(100, p.standing + t.standing);
  if (t.absolves) state.notoriety = Math.max(0, state.notoriety - t.absolves);
  if (t.artDiscount) p.dealers = { until: state.year * 12 + state.month + 12, off: t.artDiscount };
  state.news.push({ kind: 'personal', text: `You set out on ${t.name.replace(/^(A|An) /, (a) => a.toLowerCase())}.${t.artDiscount ? ` The dealers will give you their best prices for a year.` : ''}` });
}

/** Months a refused suitor must wait before any good family will hear him again. */
export const REFUSAL_MONTHS = 6;

/** What a family looks for in a son-in-law, beyond the usual. */
const FASTIDIOUS: Record<Match, number> = { heiress: 0.1, political: 0.05, banker: 0, love: 0 };

/** How likely her family is to accept you: your standing in society, your fortune, and your name. */
export function suitChance(state: RailGameState, match: Match, worth: number): number {
  if (match === 'love') return 1;
  const standing = (state.personal?.standing ?? 0) / 100;
  const wealth = Math.min(1, Math.max(0, worth) / 2_000_000);
  return Math.min(0.95, Math.max(0.02, -0.15 + 0.9 * standing + 0.5 * wealth - state.notoriety / 150 - FASTIDIOUS[match]));
}

function monthsSince(state: RailGameState, at: { year: number; month: number }): number {
  return (state.year - at.year) * 12 + state.month - at.month;
}

export function marryProblem(state: RailGameState, match?: Match): string | null {
  const p = state.personal;
  if (!p) return 'Not in this game.';
  if (p.spouse) return 'You are already married.';
  if (match && match !== 'love' && p.refused && monthsSince(state, p.refused) < REFUSAL_MONTHS) {
    const wait = REFUSAL_MONTHS - monthsSince(state, p.refused);
    return `You were refused, and it is talked of. No good family will hear you for ${wait} more month${wait === 1 ? '' : 's'}.`;
  }
  return null;
}

/** What a prospective father-in-law can see of your fortune. */
export function suitWorth(state: RailGameState): number {
  return state.cash + possessionsValue(state) + Object.entries(state.holdings).reduce((s, [id, n]) => s + n * (state.companies[id]?.price ?? 0), 0) - (state.marginLoan ?? 0) - (state.personalLoan ?? 0) - (state.backers?.capital ?? 0);
}

/** Ask for her hand. Her family may say no. Mutates the state. */
export function propose(state: RailGameState, match: Match, rng: Rng): void {
  const p = state.personal!;
  if (rng.next() < suitChance(state, match, suitWorth(state))) {
    marry(state, match, rng);
    return;
  }
  p.refused = { year: state.year, month: state.month };
  p.standing = Math.max(0, p.standing - 2);
  const who = match === 'heiress' ? 'The heiress\'s father' : match === 'banker' ? 'The banker' : 'The senator';
  state.news.push({ kind: 'personal', text: `${who} hears your suit and declines it. ${p.standing < 25 ? 'His daughter does not marry into a family nobody has met.' : state.notoriety >= 30 ? 'He reads the papers.' : 'He had hoped for a larger fortune.'} The story is all over the clubs by Friday.` });
}

export function marry(state: RailGameState, match: Match, rng: Rng): void {
  const p = state.personal!;
  const name = BRIDES[Math.floor(rng.next() * BRIDES.length)]!;
  p.spouse = { name, match };
  if (match === 'heiress') state.cash += priced(state, DOWRY);
  p.standing = Math.min(100, p.standing + 5);
  state.news.push({ pop: 'wedding', kind: 'personal', text: `You marry ${name} at Grace Church. ${MATCHES[match].blurb}` });
}

/** Where your standing settles: what you own, your family, less your bad name. */
export function standingTarget(state: RailGameState): number {
  const p = state.personal;
  if (!p) return 0;
  const owned = (Object.keys(p.owned) as ItemId[]).filter((id) => id !== 'art' && !isGift(id)).reduce((s, id) => s + ownedItem(p, id).standing, 0)
    + giftsOf(p).reduce((s, g) => s + (giftOf(g)?.v.standing ?? 0), 0)
    + paintingsOf(p).reduce((s, pt) => s + pt.standing, 0);
  return Math.max(0, Math.min(100, (p.base ?? 0) + owned + (p.spouse ? 5 : 0) + Math.min(10, p.children.length * 2) - state.notoriety / 2));
}

export function upkeep(state: RailGameState): number {
  const p = state.personal;
  if (!p) return 0;
  return (livingIn(p).reduce((s, id) => s + priced(state, ownedItem(p, id).upkeep), 0) + priced(state, showmanCost(state) + retainerCost(state))) * householdBackground(state);
}

/** The household's month, line by line: the upkeep of each thing you own, and a showman's evenings out. */
export function householdLines(state: RailGameState): { label: string; monthly: number }[] {
  const p = state.personal;
  if (!p) return [];
  const k = householdBackground(state);
  const lines = livingIn(p).map((id) => ownedItem(p, id)).filter((it) => it.upkeep > 0).map((it) => ({ label: it.label, monthly: priced(state, it.upkeep) * k }));
  if (showmanCost(state) > 0) lines.push({ label: isBritain(state.scenarioId) ? 'Champagne, the opera and the theater' : 'Champagne, the opera and the theater', monthly: priced(state, showmanCost(state)) * k });
  if (retainerCost(state) > 0) lines.push({ label: 'Your lawyers\' retainer', monthly: priced(state, retainerCost(state)) * k });
  return lines;
}

/** What your houses, yacht and pictures would fetch. */
export function possessionsValue(state: RailGameState): number {
  const p = state.personal;
  if (!p) return 0;
  return saleLots(state).reduce((s, l) => s + l.value, 0);
}

/** Upkeep is paid, standing drifts, and children are born. Mutates the state. */
export function personalMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const p = state.personal;
  if (!p) return;
  ensureHome(p);
  tidyPersonal(p);
  const bill = upkeep(state);
  // Bills you have not the cash for wait on your choice of what to sell.
  if (!state.shortfall) {
    state.cash -= bill;
    for (const l of householdLines(state)) noteIncome(state, `home:${l.label}`, -l.monthly);
  }
  p.standing += (standingTarget(state) - p.standing) * 0.08;
  if (p.spouse && p.children.length < 8 && rng.chance(0.025)) {
    const son = rng.chance(0.5);
    const list = son ? SONS : DAUGHTERS;
    const name = list[Math.floor(rng.next() * list.length)]!;
    p.children.push({ name, born: state.year, ...(son ? {} : { daughter: true as const }) });
    news.push({ pop: 'birth', kind: 'personal', text: `${p.spouse.name} gives birth to a ${son ? 'son' : 'daughter'}, ${name}.` });
  }
}

// What society does for a man it receives. Each pull grows with standing, from
// nothing for a man nobody knows to the most at 100.
const soc = (state: RailGameState) => Math.max(0, Math.min(100, state.personal?.standing ?? 0)) / 100;

/** At full standing, points off your roads' bond rate. */
export const STANDING_BOND = 0.015;
/** At full standing, points off your banker's rate on your own note. */
export const STANDING_LOAN_RATE = 0.03;
/** At full standing, how much more your banker lends on the same security. */
export const STANDING_LOAN_LIMIT = 0.5;
/** At full standing, support your charters start with. */
export const STANDING_CHARTER = 0.2;
/** At full standing, the share of the public voting with you at meetings. */
export const STANDING_LOYALTY = 0.08;
/** At full standing, how much further each lobbying dollar goes. */
export const STANDING_LOBBY = 0.5;
/** At full standing, how much faster a bad name fades. */
export const STANDING_FADE = 1;

/** Standing's pull with bankers: added to your roads' bond rate. */
export function standingBond(state: RailGameState): number {
  return -soc(state) * STANDING_BOND - (state.personal?.spouse?.match === 'banker' ? 0.0025 : 0);
}

/** Standing's pull with your own banker: added to his rate on your note. */
export function standingLoanRate(state: RailGameState): number {
  return -soc(state) * STANDING_LOAN_RATE;
}

/** Standing's pull with your own banker: a multiplier on what he will lend. */
export function standingLoanLimit(state: RailGameState): number {
  return 1 + soc(state) * STANDING_LOAN_LIMIT;
}

/** Standing's pull in the legislatures: added to your charters' support. */
export function standingCharter(state: RailGameState): number {
  return soc(state) * STANDING_CHARTER + (state.personal?.spouse?.match === 'political' ? 0.1 : 0);
}

/** Standing's pull with shareholders at meetings. */
export function standingLoyalty(state: RailGameState): number {
  return soc(state) * STANDING_LOYALTY;
}

/** Standing's pull in the lobbies: a multiplier on what your lobbyists buy. */
export function standingLobby(state: RailGameState): number {
  return 1 + soc(state) * STANDING_LOBBY;
}

/** Society forgives its own sooner, and a love match steadies your name. */
export function standingFade(state: RailGameState): number {
  return (1 + soc(state) * STANDING_FADE) * (state.personal?.spouse?.match === 'love' ? 1.25 : 1);
}

/** What your standing is worth to you just now, a line for each thing society does for you. */
export function standingBenefits(state: RailGameState): { label: string; now: string; most: string }[] {
  const s = soc(state);
  const pts = (x: number) => `${+(x * 100).toFixed(2)} ${x === 0.01 ? 'point' : 'points'}`;
  const pc = (x: number) => `${Math.round(x * 100)}%`;
  return [
    { label: 'Bonds of your roads', now: `${pts(s * STANDING_BOND)} cheaper`, most: pts(STANDING_BOND) },
    { label: 'Your banker\'s rate', now: `${pts(s * STANDING_LOAN_RATE)} cheaper`, most: pts(STANDING_LOAN_RATE) },
    { label: 'Your banker lends', now: `${pc(s * STANDING_LOAN_LIMIT)} more`, most: pc(STANDING_LOAN_LIMIT) },
    { label: 'Your charters start with', now: `${pc(s * STANDING_CHARTER)} more support`, most: pc(STANDING_CHARTER) },
    { label: 'Shareholders at meetings', now: `${pc(s * STANDING_LOYALTY)} more vote with you`, most: pc(STANDING_LOYALTY) },
    { label: 'Your lobbyists', now: `${pc(s * STANDING_LOBBY)} more influence`, most: pc(STANDING_LOBBY) },
    { label: 'A bad name', now: `fades ${pc(s * STANDING_FADE)} faster`, most: pc(STANDING_FADE) },
  ];
}

/** What a hurried flight abroad costs of the cash you carry: passage, bribes and a forced sale. */
export const FLIGHT_COST = 0.1;

/** What you would leave behind and pay to get away. */
export function flightTerms(state: RailGameState): { left: number; cost: number } {
  return { left: possessionsValue(state), cost: Math.round(Math.max(0, state.cash) * FLIGHT_COST) };
}

export function fleeProblem(state: RailGameState): string | null {
  if (state.finished) return 'The game is over.';
  return null;
}

/** Take ship abroad, out of reach of the courts: the game ends and your fortune is reckoned without what you leave behind. Mutates the state. */
export function flee(state: RailGameState, news: RailNews[]): void {
  const { left, cost } = flightTerms(state);
  state.cash -= cost;
  if (state.personal) {
    state.personal.owned = {};
    delete state.personal.variant;
    delete state.personal.paintings;
  }
  state.fled = true;
  state.finished = true;
  const law = state.legal;
  const why = law?.warrants.length ? 'with the sheriff at your door' : law?.judgments?.length ? 'with the judgments unpaid' : 'before the law can catch up with you';
  news.push({ kind: 'personal', text: `You take the night steamer for Havana, and from there a ship for Spain, ${why}. ${left > 0 ? `Your houses and possessions, worth about ${coin(left)}, are left to your creditors. ` : ''}Passage and a hurried sale cost you ${coin(cost)}. Your shares go with you, in a banker's strongbox. The papers call it a flight, and the courts can reach you no more.` });
}
