import { CROWN } from './control';
import { coin } from './money';
import { PAR, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { payOut } from './shell';

// Railroads that belong to a state. A king who builds for himself has no
// shareholders, so there is nothing to buy, sell, borrow or vote. Such a road
// carries its trains and quotes its rates like any other, its earnings go to
// the treasury of the state, and the state makes good what it loses.

/** Whether a state owns this road outright. */
export function isCrown(state: Pick<RailGameState, 'companies'>, id: string): boolean {
  return !!state.companies[id]?.crown;
}

/** The road's working balance, as a share of its cost: what is over goes to the state, and the state fills it when it runs short. */
const TILL_MOST = 0.04;
const TILL_LEAST = 0.01;

/** The state's treasury settles with its railroads each month. Mutates the state. */
export function crownMonth(state: RailGameState): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.crown) continue;
    const cost = c.shares * PAR;
    // Work in hand is paid for by the state as it goes.
    const works = state.projects.reduce((n, p) => (p.railroad === id ? n + Math.max(0, p.cost - p.spent) : n), 0);
    c.treasury = Math.min(cost * TILL_MOST, Math.max(cost * TILL_LEAST, c.treasury - works)) + works;
  }
}

/**
 * A state takes up a road and pays every holder the same for a share. Holders of
 * its bonds keep them until the state calls them in, at par, the same day.
 * Mutates the state.
 */
export function takeForCrown(state: RailGameState, id: string, crown: string, price: number, news: RailNews[], text: string): void {
  const c = state.companies[id];
  if (!c) return;
  const short = worldOf(state).network.railroads.get(id)?.short ?? id;
  const said: string[] = [];
  const mine = state.holdings[id] ?? 0;
  if (mine > 0) {
    const got = Math.round(mine * price);
    state.cash += got;
    recordDeal(state, { side: 'sell', id, qty: mine, amount: got });
    delete state.holdings[id];
    said.push(`Your ${mine.toLocaleString('en-US')} shares bring you ${coin(got)}.`);
  }
  delete state.shareBasis?.[id];
  delete state.shareIncome?.[id];
  const s = state.railShorts?.[id];
  if (s) {
    const owed = Math.round(s.shares * price);
    state.cash += s.deposit + s.proceeds - owed;
    recordDeal(state, { side: 'buy', id, qty: s.shares, amount: owed, short: true });
    delete state.railShorts![id];
    said.push(`Your short of ${s.shares.toLocaleString('en-US')} shares is settled at the same price.`);
  }
  if (state.orders) state.orders = state.orders.filter((o) => !(o.market === 'rail' && o.asset === id));
  for (const [who, n] of Object.entries(c.stakes)) if (state.baronCash[who] !== undefined) state.baronCash[who]! += Math.round(n * price);
  const sh = state.shell;
  const held = sh?.stock?.[id] ?? 0;
  if (sh && held > 0) {
    delete sh.stock![id];
    payOut(state, sh, Math.round(held * price));
  }
  // The bonds are called in at par.
  const bonds = state.bondsHeld?.[id];
  if (bonds) {
    state.cash += bonds.face;
    said.push(`Your bonds are called in at par, for ${coin(bonds.face)}.`);
    delete state.bondsHeld![id];
  }
  for (const [who, list] of Object.entries(state.baronBonds ?? {})) {
    const h = list[id];
    if (!h) continue;
    state.baronCash[who] = (state.baronCash[who] ?? 0) + h.face;
    delete list[id];
  }
  if (sh?.bonds?.[id]) {
    const face = sh.bonds[id]!;
    delete sh.bonds[id];
    payOut(state, sh, face);
  }
  Object.assign(c, { crown, controller: CROWN, stakes: { [CROWN]: c.shares }, bonds: 0, bondInterest: 0, constructionBonds: 0, challenge: false, canvassed: false, receivership: 0, distress: false, dividend: 0, price });
  delete c.managed;
  delete c.guaranteed;
  delete c.issues;
  delete c.lease;
  delete c.sale;
  for (const [k, r] of Object.entries(state.raids)) if (r.target === id) delete state.raids[k];
  for (const p of state.pools) {
    p.members = p.members.filter((m) => m !== id);
    p.invited = p.invited.filter((m) => m !== id);
  }
  state.pools = state.pools.filter((p) => p.members.length > 1);
  news.push({ kind: 'control', railroad: id, ...(said.length ? { pop: 'crownBuy' as const } : {}), text: [text || `${crown} takes over the ${short}.`, ...said].join(' ') });
}
