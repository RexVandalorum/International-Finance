import { coin } from './money';
import { bookValue, cookFactor, earningsPerShare, parOf, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// A road that has not yet run a train has no earnings to be priced on. Its
// shares trade on hope: on what the subscribers paid in, which the Street
// takes for the value of the line to come, swollen in a speculative market and
// shrunk in a dull one. Interest paid while building was charged to the cost of
// the road, as the companies did, so the stock does not bleed while the
// contractors work. What moves it are the shocks: a contractor's bill for
// extras, work stopped for want of money, a panic in the money market, a rival
// line chartered over the same ground. When the line opens the Street learns
// what it earns, and over a year the price comes to rest on its earnings.
//
// Such stock was thinly held and rarely traded. There was little of it to
// borrow, the loan of it was costly, and the insiders could call it in and
// corner a bear whenever they chose.

/** How hard the speculative market lifts or sinks an unopened road against an established one: the price goes with the market to this power. */
export const PROSPECT_BETA = 1.5;
/** Months after the first line opens before the price rests wholly on what it earns. */
export const SEASONING_MONTHS = 12;
/** Each month the Street's doubts about a road fade by this share. */
export const DOUBT_FADE = 0.08;
/** What the founders' fever adds to the price of an unopened road at its height, and takes off it after the crash (boom.ts). */
export const FEVER_PRICE = 0.3;
/** The most the Street can doubt a road: shares never fall below this share of paid-in value on doubts alone. */
export const MAX_DOUBT = 0.6;
/** A contractor's bill for extras costs the stock this many times its share of the road's capital. */
export const EXTRAS_SHOCK = 1;
/** The most one bill for extras can knock off the stock: the Street marks it down, it does not throw it away. */
export const MAX_EXTRAS_HIT = 0.12;
/** Work stopped for want of money. */
export const STALL_SHOCK = 0.15;
/** A panic in the money market: new roads are the first thing the banks stop lending on. */
export const PANIC_SHOCK = 0.2;
/** A rival line chartered over the same ground. */
export const RIVAL_SHOCK = 0.15;
/** An unopened road's price moves this many times as far on noise as a seasoned road's. */
export const PROSPECT_NOISE = 1.5;
/** The floating supply of an unopened road's shares, against an established road's: half as deep a market. */
export const THIN_FLOAT = 0.5;
/** Of an unopened road's shares in the public's hands, the most your broker can borrow (a quarter for a seasoned road). */
export const THIN_BORROW = 0.1;
/** The loan of a thin stock costs this many times the usual fee. */
export const THIN_FEE = 3;
/** Once a road has opened, what it cost holds the price up at first; the Street trusts the books less as the years go, down to this share of them. */
export const BOOK_FLOOR = 0.8;
/** Months after opening over which that trust wears down from the whole of what was paid in to BOOK_FLOOR: slower than the loan of the stock costs a bear. */
export const FLOOR_MONTHS = 60;
/** While a road's charter is before the legislature its stock is held at this share of what was paid in, or better: the subscribers have paid and wait on the vote, and nobody throws over a charter not yet refused. */
export const CHARTER_HOLD = 0.97;
/** Once the charter passes, the hold eases off as the first line is built, down this far below CHARTER_HOLD, */
export const HOLD_EASE_DEPTH = 0.15;
/** and is gone once this share of the first line is built. */
export const HOLD_EASE_WORK = 0.25;
/** While the charter is before the legislature the stock moves this many times as far on noise as a seasoned road's. */
export const CHARTER_NOISE = 0.4;
/** The chance each month that the insiders call in the stock lent to a bear of an unopened road, before the size of the short is counted. */
export const SQUEEZE_BASE = 0.04;
/** And more the larger the short against the floating supply. */
export const SQUEEZE_PER_FLOAT = 0.4;
/** How far a squeeze runs the price up before the bear is bought in. */
export const SQUEEZE_RISE = 0.3;

/** A road founded in the game whose first line has not yet opened: its shares trade on hope. */
export function unopened(c: CompanyState): boolean {
  return !!c.founded && c.openMonths === undefined;
}

/**
 * A road founded in the game that the Street has not yet seen a year of earnings from: before it opens and in its first
 * year of running. Its stock is closely held: thin to trade, costly to borrow, and the insiders may corner a bear.
 */
export function thin(c: Pick<CompanyState, 'founded' | 'openMonths'>): boolean {
  return !!c.founded && (c.openMonths === undefined || c.openMonths < SEASONING_MONTHS);
}

/** The first line of an unopened road, if it has one filed: the job the Street prices its hope on. */
function firstLine(state: RailGameState, id: string) {
  return state.projects.find((p) => p.railroad === id && !p.upgrade);
}

/** Whether an unopened road is waiting on the legislature for the charter of its first line. */
export function chartering(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && unopened(c) && firstLine(state, id)?.stage === 'charter';
}

/**
 * How firmly the stock of a road not yet open is held up while it waits on its charter: 1 before the legislature,
 * easing to 0 as the first quarter of the first line is built, 0 for any other road.
 */
export function charterHold(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c || !unopened(c)) return 0;
  const p = firstLine(state, id);
  if (!p) return 0;
  if (p.stage === 'charter') return 1;
  return Math.max(0, 1 - p.spent / Math.max(1, p.cost) / HOLD_EASE_WORK);
}

