import { strainPremium } from './cycle';
import { isMania } from './era';
import { marginDownTrait } from './traits';
import { sellProceeds, printTrade, worldOf, type RailGameState, type RailNews } from './railGame';
import { cur } from './money';
import { barredReason } from './street';

// Buying on margin, as on Broad Street in the sixties and seventies. You put
// up a fifth of the price and your broker lends the rest on call, against
// every share you hold. When prices fall far enough he calls for more money,
// and if you haven't got it he sells you out, which drives the price lower
// still. In a panic one man's forced sale is the next man's margin call.

/** Share of the price you put up yourself. */
export const MARGIN_DOWN = 0.2;
/** When your equity falls below this share of your shares' value, the broker calls. */
export const MARGIN_MAINT = 0.1;
/** Call money, a year. */
export const CALL_RATE = 0.07;
/** Call money when credit is tight. */
export const CRUNCH_RATE = 0.18;

export function marginLoan(state: RailGameState): number {
  return state.marginLoan ?? 0;
}

/** Market value of every share you hold. */
export function holdingsValue(state: RailGameState): number {
  return Object.entries(state.holdings).reduce((s, [id, n]) => s + n * (state.companies[id]?.price ?? 0), 0);
}

/** Your own stake in your shares, as a share of their value: 1 with no loan. */
export function marginEquity(state: RailGameState): number {
  const v = holdingsValue(state);
  return v > 0 ? (v - marginLoan(state)) / v : 1;
}

export function callRate(state: RailGameState): number {
  // Money was cheaper in London in the forties than in New York after the war.
  return state.creditCrunch > 0 ? CRUNCH_RATE : (isMania(state.scenarioId) ? 0.035 : CALL_RATE) + strainPremium(state);
}

/** Cash and loan for a margin purchase of this many shares at this cost, or a reason it can't be done. */
export function marginBuy(state: RailGameState, railroad: string, cost: number): { cash: number; loan: number } | string {
  const c = state.companies[railroad];
  if (!c) return 'No such road.';
  const barred = barredReason(state);
  if (barred) return `${barred} No broker will carry you on margin.`;
  const cash = cost * marginDownTrait(state);
  const loan = cost - cash;
  if (cash > state.cash) return `You need ${Math.round(marginDownTrait(state) * 100)}% of the price in cash.`;
  // The new shares count at what they cost, so a first purchase is exactly a fifth down.
  const value = holdingsValue(state) + cost;
  if (marginLoan(state) + loan > value * (1 - marginDownTrait(state)) + 1) return 'Your broker will lend no more until your account has more equity.';
  return { cash, loan };
}

/** Sale proceeds go first to your broker. Mutates the state; returns what reaches you. */
export function repayFromSale(state: RailGameState, proceeds: number): number {
  const loan = marginLoan(state);
  if (loan <= 0) return proceeds;
  const paid = Math.min(loan, proceeds);
  state.marginLoan = loan - paid;
  if (state.marginLoan < 1) delete state.marginLoan;
  return proceeds - paid;
}

/** Pay down the loan from cash. Mutates the state. */
export function repayMargin(state: RailGameState, amount: number): void {
  const paid = Math.max(0, Math.min(amount, state.cash, marginLoan(state)));
  state.cash -= paid;
  state.marginLoan = marginLoan(state) - paid;
  if (state.marginLoan < 1) delete state.marginLoan;
}

/** Interest on the loan, and a margin call if prices have fallen. Mutates the state. */
export function marginMonth(state: RailGameState, news: RailNews[]): void {
  const loan = marginLoan(state);
  if (loan <= 0) return;
  const interest = (loan * callRate(state)) / 12;
  if (state.cash >= interest) state.cash -= interest;
  else state.marginLoan = loan + interest;
  if (marginEquity(state) >= MARGIN_MAINT) return;

  // The call: back to a fifth of the value in equity.
  const owed = () => marginLoan(state) - holdingsValue(state) * (1 - MARGIN_DOWN);
  const fromCash = Math.min(Math.max(0, state.cash), Math.max(0, owed()));
  repayMargin(state, fromCash);
  if (owed() <= 1) {
    news.push({ kind: 'finance', text: `Your broker calls for more margin. You send him ${cur()}${Math.round(fromCash).toLocaleString('en-US')} before the market opens.` });
    return;
  }
  // Sold out: the biggest lines first, a lot at a time.
  const { network } = worldOf(state);
  const sold: string[] = [];
  for (let guard = 0; guard < 200 && owed() > 1 && marginLoan(state) > 0; guard++) {
    const entries = Object.entries(state.holdings).filter(([, n]) => n > 0);
    if (!entries.length) break;
    const [id, held] = entries.sort((a, b) => b[1] * state.companies[b[0]]!.price - a[1] * state.companies[a[0]]!.price)[0]!;
    const c = state.companies[id]!;
    const lot = Math.min(held, Math.max(100, Math.ceil(owed() / Math.max(1, c.price) / 50) * 10));
    const proceeds = sellProceeds(c, lot);
    printTrade(c, lot, 'sell');
    state.holdings[id] = held - lot;
    if (state.holdings[id] === 0) delete state.holdings[id];
    state.cash += repayFromSale(state, proceeds);
    const name = network.railroads.get(id)?.short ?? id;
    if (!sold.includes(name)) sold.push(name);
  }
  // Shares gone and still owing: the rest comes out of your cash, or stays a debt.
  if (!Object.keys(state.holdings).length && marginLoan(state) > 0) repayMargin(state, marginLoan(state));
  news.push({
    pop: 'margin',
    kind: 'finance',
    text: `Margin call. You cannot cover it${fromCash > 0 ? ` with the ${cur()}${Math.round(fromCash).toLocaleString('en-US')} you have` : ''}, and your broker sells you out of ${sold.join(', ')} at the market. The selling knocks the price down further.`,
  });
}
