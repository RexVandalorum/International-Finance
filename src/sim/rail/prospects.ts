import { cur } from './money';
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
// borrow, the loan of it was dear, and the insiders could call it in and
// corner a bear whenever they chose.

/** How hard the speculative market lifts or sinks an unopened road against an established one: the price goes with the market to this power. */
export const PROSPECT_BETA = 1.5;
/** Months after the first line opens before the price rests wholly on what it earns. */
export const SEASONING_MONTHS = 12;
/** Each month the Street's doubts about a road fade by this share. */
export const DOUBT_FADE = 0.08;
/** The most the Street can doubt a road: shares never fall below this share of paid-in value on doubts alone. */
export const MAX_DOUBT = 0.6;
/** A contractor's bill for extras costs the stock this many times its share of the road's capital. */
export const EXTRAS_SHOCK = 2;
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

/** What the shareholders have paid in, a share: the books, with the interest and charges of building carried as part of the cost of the road. */
export function paidIn(c: CompanyState): number {
  return Math.max(0, (c.invested + c.treasury - c.bonds + (c.carried ?? 0)) / c.shares);
}

/** What the Street will pay for a share of an unopened road: what was paid in, in the humour of the market, less its doubts. */
export function prospectValue(c: CompanyState, market: number): number {
  return paidIn(c) * Math.pow(market, PROSPECT_BETA) * (1 - (c.doubt ?? 0));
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
        news.push({ kind: 'market', railroad: id, text: `The ${them} files for a line over the same ground as the ${name}, to ${town}. ${name} stock falls: the traffic its prospectus promised will be shared.` });
      }
      if (seen.size) c.rivals = [...seen];
    }
  }
}

/** A contractor's bill for extras on an unopened road: the Street wonders what else the survey missed. Mutates the company. */
export function extrasShock(c: CompanyState, extra: number, name: string, news: RailNews[], id: string): void {
  if (!unopened(c)) return;
  const hit = (EXTRAS_SHOCK * extra) / Math.max(1, c.shares * parOf(c));
  if (hit < 0.01) return;
  shake(c, hit);
  news.push({ kind: 'market', railroad: id, text: `${name} stock is offered down on the news of extras: ${cur()}${Math.round(extra).toLocaleString('en-US')} the survey never counted, and holders ask what else it missed.` });
}

/** Work stopped on an unopened road for want of money. Mutates the company. */
export function stallShock(c: CompanyState, name: string, news: RailNews[], id: string): void {
  if (!unopened(c)) return;
  shake(c, STALL_SHOCK);
  news.push({ kind: 'market', railroad: id, text: `${name} stock breaks on the news that the contractors have stopped work. A road half built earns nothing.` });
}

/** The fair price of a road founded in the game: hope before it opens, earnings once the Street has seen a year of them. */
export function foundedPrice(c: CompanyState, market: number, earned: number): number {
  const settled = Math.max(earned, bookValue(c) * 0.8 * market);
  const w = seasoning(c);
  if (w >= 1) return settled;
  return (1 - w) * prospectValue(c, market) + w * settled;
}