/** The least a road waiting on its charter trades at, or 0 once the hold is off. */
export function holdFloor(state: RailGameState, id: string): number {
  const hold = charterHold(state, id);
  if (hold <= 0) return 0;
  return paidIn(state.companies[id]!) * (CHARTER_HOLD - HOLD_EASE_DEPTH * (1 - hold));
}

/** How hard noise moves a road's price, against a seasoned road's: thin roads more, roads waiting on a charter much less. */
export function noiseScale(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  if (!thin(c)) return 1;
  const hold = charterHold(state, id);
  return CHARTER_NOISE * hold + PROSPECT_NOISE * (1 - hold);
}

/** What the shareholders have paid in, a share: the books, with the interest and charges of building carried as part of the cost of the road. */
export function paidIn(c: CompanyState): number {
  return Math.max(0, (c.invested + c.treasury - c.bonds + (c.carried ?? 0)) / c.shares);
}

/**
 * The humour of the market the subscribers paid par in. A road floated in a dull market was floated at par all the
 * same, and is priced from there; once it opens, the memory of that market wears off with the Street's trust in its books.
 */
export function floatMarket(c: CompanyState): number {
  const at = c.floated ?? 1;
  if (c.openMonths === undefined) return at;
  return 1 + (at - 1) * (1 - Math.min(1, Math.max(0, c.openMonths) / FLOOR_MONTHS));
}

/** What the Street will pay for a share of an unopened road: what was paid in, in the humour of the market against the one it floated in, less its doubts. */
export function prospectValue(c: CompanyState, market: number): number {
  return paidIn(c) * Math.pow(market / floatMarket(c), PROSPECT_BETA) * (1 - (c.doubt ?? 0)) * (1 + FEVER_PRICE * (c.fever ?? 0));
}

/** Earnings a share at the rate the road has run since its line opened, by the year: early months before the trains ran are not held against it. */
export function runRateEarnings(c: CompanyState): number {
  const months = c.openMonths ?? SEASONING_MONTHS;
  if (months >= SEASONING_MONTHS || months <= 0) return earningsPerShare(c);
  const recent = c.results.slice(-months);
  const net = recent.reduce((s, r) => s + r.net, 0);
  return ((net * 12) / Math.max(1, recent.length) / c.shares) * cookFactor(c);
}

/** How far the Street has learned what an opened road earns: 0 before it opens, 1 a year after. */
export function seasoning(c: CompanyState): number {
  if (!c.founded) return 1;
  if (c.openMonths === undefined) return 0;
  return Math.min(1, Math.max(0, c.openMonths) / SEASONING_MONTHS);
}

/** The Street takes fright at a road: its doubts grow and the price drops at once. Mutates the company. */
export function shake(c: CompanyState, hit: number): void {
  if (!(hit > 0)) return;
  const h = Math.min(0.5, hit);
  c.doubt = Math.min(MAX_DOUBT, 1 - (1 - (c.doubt ?? 0)) * (1 - h));
  c.price = Math.max(2, Math.round(c.price * (1 - h) * 8) / 8);
}

