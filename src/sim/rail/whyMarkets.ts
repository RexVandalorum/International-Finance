import { coalStrikes, listed, type CoalStrike } from './marketShocks';
import { worldOf, type RailGameState } from './railGame';
import { furnacesNow, harvestsNow, marketsNow, ordinaryPrice, regionOf, shipsAbroad, type Good, type GoodsBook, type RegionMarkets } from './regionMarkets';
import { marketMapOf } from './scenarios/marketRegions';
import { openShare, usualOpen } from './winter';

// Why a region's price stands where it does. The markets keep their books and
// no reasons, so the reasons are read back from them: whose crop and whose
// coal the region lives on, which of those fell short, what the ice and the
// rivers did, what waits for cars, and how trade is. Each reason has a pull,
// about what it moves the price by, and only those that pull the way the price
// went are given. Nothing here is kept or changes the game.

export interface Cause {
  key: 'crop' | 'strike' | 'ice' | 'waiting' | 'times' | 'abroad' | 'furnaces' | 'building' | 'stores';
  /** A sentence, without its period. */
  text: string;
  /** About what it moves the price by, as a share of it: above nought lifts it. */
  pull: number;
}

export interface PriceWhy {
  good: Good;
  region: string;
  price: number;
  /** What it usually is in this month of the year. */
  usual: number;
  /** The price against that. */
  against: number;
  /** What moved it, the most first, all pulling the way it went. */
  causes: Cause[];
}

/**
 * What each reason moves a price by, measured against the prices of long games:
 * a crop or a furnace year wholly lost, a month's strike in all the coal a
 * region buys, the boats gone a month before their time, all its goods waiting
 * for cars, and trade twice as brisk.
 */
const CROP = 0.48;
const STRIKE = 0.07;
/** How a strike's hold on the price fades each month after, and how many months it is told of. */
const FADES = 0.8;
const LINGERS = 6;
const ICE = 0.13;
const WAITING = 0.18;
const HELD = 0.3;
const TIMES: Record<Good, number> = { grain: 0, coal: 0.4, iron: 0.36 };
const ABROAD = 0.29;
/** And what the price of foreign grain does where some of what is eaten is landed. */
const LANDED = 0.6;
const FURNACES = 0.88;
/** For each hundred miles of new track a month over what the country commonly lays. */
const BUILDING = 0.06;
const LAID = 1.1;
/** The least a reason must pull to be given, and the most of them given at once. */
const TELLS = 0.02;
const MOST = 2;
/** How far a price must stand from its usual to want a reason. */
export const ODD_PRICE = 0.08;

/** What the month's reasons are read from. */
export interface Setting {
  markets: RegionMarkets;
  /** The game as it stood in the month the ledger closed. */
  then: RailGameState;
  crops: Record<string, { crop: number; share: number }>;
  /** The coal strikes of that month and of those before it, the latest first. */
  strikes: CoalStrike[][];
  /** And of the same months a year earlier, which the usual price still remembers. */
  lastYear: CoalStrike[][];
  furnaces: Record<string, number>;
}

const strikesTo = (state: RailGameState, ago: number) => Array.from({ length: LINGERS }, (_, k) => coalStrikes(state, state.year * 12 + state.month - 1 - ago - k));

const settings = new WeakMap<RailGameState, Setting | null>();

function settingOf(state: RailGameState): Setting | null {
  let s = settings.get(state);
  if (s === undefined) {
    const markets = marketsNow(state);
    if (!markets) s = null;
    else {
      const then = { ...state, year: markets.year, month: markets.month };
      s = { markets, then, crops: harvestsNow(then), strikes: strikesTo(then, 0), lastYear: strikesTo(then, 12), furnaces: furnacesNow(then) };
    }
    settings.set(state, s);
  }
  return s;
}

