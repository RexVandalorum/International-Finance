import { detectiveLegal, WIRES } from './agents';
import { earlyWordBackground } from './backgrounds';
import { panicIn } from './broker';
import { eventsDue } from './events';
import { exchangeOf, shocksDue } from './exchange';
import { isBritain, inNation, isGermany, isJapan } from './era';
import type { RailGameState, RailNews } from './railGame';
import { coin } from './money';
import { targetOf } from './schemes';
import { planOp, roll } from './street';

// The news edge. Whoever brings you the news before the papers have it: your
// own couriers and a leased wire, a clerk who copies the barons' telegrams,
// or a friend who knows what the Treasury will do with its gold. As each
// month opens he tells you what it will bring, as far as his place lets him
// see, while there is still time to act. A baron may change his mind, so a
// tip is a tip and no more.

/** Notoriety when the clerk on the barons' wire is found out. */
export const CLERK_CAUGHT_NOTORIETY = 6;

const firstSentence = (t: string) => (t.match(/^.*?[.!?](\s|$)/)?.[0] ?? t).trim();

/** What the month now opening will bring, as your source tells it. Changes nothing. */
export function tipsFor(state: RailGameState): string[] {
  const id = state.agents?.wire;
  const w = id ? WIRES[id] : undefined;
  if (!w && !earlyWordBackground(state)) return [];
  const out: string[] = [];
  if (w?.events || earlyWordBackground(state)) for (const t of [...eventsDue(state), ...shocksDue(state)]) out.push(firstSentence(t));
  const shadow = state.agentJobs?.find((j) => j.job === 'shadow')?.target;
  if (w && (w.street || shadow)) {
    const x = exchangeOf(state);
    if (!x.op && (x.opRest ?? 0) === 0) {
      const plan = planOp(state, x);
      if (plan && (w.street || plan.baron === shadow)) out.push(plan.kind === 'raid'
        ? `${plan.name} means to raid ${plan.i.short} this month. His brokers have orders to sell it short.`
        : `${plan.name} means to corner ${plan.i.short} this month. His brokers have orders to take all that is offered.`);
    }
  }
  if (w?.street) {
    for (const b of state.bogus ?? []) out.push(`The ${b.name} is a sham. ${b.promoter} has nothing behind it but the prospectus.`);
    for (const s of state.speculators ?? []) {
      const p = s.positions.find((x) => x.qty < 0);
      if (s.style === 'bear' && p) out.push(`${s.name} is short of ${targetOf(state, p.market, p.asset)?.name ?? 'something'} at ${coin(p.cost, 2)}. Push it a third higher and he must buy at any price.`);
    }
  }
  if (w && (w.panics || state.agentJobs?.some((j) => j.job === 'gold')) && panicIn(state, state.year, state.month)) out.push(isGermany(state.scenarioId) ? 'The Royal Bank will not discount this month. Money will vanish from the Exchange, and a panic is coming.' : isBritain(state.scenarioId) ? 'The Bank will not discount this month. Money will vanish, and a panic is coming.' : isJapan(state.scenarioId) ? 'The Bank of Japan will not discount this month. Money will vanish from Kabutocho, and a panic is coming.' : 'The Treasury will not help this month. Money will vanish from the Street, and a panic is coming.');
  return out;
}

/** The month's word from your source, and the risk of keeping him. Mutates the state. */
export function newsEdgeMonth(state: RailGameState, news: RailNews[]): void {
  const id = state.agents?.wire;
  const w = id ? WIRES[id] : undefined;
  if ((!id || !w) && !earlyWordBackground(state)) return;
  if (w && w.caught > 0 && roll(state, 'wire-caught') < w.caught * detectiveLegal(state)) {
    delete state.agents!.wire;
    state.notoriety = Math.min(100, state.notoriety + CLERK_CAUGHT_NOTORIETY);
    news.push({ kind: 'personal', text: id === 'clerk'
      ? (isGermany(state.scenarioId) ? 'The state telegraph finds its clerk out, copying messages for you. He is dismissed, and the Exchange talks of nothing else.' : isBritain(state.scenarioId) ? 'The Electric Telegraph Company finds its clerk out, copying messages for you. He is dismissed, and the City talks of nothing else.' : isJapan(state.scenarioId) ? 'The government telegraph finds its clerk out, copying messages for you. He is dismissed, and Kabutocho talks of nothing else.' : 'Western Union finds its clerk out, copying the barons\' messages for you. He is dismissed, and the Street talks of nothing else.')
      : `Your friend ${inNation(state.scenarioId, 'in the Treasury', 'at the Bank', 'in the Finance Ministry', 'in the Finance Ministry')} is found out and resigns. The papers print your name beside his.` });
    return;
  }
  const voice = !id ? 'A letter from your correspondents, ahead of the papers.'
    : id === 'courier' ? 'Word from your couriers, ahead of the papers.'
    : id === 'clerk' ? 'Word from your clerk on the wires.'
    : `Word from your friend ${inNation(state.scenarioId, 'in the Treasury', 'at the Bank', 'in the Finance Ministry', 'in the Finance Ministry')}.`;
  for (const t of tipsFor(state)) news.push({ kind: 'market', tip: true, text: `${voice} ${t}${state.clock.events ? ' It is a forecast and may not come true.' : ''}` });
}
