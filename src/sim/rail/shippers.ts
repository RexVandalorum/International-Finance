import { competition, lawfulStandard } from './rivals';
import { PLAYER } from './control';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import type { Rates } from './traffic';

// What the people who ship by a road make of its rates. They get used to what
// they pay. When a road grows dear some mills shut, some farmers plant less
// and some goods stay at home, over months, and they come back more slowly
// than they went. And they remember. A road that has charged dear has a bad
// name for years, which costs it nothing where its freight has no other way
// to go, and sends that freight to any road or boat that will take it.
//
// All of it is measured against the standard tariff, or what the law allows
// where that is less. A road that never leaves it has nothing written down.

/** A road's standing with its shippers. */
export interface Shippers {
  /** What they have got used to paying, against the standard tariff. */
  used: number;
  /** What they think of the road, from -1, hated, to 1, well loved. */
  name: number;
}

/** What a month of operations is told of a road that is off the standard tariff, or was. */
export interface ShipperTerms extends Shippers {
  /** What it charges now, against the standard tariff. */
  charge: number;
  /** What it keeps of its local business when towns on its line have another road, or wins from one. */
  pull: number;
}

export const SHIPPERS = {
  /** Rates this near the standard tariff pass for it. */
  near: 0.03,
  /** Months for half of the trade a dear road will lose to go, and for half of what cheap rates bring to come. */
  goes: 4,
  comes: 12,
  /** Months for half of a road's good name to be lost, and to be won back. */
  soured: 6,
  mended: 24,
  /** How far over the standard tariff rates must be for a name as bad as can be, and how far under it for one as good. */
  hated: 0.5,
  loved: 1,
  /** How much dearer a hated road looks to a shipper with a choice. */
  grudge: 0.25,
  /** The part of its local business a road could lose to another that has its towns, and how sharply people choose. */
  atStake: 0.5,
  sharp: 6,
};

/**
 * How trade answers to what it has got used to paying, against the standard
 * tariff: about how many percent goes for one percent on the rates, and how
 * much harder it goes as they climb. Freight between towns has more other
 * ways to go, or not to go, than a line's own local business. On maps with
 * regional markets the bulk freight answers to its price there as well.
 */
export interface TradeAnswer { answer: number; climb: number }
export const LOCAL_ANSWER: TradeAnswer = { answer: 1.5, climb: 1.5 };
export const LANE_ANSWER: TradeAnswer = { answer: 1.7, climb: 1.5 };
export const MARKET_ANSWER: TradeAnswer = { answer: 1.2, climb: 1.5 };
/** How sharply shippers turn to the boats from a road that is dear or disliked. */
export const BOATS_ANSWER = 2;
/** The part of a road's working cost that stays when trade leaves it, or is there already when more comes. The trains still run and the stations are still kept. */
export const STANDING_COST = 0.5;

export function tradeLeft(dear: number, { answer, climb }: TradeAnswer): number {
  if (dear === 1) return 1;
  const x = Math.log(dear);
  return Math.exp(-answer * x - climb * x * Math.max(0, x));
}
/** The working cost left when this much of the trade is. */
export const costLeft = (trade: number): number => STANDING_COST + (1 - STANDING_COST) * trade;
/** What each ton costs to work when a route carries this many times its usual trade. */
export const effortFor = (trade: number): number => STANDING_COST / trade + 1 - STANDING_COST;

/** What a road charges against the tariff its shippers think fair. */
export function chargeOf(state: RailGameState, id: string, rate = state.companies[id]!.rateIndex): number {
  const r = rate / Math.max(0.01, lawfulStandard(state, id));
  return Math.abs(r - 1) <= SHIPPERS.near ? 1 : r;
}

/** The name a road comes to have if it goes on charging this. */
export const nameFor = (charge: number): number => Math.max(-1, (1 - charge) / (charge > 1 ? SHIPPERS.hated : SHIPPERS.loved));

/** How dear a road looks to a shipper with a choice, by its name alone. */
export const nameFactor = (name: number): number => 1 - SHIPPERS.grudge * name;

export const NEUTRAL: Shippers = { used: 1, name: 0 };
export const shippersOf = (state: Pick<RailGameState, 'companies'>, id: string): Shippers => state.companies[id]?.shippers ?? NEUTRAL;

/** The part of a choice that goes over to the cheaper of two. */
const goesOver = (mine: number, theirs: number): number => (mine > theirs ? 1 - (theirs / mine) ** SHIPPERS.sharp : 0);

