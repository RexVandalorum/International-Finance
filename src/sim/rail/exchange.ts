import { fairPrice, recordDeal, type RailGameState, type RailNews } from './railGame';

// The wider market: what a man on Wall Street could buy besides railroad
// shares. Government bonds, the stocks of the telegraph, express, steamship,
// coal and mining companies, and the commodity pits, with the Gold Room first
// among them. Every instrument runs on one price engine: a value it is really
// worth, which follows a path or grows at a rate and leans on business and
// the stock market; a price that is drawn toward that value and thrown about
// by the day's noise; and a depth, which is how much can be traded before
// your own order moves the price. Adding an instrument is adding a row.
//
// The paths are rounded from the record and set down from memory: gold in
// greenbacks from the war premium to resumption in 1879, cotton and oil from
// their war prices down, wheat with the harvests. They want checking.

export type AssetKind = 'government' | 'stock' | 'commodity';

export interface Instrument {
  id: string;
  name: string;
  short: string;
  kind: AssetKind;
  /** What the price is quoted for. */
  unit: string;
  /** Units in one lot, the least that trades. */
  lot: number;
  /** Value in the scenario's first year, where no path is given. */
  base: number;
  /** Value by year, drawn straight between the years given. */
  path?: [number, number][];
  /** Yearly growth of the value where there is no path. */
  drift?: number;
  /** Income a unit a year, paid by halves in June and December. */
  income?: number;
  /** How far a month's noise throws the price, as a share of it. */
  vol: number;
  /** How far the value follows the stock market's mood (1 is all the way). */
  market?: number;
  /** How far it follows the state of business. */
  trade?: number;
  /** Lots that move the price one per cent. */
  depth: number;
  blurb: string;
  /** A company's books, for the stocks: shares out, earnings a share and bonded debt when the scenario opens, and its margin on revenue. */
  books?: { shares: number; eps: number; debt: number; margin: number };
}

