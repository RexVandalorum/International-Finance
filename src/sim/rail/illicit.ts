import type { RailGameState } from './railGame';

// What you pocketed from schemes the law would frown on, month by month, so the
// report can set it on a line of its own. The money is already in your cash;
// this is only the tally.

export type IllicitId = 'ring' | 'rebates' | 'milking' | 'pools' | 'corners' | 'endorsed' | 'convicts';

export const ILLICIT_LABEL: Record<IllicitId, string> = {
  ring: 'Construction ring',
  rebates: 'Secret rebates to your works',
  milking: 'Milking your roads',
  pools: 'Pool profits',
  corners: 'Corners squeezed',
  endorsed: 'Your cut of endorsed bonds',
  convicts: 'Leased convicts',
};

export interface IllicitMonth {
  year: number;
  month: number;
  lines: Partial<Record<IllicitId, number>>;
}

/** Enough months for a yearly report. */
const KEEP = 14;

/** Book what a scheme put in your pocket this month. Mutates the state. */
export function noteIllicit(state: RailGameState, id: IllicitId, amount: number): void {
  if (!(amount > 0.5)) return;
  const book = (state.illicitBook ??= []);
  let m = book.at(-1);
  if (!m || m.year !== state.year || m.month !== state.month) {
    m = { year: state.year, month: state.month, lines: {} };
    book.push(m);
    if (book.length > KEEP) book.splice(0, book.length - KEEP);
  }
  m.lines[id] = (m.lines[id] ?? 0) + amount;
}

/** Each scheme's take since a month, largest first. */
export function illicitSince(state: RailGameState, from: { year: number; month: number }, through?: { year: number; month: number }): { id: IllicitId; label: string; amount: number }[] {
  const start = from.year * 12 + from.month;
  const sums: Partial<Record<IllicitId, number>> = {};
  for (const m of state.illicitBook ?? []) {
    if (m.year * 12 + m.month < start || (through && m.year * 12 + m.month > through.year * 12 + through.month)) continue;
    for (const [k, a] of Object.entries(m.lines) as [IllicitId, number][]) sums[k] = (sums[k] ?? 0) + a;
  }
  return (Object.entries(sums) as [IllicitId, number][])
    .filter(([, a]) => a >= 0.5)
    .map(([id, amount]) => ({ id, label: ILLICIT_LABEL[id], amount }))
    .sort((a, b) => b.amount - a.amount);
}
