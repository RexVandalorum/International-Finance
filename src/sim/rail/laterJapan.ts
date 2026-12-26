import { PLAYER } from './control';
import { takeForCrown } from './crown';
import { calendarNow, monthAt } from './datedHistory';
import { coin } from './money';
import { LATER_NAMES, LATER_PURCHASES } from './scenarios/japaneseElectric';
import { takeForWar } from './warOrders';
import { parOf, takeUpWork, worldOf, type RailGameState, type RailNews } from './railGame';

// What went on after the great purchase: the odd private road the state still
// bought when it wanted one, and the companies that changed their names.
// A road of yours is left alone.

/** Mutates the state. */
export function laterMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan!;
  const now = calendarNow(state);
  for (const p of LATER_PURCHASES) {
    const key = `later-${p.id}`;
    if (now < monthAt(...p.at) || g.done.includes(key)) continue;
    g.done.push(key);
    const c = state.companies[p.id];
    const rr = worldOf(state).network.railroads.get(p.id);
    if (!c || !rr || c.crown || c.controller === PLAYER || !rr.segments.length) continue;
    const each = Math.round(parOf(c) * p.pct * 100) / 100;
    const short = rr.short;
    if (p.war) {
      takeForWar(state, p.id, each, news, (yours) => `The state takes the ${short} for the war, at ${coin(each, 2)} a share. It is paid in war bonds that may not be sold.${yours} The company is told to stay in being, since it is to have its railroad back when the war is won.`);
      continue;
    }
    delete g.subscribed[p.id];
    takeForCrown(state, p.id, 'Japan', each, news, `The state buys the ${short} for ${coin(each, 2)} a share, in bonds. It was left out in 1906 as a line of no importance, and has become of some.`);
    for (const q of state.projects) if (q.railroad === p.id) takeUpWork(q, state.companies[p.id]!.controller);
  }
  for (const n of LATER_NAMES) {
    const key = n.again ? `named-${n.id}-${n.at[0]}` : `named-${n.id}`;
    if (now < monthAt(...n.at) || g.done.includes(key)) continue;
    g.done.push(key);
    const c = state.companies[n.id];
    if (!c || c.controller === PLAYER) continue;
    state.renamed = { ...state.renamed, [n.id]: { name: n.name, short: n.short } };
    news.push({ kind: 'control', railroad: n.id, text: n.text });
  }
}
