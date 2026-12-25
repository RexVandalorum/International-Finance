import type { Executive } from './executives';
import type { CorpPost } from './corpOfficers';
import type { Works } from './industry';
import type { Payout, ShippingLine } from './shipping';
import type { RailGameState, Tape } from './railGame';
import type { RivalWorks } from './capitalists';
import { hasPlant } from './worksPlant';

// Works as companies. On the maps that have them, a works does not pay its
// profit into your pocket: it belongs to a company with a treasury of its own,
// shares, and a rule for its dividends. One company may hold several works, so
// a colliery, a furnace and a mill can be one iron company. The works keep
// their own books, bonds, contracts and managers; the company keeps the money,
// the president, the treasurer and the counsel.
//
// Other men have companies too. Theirs are kept in a list of their own, and
// their works among the capitalists' works, marked with the company's number.
// A company changes lists when the chair changes hands (firmControl.ts).
//
// This file holds the company itself and its purse. What its shares are worth,
// who will buy them, and its month are in companyShares.ts, and their market
// on the Exchange is in firmMarket.ts. It imports only types from the works
// and the ships, so either may use it freely.

/** One month of a company's accounts: what its works took and cleared together. */
export interface CompanyMonth {
  year: number;
  month: number;
  revenue: number;
  /** Cleared by its works after their coupons, less the interest on its notes. */
  net: number;
  /** Paid on its floating notes. */
  interest?: number;
  /** Dividends, to you and to its other shareholders. */
  dividend?: number;
  others?: number;
  /** In the treasury at the end of the month. */
  treasury: number;
}

/** The market in a firm's shares, where they are dealt in on the Exchange. */
export interface FirmQuote {
  price: number;
  /** What a share is worth on its treasury, its plant, its earnings and today's prices for what it makes, before the temper of the market. */
  fair: number;
  /** Month by month, oldest first. */
  history: number[];
  /** Your own dealing since the price last moved, as for a railroad's shares. */
  tape?: Tape;
  since: [number, number];
}

/** What an industrial company and a shipping line both have where their shares are held by more than one man. */
export interface Shareholding {
  quote?: FirmQuote;
  /** Shares held together by the men who run it, or in a firm of yours by men who would like to. */
  block?: number;
  /** Who those men are, in words. */
  owner?: string;
  /** The rival baron the block belongs to, where one does. `owner` is his name then. */
  baron?: string;
  /** The month until which the trustees of a man who has left the game will sell the block for no more than the market. */
  forced?: number;
  /** The month the block last changed hands. */
  got?: number;
  /** Months those men have been buying into a firm of yours. */
  siege?: number;
  /** What you paid for the shares you hold, where it is known. */
  cost?: number;
  /** You have put up directors for the next yearly meeting. */
  stand?: boolean;
  /** You have been round the small shareholders before that meeting. */
  canvassed?: boolean;
}

export interface IndustryCo extends Shareholding {
  id: number;
  name: string;
  founded: [number, number];
  /** Its cash. Below nothing, it is running on notes. */
  treasury: number;
  /** Paid in for shares, all told. */
  capital: number;
  /** Shares out, and how many of them are yours. */
  shares: number;
  mine: number;
  payout: Payout;
  /** Dividends paid to you, all told. */
  paid: number;
  books: CompanyMonth[];
  log?: { year: number; month: number; text: string }[];
  /** Its president, treasurer and counsel. Each works keeps its own manager. */
  officers?: Partial<Record<CorpPost, Executive>>;
  officerPay?: number;
}

/** A share's price when a company is founded. */
export const PAR = 100;
const LOG_MAX = 30;
export const COMPANY_BOOK_MONTHS = 24;

type Books = Pick<RailGameState, 'industryCos' | 'industries'> & Partial<Pick<RailGameState, 'otherCos' | 'rivalWorks'>>;

/** Whether works are companies on this map. The same maps that have plant to buy. */
export const hasCompanies = (scenarioId: string): boolean => hasPlant(scenarioId);

export function companiesOf(state: Pick<RailGameState, 'industryCos'>): IndustryCo[] {
  return state.industryCos ?? [];
}

export function companyById(state: Pick<RailGameState, 'industryCos'>, id: number | undefined): IndustryCo | undefined {
  return id === undefined ? undefined : companiesOf(state).find((c) => c.id === id);
}

