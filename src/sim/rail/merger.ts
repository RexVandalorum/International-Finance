import { routeMiles } from './network';
import { canManage, worldOf, type RailGameState, type RailNews } from './railGame';

// One of your roads buys another of yours outright. The buyer pays the
// target's shareholders a premium over the market, in cash from its treasury
// or in its own new shares, takes over the track, the bonds and the bank
// balance, and the target ceases to exist. Paying yourself cash for your own
// shares out of a company you run is legal, and the papers notice it.

export const MERGER_PREMIUM = 0.15;

export type MergerPayment = 'cash' | 'shares';

export interface MergerTerms {
  /** Paid for each of the target's shares, in dollars or (for shares) dollars' worth. */
  perShare: number;
  /** The whole price. */
  price: number;
  /** What comes to you for the shares you hold. */
  toYou: number;
  /** New shares of the buyer for each share of the target, when paid in stock. */
  ratio: number;
  /** New shares the buyer prints, when paid in stock. */
  newShares: number;
  /** Your share of the buyer's stock after the deal, when paid in stock. */
  yourStakeAfter: number;
}

export function mergerTerms(state: RailGameState, buyer: string, target: string): MergerTerms | null {
  const b = state.companies[buyer];
  const t = state.companies[target];
  if (!b || !t) return null;
  const perShare = Math.round(t.price * (1 + MERGER_PREMIUM) * 100) / 100;
  const price = Math.round(perShare * t.shares);
  const mine = state.holdings[target] ?? 0;
  const ratio = perShare / Math.max(b.price, 1);
  const newShares = Math.round(t.shares * ratio);
  const yourAfter = (state.holdings[buyer] ?? 0) + Math.round(mine * ratio);
  return { perShare, price, toYou: Math.round(mine * perShare), ratio, newShares, yourStakeAfter: yourAfter / (b.shares + newShares) };
}

export function mergerProblem(state: RailGameState, buyer: string, target: string, payment: MergerPayment): string | null {
  if (buyer === target) return 'A road cannot buy itself.';
  if (!canManage(state, buyer) || !canManage(state, target)) return 'You must run both roads.';
  const { network } = worldOf(state);
  const a = network.railroads.get(buyer);
  const z = network.railroads.get(target);
  if (!a || !z) return 'No such road.';
  if (a.gauge !== z.gauge) return 'The two roads are of different gauges. Change one of them first.';
  if (state.projects.some((p) => p.railroad === target && p.stage === 'charter')) return 'Wait until the target\'s charters are voted on.';
  const terms = mergerTerms(state, buyer, target)!;
  if (payment === 'cash' && state.companies[buyer]!.treasury < terms.price) return `The ${a.short} has not the cash. It would need $${terms.price.toLocaleString('en-US')} in its treasury.`;
  if (payment !== 'cash' && payment !== 'shares') return 'Unknown payment.';
  return null;
}

/** The buyer takes the target over. Mutates the state; the caller checks mergerProblem first. */
/** The short form of a company's name, for the map key and tight places. */
export function shortName(name: string): string {
  const bare = name.trim().replace(/,? (Rail ?road|Railway|Rail Road|Company|Line)( Company)?$/i, '').trim();
  if (bare.length <= 22) return bare;
  const amp = bare.replace(/ and /g, ' & ');
  if (amp.length <= 22) return amp;
  return bare.split(/\s+/).map((w) => (/^and$/i.test(w) ? '&' : /^[A-Za-z]/.test(w) ? w[0]!.toUpperCase() : '')).join('');
}

export function nameProblem(state: RailGameState, railroad: string, name: string): string | null {
  const n = name.trim().replace(/\s+/g, ' ');
  if (n.length < 4) return 'A company wants a longer name than that.';
  if (n.length > 60) return 'No engine has a tender long enough to paint that on.';
  if (!/^[A-Za-z0-9 .,&'-]+$/.test(n)) return 'Plain letters, please.';
  const { network } = worldOf(state);
  for (const rr of network.railroads.values()) if (rr.id !== railroad && (rr.name.toLowerCase() === n.toLowerCase() || rr.short.toLowerCase() === shortName(n).toLowerCase())) return 'Another road has that name.';
  return null;
}

/** Up to three names the joined road might take, made from the two it was. */
export function mergerNames(state: RailGameState, buyer: string, target: string): string[] {
  const { network } = worldOf(state);
  const a = network.railroads.get(buyer);
  const z = network.railroads.get(target);
  if (!a || !z) return [];
  const out: string[] = [];
  const add = (n: string) => {
    if (n !== a.name && !out.includes(n) && !nameProblem(state, buyer, n)) out.push(n);
  };
  add(`${a.short} and ${z.short} Railroad`);
  // The two ends of the joined road, as far apart as its rails reach.
  const ids = [...new Set([...a.segments, ...z.segments].flatMap((s) => [s.from, s.to]))];
  let far: [string, string, number] | null = null;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const p = network.cities.get(ids[i]!);
      const q = network.cities.get(ids[j]!);
      if (!p || !q) continue;
      const d = Math.hypot((p.lon - q.lon) * 0.76, p.lat - q.lat);
      if (!far || d > far[2]) far = p.lon > q.lon ? [p.name, q.name, d] : [q.name, p.name, d];
    }
  }
  if (far) add(`${far[0]} and ${far[1]} Railway`);
  add(`${a.short} Consolidated Railroad`);
  add(`${z.short} and ${a.short} Railway`);
  return out.slice(0, 3);
}

