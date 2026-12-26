import { calendarNow, monthAt } from './datedHistory';
import { exchangeOf, instrumentsOf } from './exchange';
import { coin } from './money';
import { CONGRESS } from './politics';
import type { RailGameState, RailNews } from './railGame';

// The war loans. A hundred and fifty million yen were wanted for China in 1894
// and a great deal more for Russia ten years later, and a man of property was
// called on for his part by a minister with a list. The bonds could be had on
// the Exchange for less the same week. Who had paid the full price for them,
// and how much of it, was known in the Diet for some time.

export type LoanId = 'china' | 'russia';

export interface WarLoan {
  id: LoanId;
  /** The last month the minister's book is open to you. */
  until: number;
}

interface LoanTerms { at: readonly [number, number]; bond: string; price: number; text: string }

export const LOANS: Record<LoanId, LoanTerms> = {
  china: { at: [1894, 9], bond: 'jp-war-1894', price: 100, text: 'Count Matsukata has asked the men of property to dinner. There is a war with China to be paid for, and a book on a table by the door. The bonds pay five percent and are asked for at par. Your name is already written at the head of a page.' },
  russia: { at: [1904, 3], bond: 'jp-exchequer', price: 95, text: 'The Finance Minister receives the bankers and the railroad presidents standing up. The war with Russia will cost more than the country has. The Exchequer bonds pay five percent, and the book is open at ninety-five. He would like it to close at three times what he has asked for.' },
};

/** What you may put your name to, in face. */
export const SUBSCRIPTIONS = [5_000, 25_000, 100_000] as const;
/** How much warmer the Diet is for each, and what it does for your standing. */
export const LOAN_MOOD: readonly number[] = [0.05, 0.12, 0.2];
const LOAN_STANDING: readonly number[] = [1, 2, 4];

/** The minister's book, if it is open to you. */
export const loanOpen = (state: RailGameState): WarLoan | undefined => state.japan?.loan;

export function subscribeProblem(state: RailGameState, face: number): string | null {
  const l = loanOpen(state);
  if (!l || state.finished) return 'The book is closed.';
  if (!(SUBSCRIPTIONS as readonly number[]).includes(face)) return 'The minister has no line for that.';
  if (state.cash < (face * LOANS[l.id].price) / 100) return 'You do not have the cash.';
  return null;
}

/** Put your name down. The caller checks subscribeProblem. Mutates the state. */
export function subscribeWar(state: RailGameState, face: number, news: RailNews[]): void {
  const l = state.japan!.loan!;
  const terms = LOANS[l.id];
  const k = (SUBSCRIPTIONS as readonly number[]).indexOf(face);
  const i = instrumentsOf(state).find((x) => x.id === terms.bond)!;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const paid = Math.round((face * terms.price) / 100);
  state.cash -= paid;
  x.held[i.id] = (x.held[i.id] ?? 0) + face / 100 / i.lot;
  x.cost[i.id] = (x.cost[i.id] ?? 0) + paid;
  delete state.japan!.loan;
  const diet = state.legislatures?.[CONGRESS];
  if (diet) diet.mood = Math.min(1, diet.mood + LOAN_MOOD[k]!);
  if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + LOAN_STANDING[k]!);
  news.push({ kind: 'finance', text: `You put your name down for ${coin(face)} of the war loan. ${k === 2 ? 'The Nichinichi prints it on the front page, between an admiral and a brewer.' : k === 1 ? 'The minister bows a little lower than he did when you came in.' : 'The secretary blots it and turns the page.'}` });
}

/** Open the book on its month, and close it again. Mutates the state. */
export function loansMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan!;
  const now = calendarNow(state);
  if (g.loan && now > g.loan.until) delete g.loan;
  for (const [id, l] of Object.entries(LOANS) as [LoanId, LoanTerms][]) {
    const k = `loan-${id}`;
    if (g.done.includes(k) || now < monthAt(...l.at)) continue;
    g.done.push(k);
    if (now > monthAt(...l.at) + 2) continue;
    g.loan = { id, until: now + 2 };
    news.push({ pop: 'warLoan', kind: 'finance', text: l.text });
  }
}
