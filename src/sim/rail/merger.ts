import { powersJoined } from './runningPowers';
import { treatiesJoined } from './treaties';
import { mergeConstructionAccrual } from './constructionAccrual';
import { mergeLocalAccrual } from './localAccrual';
import { gaugesMeet, routeMiles } from './network';
import { BOND_COMMISSION } from './building';
import { bondTerms, canManage, moveBasis, plantOf, worldOf, type RailGameState, type RailNews } from './railGame';
import { payOut } from './shell';
import { coin } from './money';
import { moveStationShares } from './works';
import type { TechPart } from './technology';
import { joiningBarred } from './monopolies';

// One of your roads buys another of yours outright. The buyer pays the
// target's shareholders a premium over the market, in cash from its treasury,
// in money raised on a new issue of its bonds, in its own new shares, or in
// any mixture of the three, takes over the track, the bonds and the bank
// balance, and the target ceases to exist. Paying yourself cash for your own
// shares out of a company you run is legal, and the papers notice it.

export const MERGER_PREMIUM = 0.15;

export type MergerPayment = 'cash' | 'shares';

/** How the price is made up: shares of it paid in treasury cash, from a new bond issue, and in the buyer's stock. They add to 1. */
export interface MergerMix {
  cash: number;
  bonds: number;
  stock: number;
}

export const ALL_STOCK: MergerMix = { cash: 0, bonds: 0, stock: 1 };
export const ALL_CASH: MergerMix = { cash: 1, bonds: 0, stock: 0 };

/** A mix with nothing below zero and the three adding to 1; all stock when nothing is named. */
export function mixOf(m: MergerPayment | MergerMix | undefined): MergerMix {
  if (!m || m === 'shares') return ALL_STOCK;
  if (m === 'cash') return ALL_CASH;
  const c = Math.max(0, Number(m.cash) || 0);
  const b = Math.max(0, Number(m.bonds) || 0);
  const k = Math.max(0, Number(m.stock) || 0);
  const sum = c + b + k;
  return sum > 0 ? { cash: c / sum, bonds: b / sum, stock: k / sum } : ALL_STOCK;
}

export interface MergerTerms {
  /** Paid for each of the target's shares, in dollars or dollars' worth. */
  perShare: number;
  /** The whole price. */
  price: number;
  mix: MergerMix;
  /** Paid out of the buyer's treasury. */
  cash: number;
  /** Raised by selling the buyer's bonds, and paid over. */
  bondCash: number;
  /** The face of the bonds sold to raise it, with the bankers' commission on top. */
  bondFace: number;
  /** The rate those bonds would bear, or null when no house will take them. */
  bondRate: number | null;
  /** Dollars' worth paid in the buyer's stock. */
  stockValue: number;
  /** Money that comes to you for the shares you hold. */
  toYou: number;
  /** New shares of the buyer for each share of the target. */
  ratio: number;
  /** New shares the buyer prints. */
  newShares: number;
  /** Your share of the buyer's stock after the deal. */
  yourStakeAfter: number;
}

/**
 * What the buyer pays. `price`, when given, fixes the whole price, as one
 * agreed before an act of consolidation is held to while the legislature
 * sits, in place of the market's price and the premium.
 */
export function mergerTerms(state: RailGameState, buyer: string, target: string, payment?: MergerPayment | MergerMix, premium = MERGER_PREMIUM, fixed?: number): MergerTerms | null {
  const b = state.companies[buyer];
  const t = state.companies[target];
  if (!b || !t) return null;
  const mix = mixOf(payment);
  const perShare = fixed !== undefined ? fixed / Math.max(1, t.shares) : Math.round(t.price * (1 + premium) * 100) / 100;
  const price = fixed !== undefined ? Math.round(fixed) : Math.round(perShare * t.shares);
  const mine = state.holdings[target] ?? 0;
  const cash = Math.round(price * mix.cash);
  const bondCash = Math.round(price * mix.bonds);
  const bondFace = bondCash > 0 ? Math.ceil(bondCash / (1 - BOND_COMMISSION) / 1000) * 1000 : 0;
  const bondRate = bondFace > 0 ? bondTerms(state, buyer, bondFace)?.rate ?? null : null;
  const ratio = (perShare * mix.stock) / Math.max(b.price, 1);
  const newShares = Math.round(t.shares * ratio);
  const yourAfter = (state.holdings[buyer] ?? 0) + Math.round(mine * ratio);
  return {
    perShare, price, mix, cash, bondCash, bondFace, bondRate, stockValue: price - cash - bondCash,
    toYou: Math.round(mine * perShare * (mix.cash + mix.bonds)), ratio, newShares, yourStakeAfter: yourAfter / (b.shares + newShares),
  };
}