/** Paint a new name on the engines. Mutates the state; the caller checks nameProblem first. */
export function renameRoad(state: RailGameState, railroad: string, name: string): void {
  const n = name.trim().replace(/\s+/g, ' ');
  state.renamed = { ...state.renamed, [railroad]: { name: n, short: shortName(n) } };
}

export function absorb(state: RailGameState, buyer: string, target: string, payment: MergerPayment, news: RailNews[], name?: string): void {
  const { network, scenario } = worldOf(state);
  const a = network.railroads.get(buyer)!;
  const z = network.railroads.get(target)!;
  const b = state.companies[buyer]!;
  const t = state.companies[target]!;
  const terms = mergerTerms(state, buyer, target)!;
  const mine = state.holdings[target] ?? 0;

  if (payment === 'cash') {
    b.treasury -= terms.price;
    state.cash += terms.toYou;
    for (const [who, n] of Object.entries(t.stakes)) {
      if (scenario.barons.some((x) => x.id === who)) state.baronCash[who] = (state.baronCash[who] ?? 0) + n * terms.perShare;
    }
    // A road buying out its own president at a premium is noticed.
    if (terms.toYou > 100_000) state.notoriety = Math.min(100, state.notoriety + Math.min(10, 2 + Math.round(terms.toYou / 500_000)));
  } else {
    b.shares += terms.newShares;
    if (mine) state.holdings[buyer] = (state.holdings[buyer] ?? 0) + Math.round(mine * terms.ratio);
    for (const [who, n] of Object.entries(t.stakes)) b.stakes[who] = (b.stakes[who] ?? 0) + Math.round(n * terms.ratio);
  }

  // The target's property and debts become the buyer's.
  const milesA = routeMiles(a);
  const milesZ = routeMiles(z);
  if (milesA + milesZ > 0) b.condition = (b.condition * milesA + t.condition * milesZ) / (milesA + milesZ);
  b.treasury += t.treasury;
  b.bonds += t.bonds;
  b.bondInterest += t.bondInterest;
  b.constructionBonds += t.constructionBonds;
  if (t.issues?.length) b.issues = [...(b.issues ?? []), ...t.issues];
  b.invested += t.invested;

  const merged = { ...state.merged };
  for (const [k, v] of Object.entries(merged)) if (v === target) merged[k] = buyer;
  merged[target] = buyer;
  state.merged = merged;
  const move = <T extends { railroad: string }>(list: T[] | undefined) => {
    for (const x of list ?? []) if (x.railroad === target) x.railroad = buyer;
  };
  move(state.built);
  move(state.upgrades);
  move(state.works);
  move(state.facilities);
  move(state.projects);
  move(state.regauges);
  if (state.charters?.[target]) {
    state.charters = { ...state.charters, [buyer]: [...new Set([...(state.charters[buyer] ?? []), ...state.charters[target]!])] };
    delete state.charters[target];
  }
  if (state.gauges?.[target]) delete state.gauges[target];
  for (const p of state.pools) {
    p.members = p.members.filter((m) => m !== target);
    p.invited = p.invited.filter((m) => m !== target);
  }
  state.pools = state.pools.filter((p) => p.members.length > 1);
  for (const [k, r] of Object.entries(state.raids)) if (r.target === target) delete state.raids[k];
  delete state.holdings[target];
  delete state.companies[target];
  if (state.renamed?.[target]) {
    const { [target]: _gone, ...rest } = state.renamed;
    state.renamed = rest;
  }
  const taken = name && b.controller === 'player' && !nameProblem(state, buyer, name) ? name.trim().replace(/\s+/g, ' ') : '';
  if (taken) renameRoad(state, buyer, taken);

  news.push({
    kind: 'control',
    text: `${payment === 'cash'
      ? `The ${a.name} buys the ${z.name} for $${terms.price.toLocaleString('en-US')} in cash, $${terms.perShare.toFixed(2)} a share.${terms.toYou ? ` $${terms.toYou.toLocaleString('en-US')} of it comes to you for your own shares.` : ''} Its ${milesZ.toLocaleString('en-US')} miles are now the ${a.short}'s.`
      : `The ${a.name} takes over the ${z.name}, giving ${terms.ratio.toFixed(2)} of its shares for each ${z.short} share. ${terms.newShares.toLocaleString('en-US')} new shares are printed, and its ${milesZ.toLocaleString('en-US')} miles are now the ${a.short}'s.`}${taken ? ` The joined road takes the name ${taken}.` : ''}`,
  });
}