export const INSTRUMENTS: Instrument[] = [
  { id: 'us-520', name: 'United States 6% Five-Twenties', short: 'US 5-20s', kind: 'government', unit: '$100 bond', lot: 10, base: 104, path: [[1865, 104], [1869, 115], [1873, 114], [1876, 118], [1880, 104]], income: 6, vol: 0.008, market: 0.1, depth: 4000, blurb: 'The war loan Jay Cooke sold to the whole North. Interest in gold; the safest paper on the Street.' },
  { id: 'us-1040', name: 'United States 5% Ten-Forties', short: 'US 10-40s', kind: 'government', unit: '$100 bond', lot: 10, base: 97, path: [[1865, 97], [1869, 106], [1873, 110], [1880, 108]], income: 5, vol: 0.008, market: 0.1, depth: 3000, blurb: 'A longer loan at a lower rate, redeemable after ten years.' },
  { id: 'consols', name: 'British 3% Consols', short: 'Consols', kind: 'government', unit: '£100 stock, in dollars', lot: 10, base: 440, path: [[1865, 440], [1870, 455], [1875, 460], [1880, 480]], income: 14.6, vol: 0.006, depth: 6000, blurb: 'The debt of England, bought through London. It moves little and pays without fail.' },
  { id: 'virginia', name: 'Virginia State 6% Bonds', short: 'Virginia 6s', kind: 'government', unit: '$100 bond', lot: 10, base: 48, path: [[1865, 48], [1868, 56], [1871, 64], [1874, 40], [1880, 32]], income: 3, vol: 0.035, market: 0.3, depth: 600, blurb: 'The debt of a beaten state, paid when it can be. Cheap, and deserves to be.' },

  { id: 'western-union', name: 'Western Union Telegraph', short: 'Western Union', kind: 'stock', unit: 'share', lot: 100, base: 62, drift: 0.035, income: 4, vol: 0.045, market: 0.9, trade: 0.4, depth: 300, blurb: 'The wires, nearly all of them after 1866. A favourite of the bears, and later of Mr. Gould.', books: { shares: 410_000, eps: 5.6, debt: 3_500_000, margin: 0.3 } },
  { id: 'pacific-mail', name: 'Pacific Mail Steamship', short: 'Pacific Mail', kind: 'stock', unit: 'share', lot: 100, base: 190, path: [[1865, 190], [1867, 140], [1869, 85], [1872, 70], [1875, 38], [1880, 45]], income: 5, vol: 0.075, market: 1.1, trade: 0.5, depth: 200, blurb: 'Steamers to Panama and on to San Francisco and the East. The Pacific railroad is coming for its trade.', books: { shares: 200_000, eps: 9, debt: 0, margin: 0.18 } },
  { id: 'adams-express', name: 'Adams Express', short: 'Adams Express', kind: 'stock', unit: 'share', lot: 100, base: 66, drift: 0.03, income: 6, vol: 0.03, market: 0.6, trade: 0.5, depth: 120, blurb: 'Parcels, money and valuables over other men\'s rails, at a fine profit.', books: { shares: 120_000, eps: 8.5, debt: 0, margin: 0.22 } },
  { id: 'delaware-hudson', name: 'Delaware and Hudson Canal', short: 'Del. & Hudson', kind: 'stock', unit: 'share', lot: 100, base: 140, path: [[1865, 140], [1870, 122], [1873, 118], [1877, 55], [1880, 85]], income: 8, vol: 0.04, market: 0.8, trade: 0.8, depth: 150, blurb: 'Anthracite from its own mines, down its own canal. It pays well while coal does.', books: { shares: 200_000, eps: 12, debt: 6_000_000, margin: 0.28 } },
  { id: 'canton', name: 'Canton Company of Baltimore', short: 'Canton', kind: 'stock', unit: 'share', lot: 100, base: 42, drift: 0.02, income: 0, vol: 0.07, market: 1.2, trade: 0.3, depth: 100, blurb: 'Wharves and vacant lots in Baltimore. It has never paid a dividend and is traded for nothing else.', books: { shares: 50_000, eps: 0.6, debt: 400_000, margin: 0.4 } },
  { id: 'quicksilver', name: 'Quicksilver Mining', short: 'Quicksilver', kind: 'stock', unit: 'share', lot: 100, base: 52, path: [[1865, 52], [1868, 25], [1872, 40], [1876, 18], [1880, 14]], income: 0, vol: 0.09, market: 1, depth: 90, blurb: 'The New Almaden mine in California. A lawsuit with a mine attached.', books: { shares: 100_000, eps: 1.2, debt: 1_000_000, margin: 0.2 } },
  { id: 'bank-commerce', name: 'National Bank of Commerce', short: 'Bank of Commerce', kind: 'stock', unit: 'share', lot: 100, base: 108, drift: 0.015, income: 8, vol: 0.02, market: 0.4, trade: 0.3, depth: 80, blurb: 'The largest bank in New York. Dull, and meant to be.', books: { shares: 100_000, eps: 11, debt: 0, margin: 0.45 } },

  { id: 'gold', name: 'Gold, in the Gold Room', short: 'Gold', kind: 'commodity', unit: '$100 in gold coin', lot: 100, base: 200, path: [[1865, 200], [1866, 141], [1867, 138], [1869, 133], [1871, 112], [1873, 114], [1876, 111], [1878, 101], [1879, 100], [1880, 100]], vol: 0.03, depth: 800, blurb: 'What a hundred dollars in coin costs in greenbacks. It rises on every Union doubt and falls as the country nears paying its notes in specie.' },
  { id: 'wheat', name: 'Wheat, No. 2 spring at Chicago', short: 'Wheat', kind: 'commodity', unit: 'bushel', lot: 5000, base: 1.4, path: [[1865, 1.4], [1867, 2.0], [1869, 1.05], [1872, 1.2], [1874, 0.95], [1877, 1.25], [1880, 1.0]], vol: 0.06, trade: 0.3, depth: 250, blurb: 'The staple of the western roads. It follows the harvest here and the hunger of Europe.' },
  { id: 'cotton', name: 'Cotton, middling uplands', short: 'Cotton', kind: 'commodity', unit: 'pound', lot: 50000, base: 0.68, path: [[1865, 0.68], [1866, 0.43], [1868, 0.25], [1870, 0.22], [1873, 0.18], [1876, 0.12], [1880, 0.115]], vol: 0.05, trade: 0.4, depth: 150, blurb: 'A hundred bales to the lot. The war price is going, and the South is planting again.' },
  { id: 'petroleum', name: 'Petroleum, crude at the wells', short: 'Petroleum', kind: 'commodity', unit: 'barrel', lot: 1000, base: 6.5, path: [[1865, 6.5], [1867, 2.4], [1869, 5.6], [1871, 4.3], [1873, 1.8], [1876, 2.5], [1878, 1.2], [1880, 0.95]], vol: 0.1, trade: 0.3, depth: 120, blurb: 'Oil Creek, in Pennsylvania. Every new field breaks the price, and one Cleveland refiner is buying the rest.' },
  { id: 'pork', name: 'Mess pork at Chicago', short: 'Pork', kind: 'commodity', unit: 'barrel', lot: 250, base: 30, path: [[1865, 30], [1867, 21], [1870, 26], [1873, 15], [1876, 19], [1879, 10], [1880, 13]], vol: 0.06, trade: 0.4, depth: 200, blurb: 'The packers\' staple and the favourite of the corner-makers in the provision pit.' },
];