/**
 * What the month needs to know of every road that is off the standard tariff
 * or is still remembered for it, and of the roads that gain by it. With
 * `other` a road is taken as charging something else, or as having another
 * standing, to see what would come of it.
 */
export function shipperTerms(state: RailGameState, other: Record<string, Shippers & { charge: number }> = {}): Record<string, ShipperTerms> | undefined {
  const at = new Map<string, Shippers & { charge: number }>();
  for (const id of Object.keys(state.companies)) {
    const t = other[id] ?? { ...shippersOf(state, id), charge: chargeOf(state, id) };
    if (t.charge !== 1 || t.used !== 1 || t.name !== 0) at.set(id, t);
  }
  if (!at.size) return undefined;
  const { network, flows } = worldOf(state);
  const rivals = competition(network, flows);
  const looks = (id: string) => { const t = at.get(id); return t ? t.charge * nameFactor(t.name) : 1; };
  const out: Record<string, ShipperTerms> = {};
  const near = new Set(at.keys());
  for (const id of at.keys()) for (const k of rivals.get(id)?.keys() ?? []) near.add(k);
  for (const id of near) {
    let lost = 0;
    let won = 0;
    for (const [k, share] of rivals.get(id) ?? []) {
      lost = Math.max(lost, Math.min(1, share) * goesOver(looks(id), looks(k)));
      won = Math.max(won, Math.min(1, share) * goesOver(looks(k), looks(id)));
    }
    const pull = 1 + SHIPPERS.atStake * (won - lost);
    const t = at.get(id);
    if (t || pull !== 1) out[id] = { ...(t ?? { ...NEUTRAL, charge: 1 }), pull };
  }
  return out;
}

/** Every road's rates as they look to a shipper with a choice. */
export function ratesSeen(state: RailGameState): Rates {
  return Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, c.rateIndex * nameFactor(shippersOf(state, id).name)]));
}

/** How much of the way things go in this many months, by the months half of it takes. */
const part = (months: number, half: number): number => 1 - 2 ** (-months / half);

/** Where a road stands with its shippers after charging this for some months. */
export function standingAfter(was: Shippers, charge: number, months: number): Shippers {
  const name = nameFor(charge);
  return {
    used: was.used + (charge - was.used) * part(months, charge > was.used ? SHIPPERS.goes : SHIPPERS.comes),
    name: was.name + (name - was.name) * part(months, name < was.name ? SHIPPERS.soured : SHIPPERS.mended),
  };
}
/** And where it stands in the end. */
export const settled = (charge: number): Shippers => ({ used: charge, name: nameFor(charge) });

/** What the papers say of a road of yours as its shippers turn on it. */
const TURNING = [
  { name: -0.6, text: (road: string) => `Farmers and merchants along the ${road} hate it for what it has charged them, and say so in every town. They will take any other road or boat that will have their freight.` },
  { name: -0.3, text: (road: string) => `Shippers on the ${road} have come to resent its rates. Those with another road or a boat to turn to are turning to it, and they will be slow to come back.` },
];

const round = (x: number): number => Math.round(x * 10000) / 10000;

/** A month of getting used to the rates, and of thinking better or worse of the road. Mutates the state. */
export function shippersMonth(state: RailGameState, news: RailNews[] = []): void {
  for (const [id, c] of Object.entries(state.companies)) {
    const charge = chargeOf(state, id);
    if (charge === 1 && !c.shippers) continue;
    const was = shippersOf(state, id);
    const { used, name } = standingAfter(was, charge, 1);
    const worse = c.controller === PLAYER && TURNING.find((t) => was.name > t.name && name <= t.name);
    if (worse) news.push({ kind: 'event', railroad: id, text: worse.text(worldOf(state).network.railroads.get(id)?.short ?? 'railroad') });
    if (charge === 1 && Math.abs(used - 1) < 0.005 && Math.abs(name) < 0.02) delete c.shippers;
    else c.shippers = { used: round(used), name: round(name) };
  }
}

/** What shippers say of a road. */
export function nameWord(name: number): string {
  if (name >= 0.3) return 'Well liked';
  if (name > 0.08) return 'Liked';
  if (name >= -0.08) return 'Fair dealing';
  if (name >= -0.3) return 'Grumbled at';
  if (name >= -0.6) return 'Resented';
  return 'Hated';
}