/** Why the buyer cannot pay this way, or null. */
export function mixProblem(state: RailGameState, buyer: string, target: string, payment?: MergerPayment | MergerMix, premium = MERGER_PREMIUM, fixed?: number): string | null {
  const terms = mergerTerms(state, buyer, target, payment, premium, fixed);
  const short = worldOf(state).network.railroads.get(buyer)?.short ?? buyer;
  if (!terms) return 'No such road.';
  if (terms.cash > 0 && state.companies[buyer]!.treasury < terms.cash) return `The ${short} has not the cash. It would need ${coin(terms.cash)} in its treasury.`;
  if (terms.bondFace > 0 && terms.bondRate === null) return `No banking house will take ${coin(terms.bondFace)} of the ${short}'s bonds just now.`;
  return null;
}

/**
 * Why the buyer cannot take the target over this way, or null. Joining two
 * roads of your own wants you to run both; an act of consolidation the boards
 * have already agreed to (`agreed`) does not, and is held to its agreed price.
 */
export function mergerProblem(state: RailGameState, buyer: string, target: string, payment: MergerPayment | MergerMix, agreed?: { price?: number }): string | null {
  if (buyer === target) return 'A road cannot buy itself.';
  if (!agreed && (!canManage(state, buyer) || !canManage(state, target))) return 'You must run both roads.';
  const { network } = worldOf(state);
  const a = network.railroads.get(buyer);
  const z = network.railroads.get(target);
  if (!a || !z) return 'No such road.';
  if (!gaugesMeet(a.gauge, z.gauge)) return 'The two roads are of different gauges. Change one of them first.';
  if (state.projects.some((p) => p.railroad === target && p.stage === 'charter')) return "Wait until the target's charters are voted on.";
  const barred = agreed ? null : joiningBarred(state, buyer, target);
  if (barred) return barred;
  return mixProblem(state, buyer, target, payment, MERGER_PREMIUM, agreed?.price);
}

/** How the price is made up, in words. */
export function mixWords(terms: MergerTerms, buyerShort: string): string {
  const parts: string[] = [];
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  if (terms.cash > 0) parts.push(`${pct(terms.mix.cash)} in cash from its treasury`);
  if (terms.bondFace > 0) parts.push(`${pct(terms.mix.bonds)} from ${coin(terms.bondFace)} of new bonds${terms.bondRate ? ` at ${(terms.bondRate * 100).toFixed(1)}%` : ''}`);
  if (terms.newShares > 0) parts.push(`${pct(terms.mix.stock)} in ${terms.newShares.toLocaleString('en-US')} new ${buyerShort} shares`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] ?? '';
}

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

/**
 * The buyer takes the target over. Mutates the state; the caller checks mergerProblem first.
 * `ratio`, when given, fixes the buyer's shares paid for each of the target's, as an Act of
 * consolidation does, in place of a price set by the market.
 */