export const KIND_LABEL: Record<AssetKind, string> = { government: 'Government bonds', stock: 'Other stocks', commodity: 'Commodities' };
export const KIND_ORDER: AssetKind[] = ['government', 'stock', 'commodity'];

export interface Exchange {
  prices: Record<string, number>;
  /** Month-end prices, oldest first, as far back as two years. */
  history: Record<string, number[]>;
  /** Lots you hold. */
  held: Record<string, number>;
  /** What you paid for what you hold, for the profit column. */
  cost: Record<string, number>;
  /** Weeks of this month the commodity pits have already traded. */
  week?: number;
}

/** Weeks in a month, for the commodity pits. */
export const WEEKS = 4;
/** Commodities are priced every week; everything else at the month's end. */
export const weekly = (i: Instrument) => i.kind === 'commodity';
/** The week of the month a day falls in, counting from nothing. */
export const weekOf = (day: number) => Math.min(WEEKS - 1, Math.floor((day - 1) / 7));

export function instrument(id: string): Instrument | undefined {
  return INSTRUMENTS.find((i) => i.id === id);
}

/** The year by the scenario's own clock, whatever calendar a sandbox runs on. */
function clockYear(state: RailGameState): number {
  return state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12;
}

/** What an instrument is really worth this month, before the market's mood. */
export function trueValue(state: RailGameState, i: Instrument): number {
  const y = clockYear(state);
  let v = i.base;
  if (i.path) {
    const p = i.path;
    if (y <= p[0]![0]) v = p[0]![1];
    else if (y >= p[p.length - 1]![0]) v = p[p.length - 1]![1];
    else {
      const k = p.findIndex(([year]) => year > y);
      const [y0, v0] = p[k - 1]!;
      const [y1, v1] = p[k]!;
      v = v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
    }
  } else if (i.drift) v = i.base * (1 + i.drift) ** Math.max(0, y - 1865);
  return v * (1 + (i.market ?? 0) * (state.market - 1)) * (1 + (i.trade ?? 0) * (state.economy - 1));
}

/** A number near a standard normal, fixed for this game, month and instrument, so the railroads' own dice are not disturbed. */
function chance(state: RailGameState, id: string, week = 0): number {
  let h = (state.seed ^ ((state.year * 12 + state.month) * 2654435761) ^ (week * 40503)) >>> 0;
  for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619) >>> 0;
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489917) >>> 0;
    sum += (h >>> 0) / 2 ** 32;
  }
  return (sum - 2) * Math.sqrt(3);
}

const tick = (i: Instrument, p: number) => (i.base < 10 ? Math.round(p * 1000) / 1000 : Math.round(p * 8) / 8);

/** The exchange as it stands, opened at this month's values when a game has none yet. */
export function exchangeOf(state: RailGameState): Exchange {
  if (state.exchange) return state.exchange;
  const prices: Record<string, number> = {};
  const history: Record<string, number[]> = {};
  for (const i of INSTRUMENTS) {
    prices[i.id] = tick(i, trueValue(state, i));
    history[i.id] = [prices[i.id]!];
  }
  return { prices, history, held: {}, cost: {} };
}

/** What your lots would fetch, at the quoted prices. */
export function exchangeWorth(state: RailGameState): number {
  const x = state.exchange;
  if (!x) return 0;
  let worth = 0;
  for (const [id, lots] of Object.entries(x.held)) {
    const i = instrument(id);
    if (i) worth += lots * i.lot * (x.prices[id] ?? 0);
  }
  return worth;
}

/** The price a trade of so many lots would average, after its own weight on the market. */
export function assetFill(state: RailGameState, id: string, lots: number): number {
  const i = instrument(id)!;
  const price = exchangeOf(state).prices[id] ?? i.base;
  const move = (lots / i.depth) * 0.01;
  return Math.max(price * 0.5, price * (1 + move / 2));
}

