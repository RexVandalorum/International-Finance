import type { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';
import { showmanCost } from './traits';
import { householdBackground } from './backgrounds';
import { cur } from './money';
import { isMania, onEra, refill } from './era';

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
  rooms: { label: 'Rooms at the Fifth Avenue Hotel', blurb: 'A suite with a parlour, the hotel\'s table and its servants. Respectable, and nobody calls on you there.', cost: 0, upkeep: 300, standing: 0, resale: 0 },
  townhouse: { label: 'A brownstone house', blurb: 'Four storeys on a good side street, a cook, a maid and a coachman. A man of business lives so.', cost: 60_000, upkeep: 800, standing: 8, resale: 0.7 },
  mansion: { label: 'A mansion', blurb: 'Brownstone and marble on the best street in town, with a ballroom for two hundred.', cost: 400_000, upkeep: 3_000, standing: 20, resale: 0.6 },
  newport: { label: 'A summer cottage at Newport', blurb: 'Forty rooms on the cliffs. Society spends July and August there, and so must you.', cost: 250_000, upkeep: 2_000, standing: 15, resale: 0.6 },
  yacht: { label: 'A steam yacht', blurb: 'Teak decks and a crew of twenty, for the races and for entertaining senators.', cost: 150_000, upkeep: 1_500, standing: 10, resale: 0.5 },
  railcar: { label: 'A private railroad car', blurb: 'Walnut panelling, a parlour and a cook. You arrive everywhere rested.', cost: 30_000, upkeep: 300, standing: 5, resale: 0.5 },
  art: { label: 'Old Masters for the gallery', blurb: 'Paintings bought in Paris and London. They hold their value.', cost: 100_000, upkeep: 0, standing: 8, resale: 1 },
  opera: { label: 'A box at the Academy of Music', blurb: 'Where the old families can see you, and you them.', cost: 20_000, upkeep: 500, standing: 6, resale: 0 },
  trotters: { label: 'A stable of trotting horses', blurb: 'The Commodore races his trotters up Harlem Lane. So can you.', cost: 60_000, upkeep: 800, standing: 7, resale: 0.5 },
  church: { label: 'Build a church', blurb: 'A brownstone church with your name on the cornerstone. The pious forgive a great deal.', cost: 100_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
  university: { label: 'Endow a university', blurb: 'A university that bears your name for ever, as Vanderbilt, Cornell and Drew did.', cost: 1_000_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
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
  return ITEMS[id].cost - ITEMS[now].cost * ITEMS[now].resale;
}

/** What a man of means bought in the London of the forties. The same nine things, as an Englishman had them. */
const BRITISH_ITEMS: Record<ItemId, Item> = {
  rooms: { label: 'Chambers in the Albany', blurb: 'A set of rooms off Piccadilly, with a man to look after you. Respectable, and nobody calls on you there.', cost: 0, upkeep: 75, standing: 0, resale: 0 },
  townhouse: { label: 'A house in Bloomsbury', blurb: 'A tall house on a good square, a cook, a maid and a man. A man of business lives so.', cost: 15_000, upkeep: 200, standing: 8, resale: 0.7 },
  mansion: { label: 'A house in Belgravia', blurb: 'Stucco and marble, with a ballroom for two hundred, where the Season can see you.', cost: 100_000, upkeep: 750, standing: 20, resale: 0.6 },
  newport: { label: 'A country estate', blurb: 'A great house and five thousand acres. Society goes to the country in August, and a gentleman has land.', cost: 120_000, upkeep: 600, standing: 18, resale: 0.7 },
  yacht: { label: 'A yacht at Cowes', blurb: 'A schooner of two hundred tons, and the Royal Yacht Squadron to sail her with, if they will have you.', cost: 30_000, upkeep: 400, standing: 10, resale: 0.5 },
  railcar: { label: 'A private saloon carriage', blurb: 'Your own carriage, coupled to any express. You arrive everywhere rested.', cost: 5_000, upkeep: 75, standing: 5, resale: 0.5 },
  art: { label: 'Old Masters for the gallery', blurb: 'Paintings bought from impoverished Italian princes. They hold their value.', cost: 25_000, upkeep: 0, standing: 8, resale: 1 },
  opera: { label: 'A box at Her Majesty\'s Theatre', blurb: 'In the Haymarket, where the old families can see you, and you them.', cost: 5_000, upkeep: 125, standing: 6, resale: 0 },
  trotters: { label: 'A stud of hunters and racehorses', blurb: 'A string at Newmarket and hunters at Melton Mowbray. Lords will talk to a man about horses who will talk to him of nothing else.', cost: 15_000, upkeep: 200, standing: 7, resale: 0.5 },
  church: { label: 'Build a church', blurb: 'A Gothic church for a new railway town, with your name on the foundation stone. The pious forgive a great deal.', cost: 25_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
  university: { label: 'Endow a college', blurb: 'A college at Oxford or Cambridge, or a Mechanics\' Institute in every town on your line, that bears your name for ever.', cost: 250_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
};
const AMERICAN_ITEMS = { ...ITEMS };

/** A gift to charity, at most once a year. */
export const CHARITY = { cost: 50_000, absolves: 4, standing: 3 };
/** What it costs to move house to another city. */
export const MOVE_COST = 25_000;

export type Match = 'heiress' | 'banker' | 'political' | 'love';

export const MATCHES: Record<Match, { label: string; blurb: string }> = {
  heiress: { label: 'An heiress', blurb: 'Her father settles $300,000 on the marriage.' },
  banker: { label: "A banker's daughter", blurb: 'Her family\'s bank sells your roads\' bonds a quarter-point cheaper.' },
  political: { label: "A senator's daughter", blurb: 'Her father\'s friends in the legislatures look kindly on your charters.' },
  love: { label: 'A love match', blurb: 'No money and no connections, but a happy home: a steadier name, and notoriety fades faster.' },
};

export const DOWRY = 300_000;
const BRITISH_MATCHES: typeof MATCHES = {
  heiress: { label: 'An heiress', blurb: 'Her father, a Manchester cottonspinner, settles a fortune on the marriage.' },
  banker: { label: "A banker's daughter", blurb: 'Her family\'s bank places your lines\' debentures a quarter-point cheaper.' },
  political: { label: "A peer's daughter", blurb: 'Her father\'s friends in both Houses look kindly on your bills.' },
  love: { label: 'A love match', blurb: 'No money and no connections, but a happy home: a steadier name, and notoriety fades faster.' },
};
const AMERICAN_MATCHES = { ...MATCHES };

const BRIDES = ['Margaret Livingston', 'Caroline Schermerhorn', 'Louisa Biddle', 'Eleanor Carroll', 'Harriet Lenox', 'Julia Rhinelander', 'Augusta Stuyvesant', 'Clara Jerome'];
const SONS = ['Cornelius', 'William', 'George', 'Frederick', 'Edward', 'Henry', 'Charles', 'Robert'];
const DAUGHTERS = ['Florence', 'Emily', 'Margaret', 'Eliza', 'Louisa', 'Alice', 'Helen', 'Anna'];
const AMERICAN_NAMES = { brides: [...BRIDES], sons: [...SONS], daughters: [...DAUGHTERS] };
const BRITISH_NAMES = {
  brides: ['Arabella Fanshawe', 'Lady Caroline Ashcombe', 'Georgiana Pelham-Ross', 'Emily Thornleigh', 'Harriet Clavering', 'Lady Augusta Merrion', 'Louisa Wentworth-Hale', 'Charlotte Brabazon'],
  sons: ['George', 'William', 'Henry', 'Edward', 'Frederick', 'Charles', 'Albert', 'John'],
  daughters: ['Victoria', 'Charlotte', 'Emily', 'Mary', 'Louisa', 'Adelaide', 'Harriet', 'Anne'],
};

onEra((id) => {
  const uk = isMania(id);
  refill(ITEMS, uk ? BRITISH_ITEMS : AMERICAN_ITEMS);
  refill(MATCHES, uk ? BRITISH_MATCHES : AMERICAN_MATCHES);
  const names = uk ? BRITISH_NAMES : AMERICAN_NAMES;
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
  spouse?: { name: string; match: Match };
  children: { name: string; born: number }[];
  /** Standing that comes with an old name, whatever you own. */
  base?: number;
  /** When a family last refused your suit. */
  refused?: { year: number; month: number };
  /** Year of your last gift to charity. */
  charityYear?: number;
}

export function itemProblem(state: RailGameState, id: ItemId): string | null {
  const p = state.personal;
  if (!p) return 'Not in this game.';
  if (isHome(id)) {
    if (homeOf(p) === id) return 'You live there now.';
    return state.cash < homeCost(state, id) ? 'You do not have the cash.' : null;
  }
  if (p.owned[id]) return id === 'church' || id === 'university' ? 'Already given.' : 'You already own one.';
  if (state.cash < ITEMS[id].cost) return 'You do not have the cash.';
  return null;
}

/** Buy or give. Mutates the state; the caller checks itemProblem first. */
export function buyItem(state: RailGameState, id: ItemId, cityName: string): void {
  const item = ITEMS[id];
  const p = state.personal!;
  if (isHome(id)) {
    // Moving house: the old home is sold, or the hotel given notice.
    const old = homeOf(p);
    state.cash -= homeCost(state, id);
    delete p.owned[old];
    p.standing = Math.max(0, p.standing - ITEMS[old].standing / 2);
  } else state.cash -= item.cost;
  p.owned[id] = true;
  p.standing = Math.min(100, p.standing + item.standing / 2);
  if (item.absolves) state.notoriety = Math.max(0, state.notoriety - item.absolves);
  const text: Record<ItemId, string> = {
    rooms: `You give up your house and take rooms at the best hotel in ${cityName}.`,
    townhouse: `You take a brownstone house in ${cityName}, with a cook, a maid and a coachman.`,
    mansion: `You build a mansion in ${cityName}. The housewarming ball is the talk of the season.`,
    newport: 'You buy a cottage at Newport. The old families leave their cards.',
    yacht: 'Your steam yacht is launched to a salute of guns.',
    railcar: 'The Pullman works delivers your private car.',
    art: 'Your agents bring home a Rembrandt and two Titians.',
    opera: 'You take a box at the Academy of Music.',
    trotters: 'You buy a stable of the fastest trotters in the state.',
    church: 'The cornerstone of your church is laid. The preacher calls you a Christian gentleman.',
    university: 'You endow a university in your own name. The papers that called you a robber now call you a benefactor.',
  };
  state.news.push({ kind: 'personal', text: text[id], ...(id === 'mansion' || id === 'newport' ? { pop: 'mansion' as const } : {}) });
}

/** Sell something you own. Mutates the state. */
export function sellItem(state: RailGameState, id: ItemId): void {
  const p = state.personal;
  if (!p?.owned[id] || ITEMS[id].resale <= 0) return;
  delete p.owned[id];
  // A house sold leaves you in rooms at the hotel.
  ensureHome(p);
  state.cash += ITEMS[id].cost * ITEMS[id].resale;
  p.standing = Math.max(0, p.standing - ITEMS[id].standing / 2);
}

export function charityProblem(state: RailGameState): string | null {
  if (!state.personal) return 'Not in this game.';
  if (state.personal.charityYear === state.year) return 'You have given this year.';
  if (state.cash < CHARITY.cost) return 'You do not have the cash.';
  return null;
}

export function giveCharity(state: RailGameState): void {
  const p = state.personal!;
  state.cash -= CHARITY.cost;
  p.charityYear = state.year;
  p.standing = Math.min(100, p.standing + CHARITY.standing);
  state.notoriety = Math.max(0, state.notoriety - CHARITY.absolves);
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
  if (match === 'heiress') state.cash += DOWRY;
  p.standing = Math.min(100, p.standing + 5);
  state.news.push({ pop: 'wedding', kind: 'personal', text: `You marry ${name} at Grace Church. ${MATCHES[match].blurb}` });
}

/** Where your standing settles: what you own, your family, less your bad name. */
export function standingTarget(state: RailGameState): number {
  const p = state.personal;
  if (!p) return 0;
  const owned = (Object.keys(p.owned) as ItemId[]).reduce((s, id) => s + ITEMS[id].standing, 0);
  return Math.max(0, Math.min(100, (p.base ?? 0) + owned + (p.spouse ? 5 : 0) + Math.min(10, p.children.length * 2) - state.notoriety / 2));
}

export function upkeep(state: RailGameState): number {
  const p = state.personal;
  if (!p) return 0;
  return (livingIn(p).reduce((s, id) => s + ITEMS[id].upkeep, 0) + showmanCost(state)) * householdBackground(state);
}

/** The household's month, line by line: the upkeep of each thing you own, and a showman's evenings out. */
export function householdLines(state: RailGameState): { label: string; monthly: number }[] {
  const p = state.personal;
  if (!p) return [];
  const k = householdBackground(state);
  const lines = livingIn(p).filter((id) => ITEMS[id].upkeep > 0).map((id) => ({ label: ITEMS[id].label, monthly: ITEMS[id].upkeep * k }));
  if (showmanCost(state) > 0) lines.push({ label: isMania(state.scenarioId) ? 'Champagne, the opera and the theatre' : 'Champagne, the opera and the theatre', monthly: showmanCost(state) * k });
  return lines;
}

/** What your houses, yacht and pictures would fetch. */
export function possessionsValue(state: RailGameState): number {
  const p = state.personal;
  if (!p) return 0;
  return (Object.keys(p.owned) as ItemId[]).reduce((s, id) => s + ITEMS[id].cost * ITEMS[id].resale, 0);
}

/** Upkeep is paid, standing drifts, and children are born. Mutates the state. */
export function personalMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const p = state.personal;
  if (!p) return;
  ensureHome(p);
  const bill = upkeep(state);
  // Bills you have not the cash for wait on your choice of what to sell.
  if (!state.shortfall) state.cash -= bill;
  p.standing += (standingTarget(state) - p.standing) * 0.08;
  if (p.spouse && p.children.length < 8 && rng.chance(0.025)) {
    const son = rng.chance(0.5);
    const list = son ? SONS : DAUGHTERS;
    const name = list[Math.floor(rng.next() * list.length)]!;
    p.children.push({ name, born: state.year });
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
  if (state.personal) state.personal.owned = {};
  state.fled = true;
  state.finished = true;
  const law = state.legal;
  const why = law?.warrants.length ? 'with the sheriff at your door' : law?.judgments?.length ? 'with the judgments unpaid' : 'before the law can catch up with you';
  news.push({ kind: 'personal', text: `You take the night steamer for Havana, and from there a ship for Spain, ${why}. ${left > 0 ? `Your houses and possessions, worth about ${cur()}${Math.round(left).toLocaleString('en-US')}, are left to your creditors. ` : ''}Passage and a hurried sale cost you ${cur()}${cost.toLocaleString('en-US')}. Your shares go with you, in a banker's strongbox. The papers call it a flight; the courts can reach you no more.` });
}
