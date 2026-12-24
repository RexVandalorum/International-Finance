import { sellAssets } from './legal';
import { LOAN_STEP, loanProblem, loanRoom as loanRoomOf, takeLoan } from './loans';
import { repayFromSale } from './margin';
import { saleLots, sellLot, upkeep } from './personal';
import { printTrade, sellProceeds, worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { companySoldWith, saleProceeds as worksSale, sellProblem, worksOf, type Works } from './industry';
import { hasCompanies } from './worksCompany';
import { firmAt, firmHoldings, firmProceeds, firmShortEquity, tradeFirm } from './firmMarket';
import { shortEquity } from './street';

// When the household bills come due and there is no cash for them. Your
// banker first advances a year's expenses on your note, if he will lend. If
// he will not, you must choose what to sell, and the town watches you do it:
// a house on the market costs you standing, and shares sold to pay the
// butcher tell the Street you are pressed. Leave the bills a month and the
// tradesmen go to law and sell you up themselves.

export interface Shortfall {
  /** The month's bills left unpaid. */
  due: number;
  /** A year's household expenses, the sum worth raising. */
  year: number;
}

/** What selling shares to pay the household knocks off their price, over the sale itself. */
export const PRESSED_PRICE = 0.03;
/** Standing lost when the tradesmen have to sue. */
export const SUED_STANDING = 5;

const money = (n: number) => `${coin(n)}`;

/** Whether you own anything that would fetch money. */
export function saleable(state: RailGameState): boolean {
  const p = state.personal;
  return Object.entries(state.holdings).some(([id, n]) => n > 0 && state.companies[id]) || firmHoldings(state) > 0 || (!!p && saleLots(state).length > 0);
}

/** Before the household's month: find the money, or put the question to you. Mutates the state. */
export function meetHousehold(state: RailGameState, news: RailNews[]): void {
  const p = state.personal;
  if (!p || state.finished) return;
  const bill = upkeep(state);
  if (state.shortfall) {
    // You let the bills lie a month. The tradesmen sue, and the sheriff sells what he finds.
    const owed = state.shortfall.due + bill;
    const sold = state.cash < owed ? sellAssets(state, owed) : [];
    state.cash -= state.shortfall.due;
    delete state.shortfall;
    p.standing = Math.max(0, p.standing - SUED_STANDING);
    news.push({ kind: 'personal', text: `Your tradesmen, a month unpaid, go to law.${sold.length ? ` The sheriff sells ${sold.join(', ')} to satisfy them.` : ''} It is in every paper.` });
    return;
  }
  if (bill <= 0 || state.cash >= bill) return;
  const year = Math.ceil((bill * 12) / LOAN_STEP) * LOAN_STEP;
  if (!loanProblem(state, year)) {
    takeLoan(state, year);
    news.push({ kind: 'personal', text: `Short of ready money for the household, you sign a note at your banker's for ${money(year)}, a year's expenses.` });
    return;
  }
  // Nothing to sell: the bills simply run up, as they always did.
  if (!saleable(state)) return;
  state.shortfall = { due: bill, year: bill * 12 };
  news.push({ kind: 'personal', text: `The household bills come to ${money(bill)} and you have not the cash. Your banker will not lend a year's expenses on what you own. Something must be sold.` });
}

export interface Sale {
  /** Possessions by kind, paintings as 'art:mill'. */
  items?: string[];
  shares?: Record<string, number>;
}

/** What a sale would bring in, before it is made. */
export function saleProceeds(state: RailGameState, sale: Sale): number {
  let got = 0;
  const lots = saleLots(state);
  for (const key of new Set(sale.items ?? [])) got += lots.find((l) => l.key === key)?.value ?? 0;
  for (const [id, n] of Object.entries(sale.shares ?? {})) {
    const c = state.companies[id];
    const lot = Math.min(Math.floor(n), state.holdings[id] ?? 0);
    if (c && lot > 0) got += sellProceeds(c, lot);
    const f = c ? undefined : firmAt(state, id)?.f;
    if (f?.quote && Math.min(Math.floor(n), f.mine ?? 0) > 0) got += firmProceeds(state, f, Math.min(Math.floor(n), f.mine!));
  }
  return got;
}

export function coverProblem(state: RailGameState, sale: Sale): string | null {
  const s = state.shortfall;
  if (!s) return 'No bills are waiting.';
  if (sale.items && new Set(sale.items).size !== sale.items.length) return 'A possession can be sold only once.';
  if (sale.shares && !Object.values(sale.shares).every(n => Number.isSafeInteger(n) && n >= 0)) return 'Name whole, nonnegative share quantities.';
  if (state.cash + saleProceeds(state, sale) < s.due) return `That would not meet the ${money(s.due)} that is due.`;
  return null;
}

/** Sell what you chose and pay the bills. Mutates the state; the caller checks coverProblem first. */
export function coverShortfall(state: RailGameState, sale: Sale, news: RailNews[]): void {
  const s = state.shortfall!;
  const p = state.personal;
  const { network } = worldOf(state);
  const goods: string[] = [];
  for (const key of sale.items ?? []) {
    const lot = saleLots(state).find((l) => l.key === key);
    if (!lot) continue;
    sellLot(state, key);
    goods.push(key.startsWith('art:') ? lot.label : lot.label.replace(/^(A|An) /, 'the ').toLowerCase());
  }
  const roads: string[] = [];
  for (const [id, n] of Object.entries(sale.shares ?? {})) {
    const c = state.companies[id];
    const firm = c ? undefined : firmAt(state, id)?.f;
    if (firm?.quote) {
      if (tradeFirm(state, id, 'sell', Math.min(Math.floor(n), firm.mine ?? 0)) > 0) {
        firm.quote.price = Math.max(0.5, Math.round(firm.quote.price * (1 - PRESSED_PRICE) * 8) / 8);
        roads.push(firm.name);
      }
      continue;
    }
    const held = state.holdings[id] ?? 0;
    const lot = Math.min(Math.floor(n), held);
    if (!c || lot <= 0) continue;
    state.cash += repayFromSale(state, sellProceeds(c, lot));
    // The Street knows why you are selling, and marks the shares down for it.
    printTrade(c, lot, 'sell');
    c.price = Math.max(2, Math.round(c.price * (1 - PRESSED_PRICE) * 8) / 8);
    state.holdings[id] = held - lot;
    if (state.holdings[id] === 0) delete state.holdings[id];
    roads.push(network.railroads.get(id)?.short ?? id);
  }
  state.cash -= s.due;
  delete state.shortfall;
  if (goods.length) news.push({ kind: 'personal', text: `To meet the household bills you sell ${goods.join(', ')}. Society notices, and says so.` });
  if (roads.length) {
    if (p) p.standing = Math.max(0, p.standing - 1);
    news.push({ kind: 'market', text: `The Street hears you are selling ${roads.join(', ')} shares to pay your household bills. Investors mark them down, and your rivals take note that you are pressed.` });
  }
}

// Your own cash is never left below nothing while you own something that
// would fetch money. When it falls below, your banker writes: sell something
// or sign a note, and nothing else is done until you are square. If there is
// nothing left to sell and he will not lend, you are ruined, and the game ends.

/** Whether your own cash is overdrawn. */
export function overdrawn(state: Pick<RailGameState, 'cash' | 'finished'>): boolean {
  return !state.finished && state.cash < -0.5;
}

/** The short positions that would put money back in your hand if you bought them in now. */
export function closableShorts(state: RailGameState): string[] {
  const x = state.exchange;
  return Object.keys(x?.short ?? {}).filter((id) => shortEquity(x!, id) > 0.5);
}

/** The same in industrial shares, by firmKey. */
export function closableFirmShorts(state: RailGameState): string[] {
  return Object.keys(state.firmShorts ?? {}).filter((key) => firmShortEquity(state, key) > 0.5);
}

/** Works of your companies that would bring you money if they were sold, on maps where works are companies. */
export function saleableWorks(state: RailGameState): Works[] {
  if (!hasCompanies(state.scenarioId)) return [];
  return worksOf(state).filter((w) => companySoldWith(state, w) && !sellProblem(state, w.id) && worksSale(state, w) > 0);
}

/** Whether you own anything at all that would fetch money: shares, possessions, holdings on the Exchange, or shorts the broker holds money against. */
export function anyAssets(state: RailGameState): boolean {
  return saleable(state) || Object.values(state.exchange?.held ?? {}).some((n) => n > 0) || closableShorts(state).length > 0 || closableFirmShorts(state).length > 0 || saleableWorks(state).length > 0;
}

/** What the banker would lend toward the overdraft, in his steps; 0 if nothing. */
export function overdraftLoan(state: RailGameState): number {
  if (!overdrawn(state)) return 0;
  const want = Math.ceil(-state.cash / LOAN_STEP) * LOAN_STEP;
  for (const n of [want, Math.floor(loanRoomOf(state) / LOAN_STEP) * LOAN_STEP]) if (n >= LOAN_STEP && !loanProblem(state, n)) return n;
  return 0;
}

/** Overdrawn with nothing to sell and no banker to lend: the end. Mutates the state. */
export function checkRuin(state: RailGameState, news: RailNews[]): void {
  if (!overdrawn(state) || anyAssets(state) || overdraftLoan(state) > 0) return;
  state.ruined = true;
  state.finished = true;
  news.push({ kind: 'personal', text: `Your account is overdrawn by ${money(-state.cash)}. You have nothing left to sell, and your banker will lend no more. Your creditors meet, and you are declared a bankrupt.` });
}