/** Why you cannot make this trade, or null. Lots above zero buy; below, sell. */
export function assetProblem(state: RailGameState, id: string, lots: number): string | null {
  const i = instrument(id);
  if (!i) return 'Nothing of that name is dealt in.';
  if (!Number.isInteger(lots) || lots === 0) return 'Name a number of lots.';
  const x = exchangeOf(state);
  if (lots < 0 && (x.held[id] ?? 0) < -lots) return 'You do not hold so many.';
  if (Math.abs(lots) > i.depth * 20) return 'The market will not take so much at once.';
  if (lots > 0 && state.cash < assetFill(state, id, lots) * lots * i.lot) return 'You do not have the cash.';
  return null;
}

/** Buy or sell on the exchange. Mutates the state; the caller checks assetProblem first. */
export function tradeAsset(state: RailGameState, id: string, lots: number, news: RailNews[]): void {
  const i = instrument(id)!;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const fill = assetFill(state, id, lots);
  const sum = fill * lots * i.lot;
  const held = x.held[id] ?? 0;
  if (lots > 0) x.cost[id] = (x.cost[id] ?? 0) + sum;
  else x.cost[id] = held > 0 ? (x.cost[id] ?? 0) * ((held + lots) / held) : 0;
  state.cash -= sum;
  recordDeal(state, { side: lots > 0 ? 'buy' : 'sell', id, qty: Math.abs(lots), amount: Math.abs(sum), exchange: true });
  x.held[id] = held + lots;
  if (x.held[id] === 0) {
    delete x.held[id];
    delete x.cost[id];
  }
  // Your order leaves its mark on the quotation.
  x.prices[id] = tick(i, x.prices[id]! * (1 + (lots / i.depth) * 0.01));
  const n = Math.abs(lots);
  news.push({ kind: 'market', text: `You ${lots > 0 ? 'buy' : 'sell'} ${n.toLocaleString('en-US')} ${n === 1 ? 'lot' : 'lots'} of ${i.short} at ${quote(i, fill)}, $${Math.round(Math.abs(sum)).toLocaleString('en-US')} in all.` });
}

/** A price as the tape prints it. */
export function quote(i: Instrument, price: number): string {
  return i.base < 10 ? `$${price.toFixed(i.base < 1 ? 3 : 2)}` : `$${price.toFixed(2)}`;
}

/** What your holding pays in a year. */
export function assetIncome(state: RailGameState): number {
  const x = state.exchange;
  if (!x) return 0;
  return Object.entries(x.held).reduce((s, [id, lots]) => s + lots * (instrument(id)?.lot ?? 0) * (instrument(id)?.income ?? 0), 0);
}

/** Dated shocks, when history is on its own calendar. */
const SHOCKS: { year: number; month: number; id?: string; kind?: AssetKind; by: number; text: string }[] = [
  { year: 1869, month: 9, id: 'gold', by: 0.2, text: 'Gold is run up to 162 in the Gold Room on Friday the 24th. The Treasury sells four millions at noon and the price breaks thirty points in a quarter of an hour.' },
  { year: 1869, month: 10, id: 'gold', by: -0.17, text: 'The gold corner is over. Half of Broad Street cannot say what it owes.' },
  { year: 1873, month: 9, kind: 'stock', by: -0.2, text: 'With Jay Cooke and Company closed, everything on the list is offered and nothing is bid.' },
  { year: 1873, month: 9, id: 'us-520', by: -0.04, text: 'Even governments are sold to raise money.' },
  { year: 1879, month: 1, id: 'gold', by: 0, text: 'The Treasury pays its notes in coin. Gold stands at par and the Gold Room has nothing left to deal in.' },
];

/** One week's trading in the commodity pits: a quarter of a month's pull toward value, and half its noise. */
function weekStep(state: RailGameState, x: Exchange, i: Instrument, week: number): number {
  const value = trueValue(state, i);
  const p = x.prices[i.id] ?? value;
  const wild = state.sandbox?.volatility ?? 1;
  return Math.max(i.base * 0.02, tick(i, p + 0.085 * (value - p) + p * (i.vol / 2) * wild * chance(state, i.id, week + 1)));
}

/** How far a railroad share moves toward its fair price in a week's trading. */
export const RAIL_WEEK_PULL = 0.07;