/** The company a works belongs to, or nothing where you own your works yourself. */
export function companyOf(state: Pick<RailGameState, 'industryCos'>, w: Pick<Works, 'co'> | undefined): IndustryCo | undefined {
  return companyById(state, w?.co);
}

/** The companies other men run. */
export function otherCosOf(state: Partial<Pick<RailGameState, 'otherCos'>>): IndustryCo[] {
  return state.otherCos ?? [];
}

/** A company, yours or another's. */
export function anyCompany(state: Partial<Pick<RailGameState, 'otherCos' | 'industryCos'>>, id: number | undefined): IndustryCo | undefined {
  return id === undefined ? undefined : (state.industryCos ?? []).find((c) => c.id === id) ?? otherCosOf(state).find((c) => c.id === id);
}

/** Other men's works seen as works: they run full time at the going wage and ship the cheapest way. */
export function asWorks(r: RivalWorks): Works {
  return {
    id: -r.id, kind: r.kind, city: r.city, name: r.name, size: r.size, building: r.building, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: r.yield, invested: r.invested, founded: r.founded, books: r.books ?? [], paid: 0, ...(r.plant ? { plant: r.plant } : {}), ...(r.bonds ? { bonds: r.bonds } : {}),
    ...(r.co !== undefined ? { co: r.co } : {}), ...(r.expanding ? { expanding: r.expanding } : {}),
  };
}

/** The works of a company, yours or another's. */
export function worksIn(state: Books, id: number): Works[] {
  return [...(state.industries ?? []).filter((w) => w.co === id), ...(state.rivalWorks ?? []).filter((r) => r.co === id).map(asWorks)];
}

/** Your part of a company or a line, 0 to 1. One with no shares is all yours. */
export function yourPart(x: { shares?: number; mine?: number }): number {
  return x.shares ? (x.mine ?? 0) / x.shares : 1;
}

/** What there is to spend on a works: its company's treasury, or your own cash where it has none. */
export function fundsFor(state: Pick<RailGameState, 'industryCos' | 'cash'>, w: Pick<Works, 'co'>): number {
  return companyOf(state, w)?.treasury ?? state.cash;
}

/** Spend that money, or with a negative sum take some in. Mutates the state. */
export function spendFor(state: Pick<RailGameState, 'industryCos' | 'cash'>, w: Pick<Works, 'co'>, amount: number): void {
  const co = companyOf(state, w);
  if (co) co.treasury -= amount;
  else state.cash -= amount;
}

/** Why there is not the money for something at a works. */
export const SHORT_TREASURY = 'Its treasury has not the money. Pay in more, sell shares or sell bonds.';
export function shortOf(state: Pick<RailGameState, 'industryCos'>, w: Pick<Works, 'co'>): string {
  return companyOf(state, w) ? SHORT_TREASURY : 'You have not the cash.';
}

/** Who holds a firm's block, in a sentence: a baron goes by his name, other men are the Boston capitalists. */
export function blockMen(f: Shareholding, start = false): string {
  return f.baron ? f.owner ?? 'its owner' : `${start ? 'The' : 'the'} ${f.owner ?? 'owners'}`;
}

/** The right form of a verb, or of any other word, to go with them. */
export const forMen = (f: Shareholding, one: string, many: string): string => (f.baron ? one : many);

/** Every firm in the game with shares, whoever runs it. */
export function shareFirms(state: Partial<Pick<RailGameState, 'industryCos' | 'otherCos' | 'shippingLines' | 'otherLines'>>): (IndustryCo | ShippingLine)[] {
  return [...(state.industryCos ?? []), ...otherCosOf(state), ...(state.shippingLines ?? []), ...(state.otherLines ?? [])];
}

/** Other men take the place of the ones who held a firm's block, in the company and on its works. Mutates the state. */
export function newOwner(state: Pick<RailGameState, 'year' | 'month'> & Partial<Pick<RailGameState, 'otherCos' | 'rivalWorks'>>, f: IndustryCo | ShippingLine, owner: string, baron?: string): void {
  f.owner = owner;
  f.got = state.year * 12 + state.month - 1;
  if (baron) f.baron = baron;
  else delete f.baron;
  delete f.forced;
  if (otherCosOf(state).includes(f as IndustryCo)) for (const r of state.rivalWorks ?? []) if (r.co === f.id) r.owner = owner;
}

