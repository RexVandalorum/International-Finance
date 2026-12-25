import { priced } from './prices';
import { agentName, agentSalary, agentSpec, payOrder, type AgentKind } from './agents';
import { BOSS_ORDER, BOSSES } from './bossData';
import { bossPrice } from './bosses';
import { inNation } from './era';
import { guardsMonthly } from './legal';
import { LOAN_STEP, loanProblem } from './loans';
import { budgetMonthly, hired } from './lobbyist';
import { coin } from './money';
import type { RailGameState, RailNews } from './railGame';
import { overdrawn } from './shortfall';

// Your banker watches your own account. When the cash in it will not meet
// the month's wages of the men you keep (the lobbyist, your press man,
// detective, wire man and attorney, the guards, and any bosses on retainer)
// he writes before the settlement, while there is still time to sell
// something. A man who goes unpaid leaves your service.

/** One man's (or the guards') wages at the month's end, in the order they are paid. */
export type WagePost = AgentKind | 'lobby' | 'guards' | 'boss';

export interface WageBill {
  /** Where he works: an agent's post, 'lobby', 'guards', or 'boss'. */
  post: WagePost;
  name: string;
  amount: number;
  /** Your cash will not reach him on the banker's reckoning. */
  unpaid: boolean;
}

export interface WageForecast {
  bills: WageBill[];
  /** All the wages due this month. */
  due: number;
  /** Cash still to find before every man is paid; 0 once he is. */
  gap: number;
}

/** The banker's letter, made at the settlement for the month to come. */
export interface WageWarning {
  /** The turn it was made in: worthHistory.length after the settlement. */
  turn: number;
}

/** The wages due at the month's end, in the order the settlement pays them, and who would go without as your cash stands. */
export function wageForecast(state: RailGameState): WageForecast {
  const raw: Omit<WageBill, 'unpaid'>[] = [];
  const mine = state.bosses?.mine ?? {};
  for (const id of BOSS_ORDER) if (mine[id] && BOSSES[id]) raw.push({ post: 'boss', name: BOSSES[id]!.name, amount: bossPrice(state, id) });
  const l = hired(state);
  if (l) raw.push({ post: 'lobby', name: l.name, amount: priced(state, l.salary) });
  for (const kind of payOrder(state)) {
    const id = state.agents?.[kind];
    const spec = id ? agentSpec(kind, id) : undefined;
    if (spec) raw.push({ post: kind, name: agentName(state, spec), amount: agentSalary(state, spec) });
  }
  if (state.legal?.guards) raw.push({ post: 'guards', name: 'Your guards', amount: guardsMonthly(state) });
  let cash = state.cash;
  const bills: WageBill[] = raw.map((b) => {
    if (cash < b.amount) return { ...b, unpaid: true };
    cash -= b.amount;
    // The lobbyist's budget comes out with his salary when there is cash for both; without it he still works.
    if (b.post === 'lobby') cash -= Math.min(cash, budgetMonthly(state));
    return { ...b, unpaid: false };
  });
  const due = raw.reduce((s, b) => s + b.amount, 0);
  const gap = bills.some((b) => b.unpaid) ? Math.max(0, Math.round(due - state.cash)) : 0;
  return { bills, due, gap };
}

/** The banker's name, as he signs his letters. */
export function bankerName(state: Pick<RailGameState, 'scenarioId'>): string {
  return inNation(state.scenarioId, 'Your banker', 'Coutts and Company', 'Your banker', 'Your banker');
}

/** A note at the banker's big enough to meet the wages, if he will lend it; else 0. */
export function wageNote(state: RailGameState, gap: number): number {
  if (gap <= 0) return 0;
  const n = Math.ceil(gap / LOAN_STEP) * LOAN_STEP;
  return loanProblem(state, n) ? 0 : n;
}

/**
 * At the end of a month's settlement, once the calendar has moved on: if your cash will not meet next month's
 * wages, the banker warns you. Mutates the state.
 */
export function watchWages(state: RailGameState, news: RailNews[]): void {
  delete state.wageWarning;
  if (state.finished || overdrawn(state) || state.shortfall) return;
  const f = wageForecast(state);
  if (f.gap <= 0) return;
  state.wageWarning = { turn: state.worthHistory.length + 1 };
  const banker = bankerName(state);
  const who = f.bills.filter((b) => b.unpaid).map((b) => b.name.replace(/^(A|The) /, (m) => m.toLowerCase()));
  news.push({ kind: 'personal', text: `${banker} writes that your account will not meet the wages of ${list(who)} at the month's end. ${coin(f.gap)} more is wanted.` });
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** The banker's warning, if it still wants an answer this turn: made at the settlement just past, and the men still short. */
export function liveWageWarning(state: RailGameState): WageWarning | undefined {
  const w = state.wageWarning;
  if (!w || state.finished || w.turn !== state.worthHistory.length || overdrawn(state)) return undefined;
  return w;
}
