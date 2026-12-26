import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isInterest } from './era';
import { interestOf } from './interest';
import { coin } from './money';
import { railNetWorth, type RailGameState, type RailNews } from './railGame';

// November 1890. Baring Brothers had lent to the Argentine until it had
// nothing left to lend. The Governor of the Bank of England went round the
// City with a sheet of paper, and by the Saturday the great houses had put
// their names to seventeen millions. The names were never called on. If you
// are worth it, he comes to you.

export interface GuaranteeBooks {
  /** The month the paper goes back to the Bank. */
  until?: number;
  /** What you stand for, while Barings is wound up. */
  sum?: number;
  released?: boolean;
}

export const BARINGS = monthAt(1890, 11);
const RELEASE = monthAt(1894, 11);
export const PLEDGES = [50_000, 200_000, 500_000] as const;
/** What a man must be worth to be asked, and for how much of it he may sign. */
export const ASKED_WORTH = 500_000;
const PART = 0.25;
/** What the City thinks of a man who signed. */
export const SIGNED_NOTORIETY = 6;
export const SIGNED_RATE = 0.01;

export const guaranteeOpen = (state: RailGameState): boolean => (state.interest?.guarantee?.until ?? 0) >= calendarNow(state);
export const pledgedToBank = (state: Pick<RailGameState, 'interest'>): number => state.interest?.guarantee?.sum ?? 0;
/** What signing takes off the interest your banker asks, from then on. */
export const signedRate = (state: Pick<RailGameState, 'interest'>): number => (state.interest?.guarantee?.sum || state.interest?.guarantee?.released ? SIGNED_RATE : 0);

export function guaranteeProblem(state: RailGameState, sum: number): string | null {
  if (!guaranteeOpen(state) || state.finished) return 'The paper has gone back to the Bank.';
  if (sum === 0) return null;
  if (!(PLEDGES as readonly number[]).includes(sum)) return 'Name a sum.';
  return sum > railNetWorth(state) * PART ? 'The Governor does not think you are good for it.' : null;
}

/** Sign, or do not. The caller checks guaranteeProblem. Mutates the state. */
export function answerGuarantee(state: RailGameState, sum: number, news: RailNews[]): void {
  const g = interestOf(state);
  if (sum === 0) {
    delete g.guarantee;
    news.push({ kind: 'finance', text: 'You do not see your way to it. Mr. Lidderdale puts the paper back in his pocket, says that he quite understands, and goes out to his cab. It will not be mentioned again, by anybody, to your face.' });
    state.notoriety = Math.min(100, state.notoriety + 2);
    return;
  }
  g.guarantee = { sum };
  state.notoriety = Math.max(0, state.notoriety - SIGNED_NOTORIETY);
  news.push({ kind: 'finance', text: `You put your name down for ${coin(sum)}, between a bank that is two hundred years old and one that wishes it had said more. By Saturday there are seventeen millions on the paper, and the public learns that there was nearly a panic from being told that there will not be one.` });
}

/** Mutates the state. */
export function guaranteeMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId) || !historyOn(state)) return;
  const g = interestOf(state);
  const now = calendarNow(state);
  if (now === BARINGS && !g.done.includes('barings')) {
    g.done.push('barings');
    if (railNetWorth(state) >= ASKED_WORTH) {
      g.guarantee = { until: now + 1 };
      news.push({ pop: 'guarantee', kind: 'finance', text: 'Mr. Lidderdale, the Governor of the Bank of England, is in your hall with his hat on. Barings cannot meet its bills. It has twenty-one millions out, and most of it is in the drains of Buenos Ayres. He has until Saturday to find names for whatever it may be short of when it is wound up, and he would like yours.' });
    }
  }
  if (g.guarantee?.until !== undefined && g.guarantee.until <= now) delete g.guarantee;
  if (g.guarantee?.sum && now >= RELEASE) {
    news.push({ kind: 'finance', text: `Barings is wound up, and every creditor has had twenty shillings in the pound. The guarantors are let off. Your ${coin(g.guarantee.sum)} was never asked for, and your banker has got into the way of standing up when you come in.` });
    g.guarantee = { released: true };
  }
}