/** Whose output each region lives on: its own, and through its trade that of the others. */
function sources(book: GoodsBook): Record<string, Record<string, number>> {
  const ids = Object.keys(book.rows);
  const into = Object.fromEntries(ids.map((id) => [id, Math.max(0.001, book.rows[id]!.made + book.rows[id]!.inward)]));
  let mix = Object.fromEntries(ids.map((id) => [id, { [id]: 1 } as Record<string, number>]));
  for (let k = 0; k < 4; k++) {
    const next = Object.fromEntries(ids.map((id) => [id, { [id]: book.rows[id]!.made / into[id]! } as Record<string, number>]));
    for (const [from, to, q] of book.trades) for (const [s, x] of Object.entries(mix[from]!)) next[to]![s] = (next[to]![s] ?? 0) + (x * q) / into[to]!;
    mix = next;
  }
  return mix;
}

const fields = (names: string[]) => `the ${listed(names)} ${names.length > 1 ? 'fields' : 'field'}`;

/** How hard the strikes of some months bear on a region, by how much of its coal comes from the fields that were out. The yards take months to fill again once the men are back. */
function strikeHold(state: RailGameState, months: CoalStrike[][], from: Record<string, number>): { pull: number; now: string[]; past: string[] } {
  const { network } = worldOf(state);
  const names = new Map<string, number>();
  let pull = 0;
  months.forEach((list, k) => {
    let most = 0;
    for (const { field } of list) {
      const regions = new Set(field.towns.filter((t) => network.cities.has(t)).map((t) => regionOf(state, t, network)!));
      const share = [...regions].reduce((a, r) => a + (from[r] ?? 0), 0);
      if (share <= 0.02) continue;
      most = Math.max(most, share);
      if (!names.has(field.name)) names.set(field.name, k);
    }
    pull += most * FADES ** k;
  });
  return { pull, now: [...names].filter(([, k]) => k === 0).map(([n]) => n), past: [...names.keys()] };
}

