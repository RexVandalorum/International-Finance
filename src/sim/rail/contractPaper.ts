import { CONTRACTOR_STOCK_PRICE, GENERAL, payMix, type ContractTerms } from './building';
import { bondRoom, bondTerms, parOf, type CompanyState, type RailGameState } from './railGame';

// What the contractors will take in paper. A contractor is paid in a road's
// bonds only when he could sell them on to a banking house, and at what the
// house would ask, a point over; in its stock only while the stock is worth
// having, and not by the bale: half again the road's shares in a year is as
// much as the market will swallow. What they will not take in paper they
// want in cash, and a road without the cash stops building.

/** Over the rate a banking house would ask, what a contractor wants on bonds he must carry and sell. */
export const CONTRACTOR_BOND_SPREAD = 0.01;
/** Contractors take no stock below this share of par. */
export const STOCK_FLOOR = 0.4;
/** New shares contractors will take in a year, as a share of the stock at its start. */
export const STOCK_YEAR = 0.5;

export interface PaperSplit {
  cash: number;
  bonds: number;
  stock: number;
  /** What the bonds bear, when any are given. */
  bondRate: number;
  /** Whether the bonds are secured on the line now building. */
  construction: boolean;
  /** Why some of the paper the terms asked for was refused, and paid in cash instead. */
  refused: { bonds?: string; stock?: string };
}

const ym = (s: Pick<RailGameState, 'year' | 'month'>) => s.year * 12 + s.month - 1;

/** The twelve months of stock the contractors are counting, opened afresh when a year has run. */
function stockYear(state: RailGameState, c: CompanyState): { since: number; base: number; issued: number } {
  const w = c.paperShares;
  return w && ym(state) - w.since < 12 ? w : { since: ym(state), base: c.shares, issued: 0 };
}

/** New shares the contractors would still take this year. */
export function stockLeft(state: RailGameState, railroad: string): number {
  const c = state.companies[railroad];
  if (!c) return 0;
  const w = stockYear(state, c);
  return Math.max(0, Math.floor(w.base * STOCK_YEAR) - w.issued);
}

/** Why the contractors will take no stock at all, or null. */
export function stockProblem(state: RailGameState, railroad: string): string | null {
  const c = state.companies[railroad];
  if (!c || !c.shares) return 'The company has no shares.';
  if (c.price < STOCK_FLOOR * parOf(c)) return `The stock is below ${Math.round(STOCK_FLOOR * 100)}% of par, and no contractor will take it.`;
  if (stockLeft(state, railroad) <= 0) return `The contractors have taken half again the road's shares this year, and will take no more.`;
  return null;
}

/** What the contractors would ask on the road's bonds for this sum, or why they will not take them. */
export function contractorBondTerms(state: RailGameState, railroad: string, amount: number): { rate: number; construction: boolean } | { why: string } {
  const c = state.companies[railroad];
  if (!c) return { why: 'No such road.' };
  if (bondRoom(c) < Math.min(amount, 1000)) return { why: 'The charter allows no more bonds.' };
  const offer = bondTerms(state, railroad, Math.max(1000, Math.min(amount, Math.floor(bondRoom(c)))), true);
  if (!offer) return { why: 'No banking house would take the bonds on the road\'s earnings, so neither will the contractors.' };
  return { rate: Math.round((offer.rate + CONTRACTOR_BOND_SPREAD) * 10000) / 10000, construction: offer.security === 'construction' };
}

/** How a month's bill is actually paid: the paper the terms ask for, so far as the contractors will take it, and cash for the rest. */
export function contractSplit(state: RailGameState, railroad: string, terms: ContractTerms | undefined, spend: number): PaperSplit {
  // A general contractor takes nothing else, and stops when he cannot sell it (payTrack).
  if (terms?.contractor === GENERAL) return { cash: 0, bonds: 0, stock: spend, bondRate: 0, construction: false, refused: {} };
  const c = state.companies[railroad]!;
  const m = payMix(terms);
  const refused: PaperSplit['refused'] = {};
  let bonds = Math.round(spend * m.bonds);
  let bondRate = 0;
  let construction = false;
  if (bonds > 0) {
    const t = contractorBondTerms(state, railroad, bonds);
    if ('why' in t) {
      refused.bonds = t.why;
      bonds = 0;
    } else {
      bondRate = t.rate;
      construction = t.construction;
      const room = Math.floor(bondRoom(c));
      if (bonds > room) {
        refused.bonds = 'The charter allows no more bonds.';
        bonds = room;
      }
    }
  }
  let stock = Math.round(spend * m.stock);
  if (stock > 0) {
    const why = stockProblem(state, railroad);
    if (why) {
      refused.stock = why;
      stock = 0;
    } else {
      const most = Math.floor(stockLeft(state, railroad) * Math.max(1, c.price) * CONTRACTOR_STOCK_PRICE);
      if (stock > most) {
        refused.stock = 'The contractors have taken half again the road\'s shares this year, and will take no more.';
        stock = most;
      }
    }
  }
  return { cash: spend - bonds - stock, bonds, stock, bondRate, construction, refused };
}

/** Count new shares given to the contractors against the year's allowance. Mutates the company. */
export function noteStock(state: RailGameState, c: CompanyState, shares: number): void {
  const w = stockYear(state, c);
  c.paperShares = { ...w, issued: w.issued + shares };
}

/**
 * The most of a bill of `total` the contractors will take in each kind of paper, as a share of the bill:
 * the bonds the charter still allows and the shares left in this year's room. Null where there is no such limit.
 */
export function paperLimits(state: RailGameState, railroad: string, total: number): { bonds: number | null; stock: number | null } {
  const c = state.companies[railroad];
  if (!c || total <= 0) return { bonds: null, stock: null };
  const share = (dollars: number) => (dollars >= total ? null : Math.max(0, dollars / total));
  const bondQuote = contractorBondTerms(state, railroad, total);
  const bonds = 'why' in bondQuote ? 0 : share(Math.floor(bondRoom(c)));
  const stock = stockProblem(state, railroad) ? 0 : share(Math.floor(stockLeft(state, railroad) * Math.max(1, c.price) * CONTRACTOR_STOCK_PRICE));
  return { bonds, stock };
}