function opened(state: RailGameState, id: string): boolean {
  return (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0;
}

function ends(state: RailGameState, id: string): Set<string>[] {
  return state.projects.filter((p) => p.railroad === id && !p.upgrade).map((p) => new Set([p.from, p.to]));
}

/**
 * The month's reckoning for roads founded in the game, before prices move: the charges of building carried to the
 * cost of the road, the opening of the first line, the Street's doubts fading, and the shocks of panics and rival lines.
 * Mutates the state.
 */
export function prospectsMonth(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.founded) continue;
    const rr = network.railroads.get(id);
    const name = rr?.name ?? id;
    if (c.openMonths !== undefined) {
      c.openMonths += 1;
    } else if (opened(state, id)) {
      // A road first seen with track down (an old game, or a line split off another road) is seasoned already.
      c.openMonths = c.carried === undefined ? SEASONING_MONTHS : 0;
    } else {
      // The market the stock was floated in, for a road founded before this was kept: the price runs from here.
      c.floated ??= state.market;
      if (c.carried === undefined) {
        // What the promotion cost (charter fees, the brokers' commission) goes into the cost of the road with the rest.
        const organisation = c.invested === 0 && c.results.length === 0 ? c.shares * parOf(c) - (c.treasury - c.bonds) : 0;
        c.carried = Math.max(0, Math.min(organisation, c.shares * parOf(c) * 0.1));
      } else {
        // Interest and the office while building are charged to the road, not to the shareholders.
        const last = c.results.at(-1);
        if (last && last.net < 0 && c.receivership === 0) c.carried += -last.net;
      }
    }
    if (c.doubt) {
      c.doubt *= 1 - DOUBT_FADE;
      if (c.doubt < 0.005) delete c.doubt;
    }
    if (!unopened(c)) {
      delete c.panicked;
      delete c.rivals;
      continue;
    }
    // Nobody throws over a charter not yet refused: the panic and the rivals are counted once the legislature has voted.
    if (chartering(state, id)) continue;
    // A panic: the banks call their loans, and the first stock thrown over is the stock of roads that earn nothing yet.
    if (state.creditCrunch > 0 && !c.panicked) {
      c.panicked = true;
      shake(c, PANIC_SHOCK);
      news.push({ kind: 'market', railroad: id, text: `With money tight, holders of ${name} stock throw it over to meet their loans. A road with no trains running yet is the first thing the banks will not lend on.` });
    } else if (state.creditCrunch <= 0) delete c.panicked;
    // A rival chartered over the same ground: the traffic the prospectus promised will be shared.
    const mine = ends(state, id);
    if (mine.length) {
      const seen = new Set(c.rivals ?? []);
      for (const p of state.projects) {
        if (p.railroad === id || p.upgrade || seen.has(p.id)) continue;
        if (!mine.some((m) => m.has(p.from) && m.has(p.to))) continue;
        seen.add(p.id);
        shake(c, RIVAL_SHOCK);
        const them = network.railroads.get(p.railroad)?.short ?? p.railroad;
        const town = network.cities.get(p.to)?.name ?? p.to;
        news.push({ kind: 'market', railroad: id, text: `The ${them} files for a line over the same ground as the ${name}, to ${town}. ${name} stock falls, since the traffic its prospectus promised will be shared.` });
      }
      if (seen.size) c.rivals = [...seen];
    }
  }
}

/** A contractor's bill for extras on an unopened road: the Street wonders what else the survey missed. Mutates the company. */
export function extrasShock(c: CompanyState, extra: number, name: string, news: RailNews[], id: string): void {
  if (!unopened(c)) return;
  const hit = Math.min(MAX_EXTRAS_HIT, (EXTRAS_SHOCK * extra) / Math.max(1, c.shares * parOf(c)));
  if (hit < 0.01) return;
  shake(c, hit);
  news.push({ kind: 'market', railroad: id, text: `${name} stock is offered down on the news of extras, ${coin(extra)} the survey never counted, and holders ask what else it missed.` });
}

/** Work stopped on an unopened road for want of money. Mutates the company. */
export function stallShock(c: CompanyState, name: string, news: RailNews[], id: string): void {
  if (!unopened(c)) return;
  shake(c, STALL_SHOCK);
  news.push({ kind: 'market', railroad: id, text: `${name} stock breaks on the news that the contractors have stopped work. A road half built earns nothing.` });
}

/** The share of what was paid in that holds up an opened road's price: all of it at opening, wearing down to BOOK_FLOOR. A road first seen with track down is on BOOK_FLOOR already. */
export function bookTrust(c: CompanyState): number {
  if (c.carried === undefined) return BOOK_FLOOR;
  const months = Math.max(0, c.openMonths ?? 0);
  return 1 - (1 - BOOK_FLOOR) * Math.min(1, months / FLOOR_MONTHS);
}

/**
 * The fair price of a road founded in the game: hope before it opens, earnings once the Street has seen a year of them.
 * A road that earns less than it cost rests on what was paid in, and the Street's trust in that wears down slowly, so
 * there is no slide from hope to a discount on the books for a bear to sell ahead of.
 */
export function foundedPrice(c: CompanyState, market: number, earned: number): number {
  const settled = Math.max(earned, (c.carried === undefined ? bookValue(c) : paidIn(c)) * bookTrust(c) * (market / floatMarket(c)));
  const w = seasoning(c);
  if (w >= 1) return settled;
  return (1 - w) * prospectValue(c, market) + w * settled;
}