/** Every reason with a hand in a region's price, whichever way it pulls. */
export function pricePulls(state: RailGameState, good: Good, region: string): Cause[] {
  const s = settingOf(state);
  const book = s?.markets.goods[good];
  const row = book?.rows[region];
  if (!s || !book || !row) return [];
  const { then } = s;
  const { network } = worldOf(state);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const out: Cause[] = [];
  const add = (key: Cause['key'], pull: number, text: string) => { if (Number.isFinite(pull) && pull !== 0) out.push({ key, pull, text }); };
  const from = sources(book)[region]!;
  const top = (rows: [string, number][]) => rows.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a), ['', 0] as [string, number])[0];

  if (good === 'grain') {
    // Half by whom it buys from now, and half by the country's crop, which every market feels.
    const parts = Object.entries(s.crops).map(([id, c]) => [id, (0.5 * (from[id] ?? 0) + 0.5 * c.share) * (1 - c.crop)] as [string, number]);
    const all = parts.reduce((a, p) => a + p[1], 0);
    const same = parts.filter((p) => Math.sign(p[1]) === Math.sign(all));
    const country = Object.values(s.crops).reduce((a, c) => a + c.share * c.crop, 0);
    const wide = Math.sign(1 - country) === Math.sign(all) && Math.abs(1 - country) >= 0.6 * Math.abs(all);
    const word = all > 0 ? 'short' : 'heavy';
    add('crop', CROP * all, wide ? `The country's last crop was ${word}` : `The last crop around ${name(top(same))} was ${word}`);
    const wanted = (state.cycle?.abroad ?? 1) - 1;
    const foreign = marketMapOf(state.scenarioId)?.foreign;
    const buyers = foreign ? 'Foreign buyers are' : 'Europe is';
    if (shipsAbroad(state, region)) add('abroad', ABROAD * wanted * (row.exported / Math.max(1, row.used + row.exported)), `${buyers} ${wanted > 0 ? 'bidding for grain' : 'buying little'}`);
    if (foreign) {
      // Where the country lives partly on foreign grain every market feels its price, the ports it is landed at the most.
      const part = (r: { landed: number; used: number }) => Math.min(1, r.landed / Math.max(0.5, r.used));
      const all = Object.values(book.rows).reduce((a, r) => ({ landed: a.landed + r.landed, used: a.used + r.used }), { landed: 0, used: 0 });
      add('abroad', LANDED * wanted * (0.5 * part(row) + 0.5 * part(all)), wanted > 0 ? 'Foreign grain is hard to come by' : 'Foreign grain is cheap');
    }
  }
  if (good === 'coal') {
    const { pull, now, past } = strikeHold(state, s.strikes, from);
    if (pull > 0) add('strike', STRIKE * pull, now.length ? `The miners of ${fields(now)} are out` : `The yards are still low from the strike in ${fields(past)}`);
    const before = strikeHold(state, s.lastYear, from);
    if (before.pull > pull) add('strike', STRIKE * (pull - before.pull), `The mines of ${fields(before.past)} are at work again after last year's strike`);
  }
  if (good === 'iron') {
    const all = Object.entries(s.furnaces).reduce((a, [id, k]) => a + (from[id] ?? 0) * (1 - k), 0);
    add('furnaces', FURNACES * all, all > 0 ? 'Costly coal holds the furnaces back' : 'Cheap coal keeps the furnaces busy');
    let laid = 0;
    for (const p of state.projects) if (p.stage === 'building' && p.cost > 0) laid += (p.miles * Math.max(0, 1 - p.spent / p.cost)) / Math.max(1, p.monthsLeft);
    add('building', BUILDING * (laid / 100 - LAID), laid / 100 > LAID ? 'New railroads are taking iron for rails' : 'Little new track is being laid');
  }
  const times = then.economy - 1;
  add('times', TIMES[good] * times, times > 0 ? 'Trade is brisk' : 'Trade is dull');
  if (good !== 'iron') {
    const ice = usualOpen(then.scenarioId, then.month) - openShare(then);
    // Where goods come in the ice makes them costly, and where they go out it leaves them cheap.
    const net = (row.inward - row.outward) / Math.max(1, row.made + row.inward);
    const far = network.cities.get(region)?.water ? 1 : 0;
    add('ice', ICE * ice * net * far, then.month >= 7 ? (ice > 0 ? 'The ice came early' : 'The boats ran late into the winter') : ice > 0 ? 'The ice held late' : 'The boats were out early');
  }
  const held = (row.held ?? 0) / Math.max(1, row.stock);
  add('waiting', -HELD * held, 'Some of it waits here for want of cars');
  const late = Object.entries(book.waiting ?? {}).filter(([k]) => k.endsWith(`>${region}`)).map(([k, x]) => [k.split('>')[0]!, x * (from[k.split('>')[0]!] ?? 0)] as [string, number]);
  const lost = late.reduce((a, l) => a + l[1], 0);
  add('waiting', WAITING * lost, `Some of what it buys waits for cars at ${name(top(late))}`);
  return out;
}

/** Why a region's price of a good stands where it does, or nothing where there are no regional markets. */
export function priceWhy(state: RailGameState, good: Good, region: string): PriceWhy | undefined {
  const s = settingOf(state);
  const book = s?.markets.goods[good];
  const row = book?.rows[region];
  const norm = book?.norm?.[region]?.[(s?.markets.month ?? 1) - 1];
  if (!s || !row || !norm) return undefined;
  const usual = norm * ordinaryPrice(state, good);
  const against = row.price / usual;
  const way = Math.sign(against - 1);
  const causes = Math.abs(against - 1) < ODD_PRICE ? [] : pricePulls(state, good, region).filter((c) => Math.sign(c.pull) === way && Math.abs(c.pull) >= TELLS).sort((a, b) => Math.abs(b.pull) - Math.abs(a.pull)).slice(0, MOST);
  if (!causes.length && Math.abs(against - 1) >= ODD_PRICE) causes.push({ key: 'stores', pull: against - 1, text: `The stores are ${way > 0 ? 'low' : 'full'} for the season` });
  return { good, region, price: row.price, usual, against, causes };
}