/**
 * A baron leaves the game. His blocks go to his heir, or, where he has none,
 * the trustees of his estate sell them for what the market gives. Mutates the
 * state.
 */
export function passBlocks(state: RailGameState, from: { id: string; name: string }, heir?: { id: string; name: string }): void {
  for (const f of shareFirms(state)) {
    if (f.baron !== from.id) continue;
    if (heir) newOwner(state, f, heir.name, heir.id);
    else {
      newOwner(state, f, `trustees of ${from.name}'s estate`);
      f.forced = state.year * 12 + state.month - 1 + FORCED_MONTHS;
    }
  }
}

/** Months the works of a failed company, or the shares of a man who has left the game, may be had cheap before the capitalists take them. */
export const FORCED_MONTHS = 6;

export function logCompany(co: Pick<IndustryCo, 'log'>, state: Pick<RailGameState, 'year' | 'month'>, text: string): void {
  (co.log ??= []).push({ year: state.year, month: state.month, text });
  if (co.log.length > LOG_MAX) co.log.splice(0, co.log.length - LOG_MAX);
}

/** Shares at par for a sum paid in, never none. */
export const parShares = (capital: number): number => Math.max(1, Math.round(capital / PAR));

/** A company with this much paid in, of which your part is `stake`. Mutates the state for its number only: the caller puts it in a list. */
export function newCompany(state: RailGameState, name: string, capital: number, stake = 1, payout: Payout = 'half', founded: [number, number] = [state.year, state.month]): IndustryCo {
  const id = state.nextWorks ?? 1;
  state.nextWorks = id + 1;
  const shares = parShares(capital);
  const mine = Math.min(shares, Math.round(shares * stake));
  const co: IndustryCo = { id, name, founded, treasury: 0, capital, shares, mine, cost: Math.round((capital * mine) / shares), payout, paid: 0, books: [], officerPay: 1 };
  return co;
}

/** Start a company of yours. Mutates the state. */
export function startCompany(state: RailGameState, name: string, capital: number, stake = 1, payout: Payout = 'half', founded?: [number, number]): IndustryCo {
  const co = newCompany(state, name, capital, stake, payout, founded);
  (state.industryCos ??= []).push(co);
  return co;
}

/** The heads of a works' offices that a company keeps for all its works. */
export const HEAD_POSTS: CorpPost[] = ['president', 'treasurer', 'counsel'];

/**
 * Works and lines in a save made before they had shares. Each works becomes a
 * company you own outright, with nothing in its treasury and all it clears
 * paid out, as it was. Its president, treasurer and counsel go to the company.
 */
export function withCompanies(state: RailGameState): RailGameState {
  if (!hasCompanies(state.scenarioId)) return state;
  const loose = (state.industries ?? []).some((w) => w.co === undefined);
  const bare = (state.shippingLines ?? []).some((l) => !l.shares);
  if (!loose && !bare) return state;
  const next: RailGameState = { ...state, industryCos: [...companiesOf(state)] };
  if (loose) {
    next.industries = state.industries!.map((w) => {
      if (w.co !== undefined) return w;
      const co = startCompany(next, w.name, w.invested, 1, 'all', [...w.founded]);
      co.paid = w.paid;
      const heads = Object.fromEntries(HEAD_POSTS.flatMap((p) => (w.officers?.[p] ? [[p, w.officers[p]]] : [])));
      if (Object.keys(heads).length) co.officers = heads;
      if (w.officerPay === undefined && w.officers) delete co.officerPay;
      co.books = w.books.map((b) => ({ year: b.year, month: b.month, revenue: b.revenue, net: b.net, dividend: Math.max(0, b.net), treasury: 0 }));
      const { manager } = w.officers ?? {};
      return { ...w, co: co.id, officers: manager ? { manager } : {} };
    });
  }
  if (!next.industryCos!.length) delete next.industryCos;
  if (bare) next.shippingLines = state.shippingLines!.map((l): ShippingLine => (l.shares ? l : { ...l, shares: parShares(l.capital), mine: parShares(l.capital) }));
  return next;
}