export function absorb(state: RailGameState, buyer: string, target: string, payment: MergerPayment | MergerMix, news: RailNews[], name?: string, ratio?: number, premium = MERGER_PREMIUM, fixed?: number): void {
  const { network, scenario } = worldOf(state);
  const a = network.railroads.get(buyer)!;
  const z = network.railroads.get(target)!;
  const b = state.companies[buyer]!;
  const t = state.companies[target]!;
  const quoted = mergerTerms(state, buyer, target, payment, premium, fixed)!;
  const terms = ratio === undefined ? quoted : { ...quoted, ratio, newShares: Math.round(t.shares * ratio) };
  const mine = state.holdings[target] ?? 0;
  const how = mixWords(terms, a.short);

  // Money first: out of the treasury, and from bonds sold for the purpose.
  const money = terms.perShare * (terms.mix.cash + terms.mix.bonds);
  if (money > 0) {
    b.treasury -= terms.cash;
    if (terms.bondFace > 0) {
      const offer = bondTerms(state, buyer, terms.bondFace);
      b.bonds += terms.bondFace;
      b.bondInterest += terms.bondFace * (offer?.rate ?? 0.08);
      if (offer?.security === 'construction') b.constructionBonds += terms.bondFace;
      b.treasury += terms.bondFace * (1 - BOND_COMMISSION) - terms.bondCash;
    }
    state.cash += terms.toYou;
    for (const [who, n] of Object.entries(t.stakes)) {
      if (scenario.barons.some((x) => x.id === who)) state.baronCash[who] = (state.baronCash[who] ?? 0) + n * money;
    }
    // A road buying out its own president at a premium is noticed.
    if (b.controller === 'player' && terms.toYou > 100_000) state.notoriety = Math.min(100, state.notoriety + Math.min(10, 2 + Math.round(terms.toYou / 500_000)));
  }
  // Then paper.
  if (terms.newShares > 0) {
    b.shares += terms.newShares;
    if (mine) {
      const got = Math.round(mine * terms.ratio);
      state.holdings[buyer] = (state.holdings[buyer] ?? 0) + got;
      // What you paid for the target's shares becomes the cost of the buyer's you take for them; the cash part is a sale.
      moveBasis(state, target, buyer, terms.mix.stock, got);
    }
    for (const [who, n] of Object.entries(t.stakes)) b.stakes[who] = (b.stakes[who] ?? 0) + Math.round(n * terms.ratio);
  }

  // Your construction company is paid like any other holder: its cash paid out, its shares turned into the buyer's, its bonds assumed.
  const sh = state.shell;
  if (sh && !sh.exposed) {
    const held = sh.stock?.[target] ?? 0;
    if (held > 0) {
      delete sh.stock![target];
      payOut(state, sh, Math.round(held * terms.perShare * (terms.mix.cash + terms.mix.bonds)));
      const turned = Math.round(held * terms.ratio);
      if (turned > 0) sh.stock![buyer] = (sh.stock![buyer] ?? 0) + turned;
    }
    const face = sh.bonds?.[target] ?? 0;
    if (face > 0) {
      delete sh.bonds![target];
      sh.bonds![buyer] = (sh.bonds![buyer] ?? 0) + face;
    }
  }

  // The target's property and debts become the buyer's.
  const milesA = routeMiles(a);
  const milesZ = routeMiles(z);
  if (milesA + milesZ > 0) b.condition = (b.condition * milesA + t.condition * milesZ) / (milesA + milesZ);
  // And its engines, cars and shops join the buyer's, so the plant is rated by the miles each brings.
  if (milesA + milesZ > 0) {
    const ta = plantOf(state, buyer).tech, tz = plantOf(state, target).tech;
    const mix = (p: TechPart) => Math.round(((ta[p] * milesA + tz[p] * milesZ) / (milesA + milesZ)) * 1000) / 1000;
    b.tech = { engines: mix('engines'), cars: mix('cars'), shops: mix('shops') };
  }
  b.treasury += t.treasury;
  mergeLocalAccrual(state, buyer, target);
  mergeConstructionAccrual(state, buyer, target);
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
  moveStationShares(state, target, buyer);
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
  if (state.shareBasis?.[target]) delete state.shareBasis[target];
  if (state.shareIncome?.[target] !== undefined) delete state.shareIncome[target];
  // Leases the absorbed road held pass to the buyer.
  for (const c of Object.values(state.companies)) if (c.lease?.to === target) c.lease.to = buyer;
  delete state.companies[target];
  powersJoined(state, buyer, target);
  treatiesJoined(state, buyer, target);
  if (state.renamed?.[target]) {
    const { [target]: _gone, ...rest } = state.renamed;
    state.renamed = rest;
  }
  const taken = name && b.controller === 'player' && !nameProblem(state, buyer, name) ? name.trim().replace(/\s+/g, ' ') : '';
  if (taken) renameRoad(state, buyer, taken);

  news.push({
    kind: 'control',
    railroad: buyer,
    text: `The ${a.name} takes over the ${z.name} for ${coin(terms.price)}, ${coin(terms.perShare, 2)} a share, ${how}.${terms.toYou ? ` ${coin(terms.toYou)} in money comes to you for your own shares.` : ''} Its ${milesZ.toLocaleString('en-US')} miles are now the ${a.short}'s${taken ? `, and the joined road takes the name ${taken}` : ''}.`,
  });
}