/** Bring the pits up to a week of the month (0 to 3). Mutates the state; does nothing if they are there already. */
export function exchangeWeek(state: RailGameState, week: number): void {
  const done = state.exchange?.week ?? 0;
  if (week <= done) return;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  for (let w = done; w < Math.min(week, WEEKS - 1); w++) {
    for (const i of INSTRUMENTS) if (weekly(i)) x.prices[i.id] = weekStep(state, x, i, w);
    // Railroad shares trade through the month too; the month's close still sets the chart.
    for (const [id, c] of Object.entries(state.companies)) {
      const p = c.price + RAIL_WEEK_PULL * (fairPrice(c, state.market) - c.price) + c.price * 0.0125 * (state.sandbox?.volatility ?? 1) * chance(state, `rr-${id}`, w + 1);
      c.price = Math.max(2, Math.round(p * 8) / 8);
    }
  }
  x.week = Math.min(week, WEEKS - 1);
}

/** A month on the exchange: prices move, shocks land, and in June and December the coupons and dividends are paid. Mutates the state. */
export function exchangeMonth(state: RailGameState, news: RailNews[]): void {
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const wild = state.sandbox?.volatility ?? 1;
  const history = (!state.sandbox || state.sandbox.history) && !(state.sandbox?.shift ?? 0);
  for (const i of INSTRUMENTS) if (weekly(i)) for (let w = x.week ?? 0; w < WEEKS - 1; w++) x.prices[i.id] = weekStep(state, x, i, w);
  x.week = 0;
  for (const i of INSTRUMENTS) {
    const value = trueValue(state, i);
    const p = x.prices[i.id] ?? value;
    let next = weekly(i) ? weekStep(state, x, i, WEEKS - 1) : p + 0.3 * (value - p) + p * i.vol * wild * chance(state, i.id);
    if (history) for (const s of SHOCKS) {
      if (s.year !== state.year || s.month !== state.month || (s.id ? s.id !== i.id : s.kind !== i.kind)) continue;
      next *= 1 + s.by;
      if (s.id || i.id === INSTRUMENTS.find((k) => k.kind === s.kind)!.id) news.push({ kind: 'market', text: s.text });
    }
    x.prices[i.id] = Math.max(i.base * 0.02, tick(i, next));
    const h = [...(x.history[i.id] ?? []), x.prices[i.id]!];
    x.history[i.id] = h.slice(-25);
  }
  if (state.month === 6 || state.month === 12) {
    const paid = assetIncome(state) / 2;
    if (paid > 0) {
      state.cash += paid;
      news.push({ kind: 'dividend', text: `Coupons and dividends on what you hold outside the railroads come to $${Math.round(paid).toLocaleString('en-US')} this half year.` });
    }
  }
}

/** What the papers print about an instrument: the company's books for a stock, and the month's dealings for all. */
export interface Fundamentals {
  /** Gross receipts a year, for a stock. */
  revenue?: number;
  /** Earnings a share in the last year. */
  eps?: number;
  /** Price over earnings, where there are earnings. */
  pe?: number;
  /** Bonded debt. */
  debt?: number;
  /** Shares out times the price. */
  cap?: number;
  /** Units dealt in this month on the Street, the whole market's and not only yours. */
  volume: number;
}

export function fundamentals(state: RailGameState, i: Instrument): Fundamentals {
  const x = exchangeOf(state);
  const price = x.prices[i.id] ?? i.base;
  const h = x.history[i.id] ?? [];
  const prev = h.length > 1 ? h[h.length - 2]! : price;
  const change = prev > 0 ? Math.abs(price / prev - 1) : 0;
  // A month's dealing runs to a few times the depth, and more when the price is moving.
  const volume = Math.round(i.depth * i.lot * 4 * (1 + change * 15) * Math.exp(0.25 * chance(state, `vol-${i.id}`)));
  if (!i.books) return { volume };
  // Earnings follow what the company is worth.
  const eps = i.books.eps * (trueValue(state, i) / i.base);
  const revenue = (eps * i.books.shares) / i.books.margin;
  return { volume, eps, revenue, pe: eps > 0.05 ? price / eps : undefined, debt: i.books.debt, cap: price * i.books.shares };
}

/** What one lot is, in words. */
export function lotWords(i: Instrument): string {
  const n = i.lot.toLocaleString('en-US');
  if (i.kind === 'government') return `${n} bonds`;
  if (i.id === 'gold') return `$${(i.lot * 100).toLocaleString('en-US')} in coin`;
  return `${n} ${i.unit}s`;
}
