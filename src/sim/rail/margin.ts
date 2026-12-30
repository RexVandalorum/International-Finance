import { baronFlag } from './baronFx';
import { missPayment } from './backgrounds';
import { housesSaid, scarcePremium } from './bankBooks';
import { strainPremium } from './cycle';
import { inNation } from './era';
import { creditFollowsEarnings, tightness } from './credit';
import { marginDownTrait } from './traits';
import { sellProceeds, printTrade, worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { barredReason } from './street';
import { firmHoldings, listedFirms, tradeFirm } from './firmMarket';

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

/** What brokers add to the share of the price they want down when money is tightest. */
const TIGHT_DOWN = 0.15;
/** What they add to the equity below which they call. */
const TIGHT_MAINT = 0.05;

/** How far brokers have drawn in, 0 to 1, where credit follows railroad earnings. 0 elsewhere. */
function drawnIn(state: RailGameState): number {
  return creditFollowsEarnings(state) ? Math.max(0, Math.min(1, (tightness(state) - 0.25) / 0.55)) : 0;
}

const percentSaid = (x: number) => `${Math.round(x * 100)}%`;
const percent = (x: number) => Math.round(x * 100) / 100;

/** What brokers want down today over their usual share. */
export const tightDown = (state: RailGameState): number => percent(TIGHT_DOWN * drawnIn(state));

/** Share of the price you put up yourself when buying on margin today. */
export function marginDown(state: RailGameState): number {
  return marginDownTrait(state) + tightDown(state);
}

/** The equity, as a share of your holdings, below which your broker calls for more today. */
export function marginMaint(state: RailGameState): number {
  return MARGIN_MAINT + percent(TIGHT_MAINT * drawnIn(state));
}

export function marginLoan(state: RailGameState): number {
  return state.marginLoan ?? 0;
}

/** Market value of every share you hold. */
export function holdingsValue(state: RailGameState): number {
  return Object.entries(state.holdings).reduce((s, [id, n]) => s + n * (state.companies[id]?.price ?? 0), 0);
}

/** Everything your broker counts against the loan: your railroad shares, and the industrial shares the Exchange lists. */
export function pledged(state: RailGameState): number {
  return holdingsValue(state) + firmHoldings(state);
}

/** Your own stake in your shares, as a share of their value: 1 with no loan. */
export function marginEquity(state: RailGameState): number {
  const v = pledged(state);
  return v > 0 ? (v - marginLoan(state)) / v : 1;
}

export function callRate(state: RailGameState): number {
  // Money was cheaper in London in the forties than in New York after the war.
  return (state.creditCrunch > 0 ? CRUNCH_RATE : inNation(state.scenarioId, CALL_RATE, 0.035, 0.045, 0.1) + strainPremium(state)) + scarcePremium(state);
}

/** Cash and loan for a margin purchase of this many shares at this cost, or a reason it can't be done. */
export function marginBuy(state: RailGameState, railroad: string, cost: number): { cash: number; loan: number } | string {
  return state.companies[railroad] ? marginTerms(state, cost) : 'No such road.';
}

/** Cash and loan for any listed shares at this cost, or a reason it can't be done. */
export function marginTerms(state: RailGameState, cost: number): { cash: number; loan: number } | string {
  const barred = barredReason(state);
  if (barred) return `${barred} No broker will carry you on margin.`;
  const cash = cost * marginDown(state);
  const loan = cost - cash;
  if (cash > state.cash) return `You need ${Math.round(marginDown(state) * 100)}% of the price in cash.`;
  // The new shares count at what they cost, so a first purchase is exactly a fifth down.
  const value = pledged(state) + cost;
  if (marginLoan(state) + loan > value * (1 - marginDown(state)) + 1) return 'Your broker will lend no more until your account has more equity.';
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

/** What the next lender will want paid down at the month's end, where the house that lent you has shut. */
export function pressedFor(state: RailGameState): number {
  return state.marginPressed ? Math.max(0, marginLoan(state) - pledged(state) * (1 - (MARGIN_DOWN + marginDown(state) - marginDownTrait(state)))) : 0;
}

/** Interest on the loan, and a margin call if prices have fallen. Mutates the state. */
export function marginMonth(state: RailGameState, news: RailNews[]): void {
  const loan = marginLoan(state);
  // The house that had lent it has shut, and the next one wants the full margin.
  const pressed = state.marginPressed;
  delete state.marginPressed;
  if (loan <= 0) return;
  const interest = (loan * callRate(state)) / 12;
  if (state.cash >= interest) state.cash -= interest;
  else state.marginLoan = loan + interest;
  if (!pressed && marginEquity(state) >= marginMaint(state)) return;

  // The call: back to a fifth of the value in equity.
  const restored = MARGIN_DOWN + marginDown(state) - marginDownTrait(state);
  const owed = () => marginLoan(state) - pledged(state) * (1 - restored);
  const fromCash = Math.min(Math.max(0, state.cash), Math.max(0, owed()));
  repayMargin(state, fromCash);
  if (pressed && fromCash <= 0 && owed() <= 1) {
    news.push({ kind: 'finance', text: `Your broker has moved your loan from ${housesSaid([pressed])} to another house on the same terms.` });
    return;
  }
  if (owed() <= 1) {
    news.push({ kind: 'finance', text: pressed ? `Another house takes over what ${housesSaid([pressed])} had lent you, but wants ${percentSaid(restored)} down. You send your broker ${coin(fromCash)}.` : `Your broker calls for more margin. You send him ${coin(fromCash)} before the market opens.` });
    return;
  }
  // Your backers hear of it, if they are the kind to count it.
  if (state.backers && baronFlag(state, 'marginCallMisses')) {
    news.push({ kind: 'personal', text: 'Your broker sells you out, and the backers hear of it the same afternoon. They count it as a missed payment.' });
    missPayment(state, news, 'A margin call you could not meet is the second payment the backers have seen missed.');
  }
  // Sold out: the biggest lines first, a lot at a time.
  const { network } = worldOf(state);
  const sold: string[] = [];
  for (let guard = 0; guard < 200 && owed() > 1 && marginLoan(state) > 0; guard++) {
    const entries = Object.entries(state.holdings).filter(([, n]) => n > 0);
    const firm = listedFirms(state).filter((e) => (e.f.mine ?? 0) > 0).sort((a, b) => b.f.mine! * b.f.quote!.price - a.f.mine! * a.f.quote!.price)[0];
    if (!entries.length && !firm) break;
    const topRoad = Math.max(0, ...entries.map(([id, n]) => n * state.companies[id]!.price));
    if (firm && firm.f.mine! * firm.f.quote!.price > topRoad) {
      const { f, key } = firm;
      const lot = Math.min(f.mine!, Math.max(20, Math.ceil(owed() / Math.max(1, f.quote!.price) / 50) * 10));
      tradeFirm(state, key, 'sell', lot);
      if (!sold.includes(f.name)) sold.push(f.name);
      continue;
    }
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
  if (!Object.keys(state.holdings).length && firmHoldings(state) <= 0 && marginLoan(state) > 0) repayMargin(state, marginLoan(state));
  news.push({
    pop: 'margin',
    kind: 'finance',
    text: `Margin call. You cannot cover it${fromCash > 0 ? ` with the ${coin(fromCash)} you have` : ''}, and your broker sells you out of ${sold.join(', ')} at the market. The selling knocks the price down further.`,
  });
}
