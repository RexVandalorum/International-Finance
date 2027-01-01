import { WIRES } from './agents';
import { baronShares, gearOf, keepsOf, sizeOf } from './baronPurse';
import { BOARD, blockHeld, CROWN, DEFENSE_TRIGGER, inTrust, MANAGEMENT_LOYALTY, outsideBlock, partedFrom, PLAYER, POOR_RESULTS_PENALTY, poorResults, publicShares, PUBLIC_TURNOUT } from './control';
import { peaceWith } from './greatBanks';
import { evenTogether } from './freightTerms';
import { drawsIn, grudge, hurt, revengeWhy, SORE, whoName } from './grudges';
import { leaseAsk, leaseBar, leaseRental, signLease } from './leases';
import { against, COMMON_CAUSE, friendsVotes, together } from './league';
import { coin } from './money';
import { priced } from './prices';
import { heirOf, objectivesOf, progressOn, runs, throughWay } from './objectives';
import { buyCost, fairPrice, PAR, printTrade, RATE_RANGE, sellProceeds, standardRate, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { baronActive, competitors, poolOf, relativeRate, SLUMP, startPlan, type Raid } from './rivals';
import { outOfReach } from './secondBest';
import { roll } from './street';
import { pointMiles } from './towns';
import { allied } from './treaties';
import type { Baron } from './types';
import { GATEWAY, INDIANA } from './era';
import { difficultyOf } from './difficulty';
import { baronWorth } from './ending';
import { interestCover } from './wrecking';

// How a rival makes up his mind. Each month he looks over the moves open to
// him, scores each by what it does for his objectives and by what it costs
// him, and takes the best one or two he is ready for. Every move has its
// reason with it, in a sentence the papers can print. How often he moves is
// still a matter of temper: the dials of his aims set his pace, and no longer
// what he does.
//
// Shares he buys quietly are nobody's business until they come out, unless a
// man of yours is watching his brokers.

export type Deed = 'buy' | 'lease' | 'build' | 'war' | 'suit' | 'hold' | 'invest' | 'sell' | 'dividend';

export interface Choice {
  deed: Deed;
  /** The road it is done to, or done by. */
  road: string;
  /** War: the road it is aimed at. Lease: the road of his that takes it. Suit: the man it is brought against. */
  other?: string;
  /** What it is worth to him, about 0 to 1.5. */
  score: number;
  why: string;
  /** It is done to get his own back. */
  spite?: true;
}

/** What he would give for the control of a road, and why. */
export interface Want { value: number; why: string }

/** Below this a move is not worth the trouble. */
const WORTH_DOING = 0.3;
/** The most he does in a month. */
const DEEDS = 2;
/** His second objective counts for this much of his first. */
const SECOND = 0.75;
/** What it adds to a road he wants that it joins his own rails, and what it leaves of one that another baron will fight for. */
const NEXT = 0.3;
const GUARDED = 0.8;
/** Money in hand he looks to put to work. */
const IDLE = 500_000;
/** A holding worth the trouble of selling, and one the papers would notice. Like the sum above, these are for a man of the Trunk Line Wars, and go by his size (sizeOf). */
const HOLDING = 100_000;
const NOTICED = 500_000;
/** A chance a month for a move worth one to a man whose whole temper is for it. */
const PACE: Record<Deed, number> = { buy: 0.13, lease: 0.05, build: 0.12, war: 0.022, suit: 0.15, hold: 0.7, invest: 0.35, sell: 0.4, dividend: 0.2 };
/** How much more slowly men buy and lease roads on the crowded maps of the West, where every little road is there for the taking. Others go at 1. */
const UNHURRIED: Record<string, number> = { [INDIANA]: 0.75, [GATEWAY]: 0.6 };
const unhurried = (state: RailGameState, deed: Deed): number => (deed === 'buy' || deed === 'lease' ? UNHURRIED[state.scenarioId] ?? 1 : 1);
/** The moves that go against a road's owner, which the difficulty level makes readier or slower when the road is yours. */
const HOSTILE: ReadonlySet<Deed> = new Set<Deed>(['buy', 'lease', 'war', 'suit']);
const atYou = (state: RailGameState, m: { deed: Deed; road: string }): number => (HOSTILE.has(m.deed) && state.companies[m.road]?.controller === PLAYER ? difficultyOf(state).rivals : 1);
/** Months before he does the same thing to the same road again. */
const REST: Record<Deed, number> = { buy: 18, lease: 12, build: 10, war: 12, suit: 18, hold: 0, invest: 0, sell: 0, dividend: 12 };
/** How much sooner a man goes after somebody he has a score to settle with. */
const SOONER = 4;
/** What a grudge adds to a move against the man it is held against, for a man whose whole temper is to fight. */
const REVENGE = 0.4;
/** A lawsuit: what a judge's order costs, how long it stands, and the block it is worth getting one against. */
export const SUIT_COST = 40_000;
export const SUIT_MONTHS = 4;
const SUED = 0.05;
/** A small man's lawyers cost him less, though not in proportion. */
const suitCost = (state: RailGameState, b: Baron) => priced(state, SUIT_COST * Math.min(1, sizeOf(state, b) ** 0.6));
/** Months before he goes back to a road he gave up on. */
const GAVE_UP = 60;
/** Months of the game before a board will hear of a lease for 999 years. */
const LEASES_FROM = 24;
/** A block this big in another man's hands keeps a board from signing its road away. */
const SAYS_NO = 0.2;
/** The most a road will pay for another in rent, against what it earns itself. */
const RENTS = 2;
/** Months before the papers mention the same kind of dealing in the same road again. */
const TOLD_AGAIN = 36;
/** Months of buying before it comes out, and the block that brings it out sooner. */
const OUT_MONTHS = 4;
const OUT_BLOCK = 0.1;
/** The most of a road he holds for its income alone: more would bring him to its meetings. */
const INVESTS = 0.07;
/** A man with more than this part of his fortune lying idle, and more idle than he likes to keep working, stops waiting for bargains: he takes any sound road paying a fair dividend at about its worth, holds more of it, and buys in bigger lots. */
const FLUSH = 0.08;
const FLUSH_INVESTS = 0.12;
const FLUSH_PAYS = 0.035;
const FLUSH_DEALT = 1.05;

const count = (n: number) => Math.round(n).toLocaleString('en-US');
const pct = (x: number) => `${Math.round(x * 100)}%`;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const monthOf = (state: RailGameState) => state.year * 12 + state.month - 1;
const cashOf = (state: RailGameState, id: string) => state.baronCash[id] ?? 0;
const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const cityName = (state: RailGameState, id: string) => worldOf(state).network.cities.get(id)?.name ?? id;
const over = (state: RailGameState, c: CompanyState) => c.price / Math.max(1, fairPrice(c, state.market));

/** His memory of what he has done, by deed and road, so that he does not do it over every month. */
function lately(state: RailGameState, b: Baron, key: string, months: number): boolean {
  const at = state.baronMinds?.[b.id]?.[key];
  return at !== undefined && monthOf(state) - at < months;
}
function note(state: RailGameState, b: Baron, key: string): void {
  const m = ((state.baronMinds ??= {})[b.id] ??= {});
  m[key] = monthOf(state);
  for (const [k, at] of Object.entries(m)) if (monthOf(state) - at > 60) delete m[k];
}

/** Whether a man in your pay is watching this baron's brokers. */
export function watched(state: RailGameState, id: string): boolean {
  const wire = state.agents?.wire;
  return !!wire && (!!WIRES[wire]?.street || !!state.agentJobs?.some((j) => j.job === 'shadow' && j.target === id));
}

/** The roads he wants the control of, for his objectives' sake. */
export function wantsOf(state: RailGameState, b: Baron): Map<string, Want> {
  const { network } = worldOf(state);
  const out = new Map<string, Want>();
  const want = (id: string, value: number, why: string) => {
    if (state.companies[id] && !runs(state, b.id, id) && value > (out.get(id)?.value ?? 0)) out.set(id, { value, why });
  };
  objectivesOf(state, b).forEach((o, i) => {
    const w = i ? SECOND : 1;
    if (o.kind === 'through') {
      // He goes round the roads he cannot have, where there is a way round.
      const shut = new Set(Object.keys(state.companies).filter((id) => outOfReach(state, b, id)));
      const way = (shut.size ? throughWay(state, network, b, o.from!, o.to!, shut) : null) ?? throughWay(state, network, b, o.from!, o.to!);
      if (!way?.foreign) return;
      const miles = new Map<string, number>();
      for (const l of way.legs) if (!l.mine) miles.set(l.road, (miles.get(l.road) ?? 0) + l.miles);
      const line = `his line from ${cityName(state, o.from!)} to ${cityName(state, o.to!)}`;
      for (const [id, m] of miles) {
        if (miles.size === 1) want(id, w, `It is the last gap in ${line}.`);
        else want(id, w * (0.45 + 0.5 * (m / way.foreign)), `It has ${count(m)} of the ${count(way.foreign)} miles still wanting in ${line}.`);
      }
    } else if (o.kind === 'roads') {
      (o.roads ?? []).forEach((id, k) => want(heirOf(state, id), w * Math.max(0.4, 0.7 - 0.05 * k), o.why ?? 'It is one of the roads he has set his heart on.'));
    } else if (o.kind === 'keep') {
      want(heirOf(state, o.roads?.[0] ?? ''), w * 0.9, o.why ?? 'He means to have it back.');
    }
  });
  (b.aims?.targets ?? []).forEach((id, k) => want(heirOf(state, id), Math.max(0.2, 0.4 - 0.04 * k), 'He has had his eye on it for years.'));
  return out;
}

/** The shares he still needs to carry a road's annual meeting against the men who run it, or to hold half of it where nothing less will do. */
export function votesWanting(state: RailGameState, b: Baron, id: string): number {
  const c = state.companies[id]!;
  const held = c.stakes[b.id] ?? 0;
  const half = Math.floor(c.shares / 2) + 1 - held;
  if (c.controller === PLAYER) return Math.max(0, Math.min(half, c.shares * 0.4 - held));
  const loyal = PUBLIC_TURNOUT * (2 * (MANAGEMENT_LOYALTY - (poorResults(c) ? POOR_RESULTS_PENALTY : 0)) - 1);
  // What his friends hold there is as good as his own.
  const need = (publicShares(state, id) * loyal + blockHeld(c) - 2 * (held + friendsVotes(state, id, b.id))) / (1 + loyal);
  return Math.max(0, Math.min(half, need * 1.05));
}

/** Whether he is within a twentieth of the stock of carrying the road's next meeting. */
const nearly = (state: RailGameState, b: Baron, id: string): boolean => votesWanting(state, b, id) <= state.companies[id]!.shares * 0.05;

/** What he could lay his hands on for a purchase: his ready money and what his broker would lend him. */
function funds(state: RailGameState, b: Baron): number {
  return Math.max(0, cashOf(state, b.id) - keepsOf(state, b)) + Math.max(0, baronShares(state, b.id) * gearOf(state, b) - (state.baronPurse?.[b.id]?.loan ?? 0));
}

/** He has more idle money than a man of his fortune keeps (FLUSH). */
function isFlush(state: RailGameState, b: Baron, idle: number): boolean {
  return idle >= IDLE * sizeOf(state, b) && cashOf(state, b.id) > FLUSH * baronWorth(state, b.id);
}

/** His money beyond what he keeps by him and what the purchase he is in the middle of will take. */
function idleOf(state: RailGameState, b: Baron): number {
  const r = state.raids[b.id];
  const c = r && state.companies[r.target];
  return cashOf(state, b.id) - keepsOf(state, b) - (c ? votesWanting(state, b, r.target) * c.price : 0);
}

/** Why he buys into a road: what it does for him, or that you have left it lying about. */
export function whyBuy(state: RailGameState, b: Baron, id: string, wants = wantsOf(state, b)): string {
  const c = state.companies[id]!;
  const want = wants.get(id);
  const sore = grudge(state, b, c.controller) >= SORE ? revengeWhy(state, b, c.controller) : '';
  if (want) return `${want.why} ${sore}`.trim();
  if (sore) return sore;
  if (against(state, b.id, c.controller)) return `It is part of what he and his friends have agreed to do against ${whoName(state, c.controller)}.`;
  if (c.controller === PLAYER) return `You hold ${pct((state.holdings[id] ?? 0) / c.shares)} of its stock, and he thinks the rest can be had.`;
  const earns = trailing(c.results).net / Math.max(1, c.shares * c.price);
  return earns > 0.05 ? `It meets his own line and earns ${pct(earns)} a year on what its shares cost.` : 'It meets his own line, and its shares are to be had for little.';
}

/** Why he would join a road to one of his own: `own` when he runs both already. Nothing where the rivals do not say. */
export function whyJoin(state: RailGameState, b: Baron, buyer: string, target: string, own: boolean, wants = own ? undefined : wantsOf(state, b)): string {
  const c = state.companies[target]!;
  if (own) {
    const { network } = worldOf(state);
    for (const o of objectivesOf(state, b)) {
      if (o.kind !== 'through') continue;
      const legs = throughWay(state, network, b, o.from!, o.to!)?.legs ?? [];
      if ([buyer, target].every((id) => legs.some((l) => l.road === id))) return `It puts ${count(legs.filter((l) => l.road === buyer || l.road === target).reduce((n, l) => n + l.miles, 0))} miles of his line from ${cityName(state, o.from!)} to ${cityName(state, o.to!)} under one company.`;
    }
    return 'One road costs him less to run than two.';
  }
  const want = wants?.get(target);
  if (want) return want.why;
  const earns = trailing(c.results).net / Math.max(1, c.shares * c.price);
  return earns > 0.05 ? `It meets his own line and earns ${pct(earns)} a year on what its shares cost.` : 'It meets his own line, and is to be had for little.';
}

/**
 * What a baron has against a road of yours, that he would pay a house to do
 * it harm: he is buying its stock, he wants the road, he has a score to settle with you, or it takes traffic from his.
 * How much he would like it, 0.4 to 1.6, with the reason.
 */
export function quarrel(state: RailGameState, b: Baron, road: string, his: string[]): { score: number; why: string } {
  const name = short(state, road);
  if (state.raids[b.id]?.target === road) return { score: 1.6, why: `He is buying ${name} shares, and wants them cheap.` };
  const wants = wantsOf(state, b);
  if (wants.has(road)) return { score: 0.8 + wants.get(road)!.value * 0.8, why: 'He wants the road for himself, and a lean year would bring its shareholders round.' };
  const sore = grudge(state, b, PLAYER);
  if (sore >= SORE) return { score: 0.8 + sore * 0.8, why: revengeWhy(state, b, PLAYER) };
  if (against(state, b.id, PLAYER)) return { score: 1.2, why: 'It is part of what he and his friends have agreed to do against you.' };
  const worst = his.map((id) => ({ id, weight: competitors(state, id).find((k) => k.id === road)?.weight ?? 0 })).sort((x, y) => y.weight - x.weight)[0];
  if (worst && worst.weight > 0) return { score: 0.6 + worst.weight * 0.8, why: `Your road could take ${worst.weight > 0.85 ? 'nearly all' : pct(worst.weight)} of his ${short(state, worst.id)}'s traffic.` };
  return { score: 0.4, why: 'What your road loses there, his own may pick up.' };
}

function buyChoices(state: RailGameState, b: Baron, wants: Map<string, Want>, reach: Set<string>): Choice[] {
  if (!b.aims?.raiding || state.raids[b.id]) return [];
  const { network } = worldOf(state);
  // Two men do not buy into the same road, unless they are in it together.
  const busy = new Set(Object.entries(state.raids).filter(([k, r]) => k !== b.id && !(together(state, k, b.id) && against(state, b.id, state.companies[r.target]?.controller ?? ''))).map(([, r]) => r.target));
  const gear = gearOf(state, b);
  const has = funds(state, b);
  const out: Choice[] = [];
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === b.id || c.controller === CROWN || c.receivership > 0 || c.lease || busy.has(id) || inTrust(state, c) || lately(state, b, `buy:${id}`, REST.buy) || lately(state, b, `gave:${id}`, GAVE_UP)) continue;
    if (peaceWith(state, b.id, id) || partedFrom(state, id, b.id) || together(state, b.id, c.controller) || outOfReach(state, b, id)) continue;
    const want = wants.get(id);
    const sore = Math.max(0, grudge(state, b, c.controller));
    const sworn = against(state, b.id, c.controller);
    const meets = !!network.railroads.get(id)?.segments.some((s) => reach.has(s.from) || reach.has(s.to));
    if (!want && !meets) continue;
    // The shares he buys are themselves good for a loan.
    const votes = votesWanting(state, b, id);
    const need = votes * c.price * (1 - 0.6 * gear);
    if (need <= 0 || need > has * 1.4 || votes > publicShares(state, id) * 0.9) continue;
    const earns = Math.max(0, trailing(c.results).net) / Math.max(1, c.shares * c.price);
    // A road that joins his own rails comes before one that lies beyond another man's.
    let score = want ? 0.35 + want.value * 0.9 + (meets ? NEXT : 0) : Math.min(0.5, earns * 4) * (wants.size ? 0.7 : 1);
    // Your lines tempt a raider when you hold little of them.
    if (c.controller === PLAYER) score += 0.3 * (1 - clamp((state.holdings[id] ?? 0) / (c.shares * 0.5)));
    // The big barons leave each other alone unless the line is one they need.
    // Even then its master will spend money to keep it, where a board mostly will not.
    if (c.controller !== BOARD && c.controller !== PLAYER) score *= want ? GUARDED : sworn || sore >= SORE ? 0.6 : 0.3;
    // A score to settle, or a bargain with others against the man who runs it.
    score += REVENGE * sore * b.aims.aggression + (sworn ? COMMON_CAUSE : 0);
    score *= (0.6 + 0.4 * clamp(has / need - 0.5)) * clamp(1.9 - 0.75 * over(state, c), 0.4, 1.1);
    out.push({ deed: 'buy', road: id, score, why: '' });
  }
  return out;
}

function leaseChoices(state: RailGameState, b: Baron, wants: Map<string, Want>, mine: string[]): Choice[] {
  const out: Choice[] = [];
  if (state.worthHistory.length < LEASES_FROM) return out;
  for (const [id, want] of wants) {
    const c = state.companies[id]!;
    if (want.value < 0.3 || c.controller !== BOARD || lately(state, b, `lease:${id}`, REST.lease)) continue;
    // A board does not sign away its road over the head of a man who holds a quarter of it.
    if (Math.max(state.holdings[id] ?? 0, ...Object.entries(c.stakes).filter(([k]) => k !== BOARD && k !== b.id).map(([, n]) => n)) > c.shares * SAYS_NO) continue;
    const rent = leaseRental(state, id, leaseAsk(state, id));
    const by = mine.filter((r) => !leaseBar(state, r, id) && trailing(state.companies[r]!.results).net * 0.4 + trailing(c.results).net > rent && rent < trailing(state.companies[r]!.results).net * RENTS)
      .sort((x, y) => trailing(state.companies[y]!.results).net - trailing(state.companies[x]!.results).net)[0];
    if (!by) continue;
    const dear = votesWanting(state, b, id) * c.price > funds(state, b);
    out.push({ deed: 'lease', road: id, other: by, score: 0.3 + want.value * 0.8 + (dear ? 0.2 : 0), why: `${want.why}${dear ? ' To buy it would take more money than he has.' : ''}` });
  }
  return out;
}

/** Why a line is worth building: whether it carries him nearer to where he is going. */
function whyBuild(state: RailGameState, b: Baron, road: string, from: string, to: string): string {
  const { cities } = worldOf(state).network;
  const at = (id: string): [number, number] => [cities.get(id)?.lon ?? 0, cities.get(id)?.lat ?? 0];
  for (const o of objectivesOf(state, b)) {
    if (o.kind !== 'through') continue;
    if (to === o.to) return `It carries his rails into ${cityName(state, to)}.`;
    if (pointMiles(at(to), at(o.to!)) < pointMiles(at(from), at(o.to!))) return `It carries his rails nearer ${cityName(state, o.to!)}.`;
  }
  return `It brings ${cityName(state, to)} onto the ${short(state, road)}.`;
}

/** He begins the next line on his plans, if there is one he can begin. Whether he did. Mutates the state. */
export const beginLine = (state: RailGameState, b: Baron, news: RailNews[]): boolean =>
  startPlan(state, b, news, { why: (road, from, to) => whyBuild(state, b, road, from, to), idle: idleOf(state, b) });

function warChoices(state: RailGameState, b: Baron, wants: Map<string, Want>, mine: string[]): Choice[] {
  if (!b.aims?.aggression) return [];
  const out: Choice[] = [];
  const peaceful = objectivesOf(state, b).some((o) => o.kind === 'dividends');
  for (const id of mine) {
    const c = state.companies[id]!;
    if (poolOf(state, id) || c.receivership > 0 || relativeRate(state, id) < 0.95 || lately(state, b, `war:${id}`, REST.war)) continue;
    const foe = competitors(state, id).filter((k) => state.companies[k.id]!.controller !== b.id && !state.companies[k.id]!.receivership && !allied(state, id, k.id) && !evenTogether(state, id, k.id) && !together(state, b.id, state.companies[k.id]!.controller))
      .map((k) => {
        const who = state.companies[k.id]!.controller;
        return { ...k, who, want: wants.get(k.id)?.value ?? 0, sore: Math.max(0, grudge(state, b, who)), sworn: against(state, b.id, who) };
      }).sort((x, y) => y.weight + y.want + y.sore + Number(y.sworn) - x.weight - x.want - x.sore - Number(x.sworn))[0];
    if (!foe) continue;
    const slack = state.economy < SLUMP ? 0.8 : state.economy < 0.96 ? 0.4 : 0;
    const cover = interestCover(c);
    let score = foe.weight + 0.4 * foe.want + slack + (interestCover(state.companies[foe.id]!) < cover ? 0.1 : 0) + 2 * REVENGE * foe.sore + (foe.sworn ? COMMON_CAUSE : 0);
    if (peaceful) score -= 0.3;
    // A road that can hardly pay its bondholders is in no state to fight.
    if (cover < 1.4) score *= 0.5;
    const why = foe.sore >= SORE ? revengeWhy(state, b, foe.who)
      : foe.sworn ? `It is part of what he and his friends have agreed to do against ${whoName(state, foe.who)}.`
      : foe.want >= 0.5 ? `He wants that road, and a lean year would bring its shareholders round.`
      : slack ? 'There is not freight enough for both of them.'
        : foe.weight > 0.85 ? 'Nearly all of its traffic could go by either road, and he means to have it.'
          : `He means to have the ${pct(foe.weight)} of its traffic that could go by either road.`;
    out.push({ deed: 'war', road: id, other: foe.id, score, why, ...(foe.sore >= SORE ? { spite: true as const } : {}) });
  }
  return out;
}

/** Judges' orders against a man who has done him harm, and holds a block of one of his roads or of one he wants. */
function suitChoices(state: RailGameState, b: Baron, wants: Map<string, Want>, mine: string[]): Choice[] {
  const out: Choice[] = [];
  if (idleOf(state, b) < suitCost(state, b) * 2) return out;
  for (const id of [...mine, ...wants.keys()]) {
    const c = state.companies[id]!;
    if (c.receivership > 0 || c.lease || c.controller === CROWN || inTrust(state, c) || (c.injunction?.months ?? 0) > 0 || lately(state, b, `suit:${id}`, REST.suit)) continue;
    const { shares, who } = outsideBlock(state, id);
    const sore = grudge(state, b, who);
    // A purchase nobody has heard of brings nobody to court.
    if (sore < SORE || shares < c.shares * SUED || who === c.controller || (state.raids[who]?.target === id && !state.raids[who]!.out)) continue;
    out.push({ deed: 'suit', road: id, other: who, score: 0.4 + 0.6 * sore, why: revengeWhy(state, b, who) });
  }
  return out;
}

function moneyChoices(state: RailGameState, b: Baron, wants: Map<string, Want>, mine: string[], drawn?: string): Choice[] {
  const out: Choice[] = [];
  const idle = idleOf(state, b);
  const target = state.raids[b.id]?.target;
  const trader = objectivesOf(state, b).some((o) => o.kind === 'fortune');
  const size = sizeOf(state, b);
  const flush = isFlush(state, b, idle);
  for (const [id, c] of Object.entries(state.companies)) {
    const held = c.stakes[b.id] ?? 0;
    const part = held / c.shares;
    const dealt = over(state, c);
    if (c.receivership > 0 || c.controller === CROWN || inTrust(state, c) || c.price <= 0 || peaceWith(state, b.id, id)) continue;
    if (mine.includes(id)) {
      // Against a raid he buys at the weekly reviews (defendLines), not here.
      if (drawn || part >= 0.5 || c.lease || idle < IDLE * size || outsideBlock(state, id).shares >= c.shares * DEFENSE_TRIGGER) continue;
      out.push({ deed: 'hold', road: id, score: 0.35 + (0.5 - part) * 0.6 - Math.max(0, dealt - 1.2) * 0.5, why: '' });
    } else if (id !== target && (!wants.has(id) || lately(state, b, `gave:${id}`, GAVE_UP))) {
      const pays = c.dividend / c.price;
      if (drawn) {
        if (held * c.price > HOLDING * size && !nearly(state, b, id)) out.push({ deed: 'sell', road: id, score: 0.65, why: `He is drawing in after ${drawn}.` });
        continue;
      }
      if (held * c.price > HOLDING * size && lately(state, b, `gave:${id}`, GAVE_UP) && dealt > 0.85 && !nearly(state, b, id)) out.push({ deed: 'sell', road: id, score: 0.6, why: 'He could not get the road, and has other uses for the money.' });
      else if (held * c.price > HOLDING * size && dealt > 1.2) out.push({ deed: 'sell', road: id, score: 0.3 + (dealt - 1.2) * 1.5 + (trader ? 0.2 : 0), why: 'They fetch more than he thinks they are worth.' });
      else if (held * c.price > HOLDING * size && target && cashOf(state, b.id) < keepsOf(state, b)) out.push({ deed: 'sell', road: id, score: 0.6, why: `He wants the money for ${short(state, target)} shares.` });
      else if (idle >= (trader ? IDLE / 2 : IDLE * 2) * size && part < INVESTS && dealt < 0.92 && pays > 0.045) out.push({ deed: 'invest', road: id, score: 0.2 + (0.95 - dealt) * 2 + (trader ? 0.2 : 0), why: `It sells for less than its earnings are worth, and pays ${pct(pays)}.` });
      else if (flush && part < FLUSH_INVESTS && dealt < FLUSH_DEALT && pays > FLUSH_PAYS) out.push({ deed: 'invest', road: id, score: 0.3 + (FLUSH_DEALT - dealt) + pays * 4, why: `He has more money lying idle than he can use, and it pays ${pct(pays)}.` });
    }
  }
  return out;
}

/** Lines of his still to be built, that he would open his till for. */
function buildsFor(state: RailGameState, b: Baron): boolean {
  return state.projects.some((p) => p.owner === b.id) || objectivesOf(state, b).some((o) => o.kind === 'build' && progressOn(state, b, o).value < 1);
}

function dividendChoices(state: RailGameState, b: Baron, mine: string[]): Choice[] {
  const o = objectivesOf(state, b).find((x) => x.kind === 'dividends');
  const out: Choice[] = [];
  for (const id of mine) {
    const c = state.companies[id]!;
    if (c.lease || c.receivership > 0 || lately(state, b, `dividend:${id}`, REST.dividend)) continue;
    const cover = interestCover(c);
    const pays = c.dividend / PAR;
    if (o && pays < o.target! && c.payout < 0.95 && cover > 2 && c.treasury > c.shares * 4) {
      out.push({ deed: 'dividend', road: id, other: 'more', score: 0.4 + 5 * (o.target! - pays), why: `It pays ${pct(pays)} on par, and he wants ${pct(o.target!)} for its shareholders.` });
    } else if (!o && c.payout > 0.65 && c.treasury < c.shares * 6 && buildsFor(state, b) && state.projects.some((p) => p.railroad === id && !p.upgrade)) {
      out.push({ deed: 'dividend', road: id, other: 'less', score: 0.5, why: 'He wants the money for the line it is building.' });
    }
  }
  return out;
}

/** Every move open to a baron this month, the best first. Changes nothing. */
export function choicesOf(state: RailGameState, b: Baron): Choice[] {
  const { network } = worldOf(state);
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === b.id);
  const reach = new Set(mine.flatMap((id) => network.railroads.get(id)?.segments.flatMap((s) => [s.from, s.to]) ?? []));
  const wants = wantsOf(state, b);
  // A man who has been sold out, or a careful one who has lost a road, begins nothing for a year.
  const drawn = drawsIn(state, b);
  const out = [
    ...(drawn ? [] : [...buyChoices(state, b, wants, reach), ...leaseChoices(state, b, wants, mine), ...warChoices(state, b, wants, mine)]),
    ...suitChoices(state, b, wants, mine),
    ...moneyChoices(state, b, wants, mine, drawn),
    ...dividendChoices(state, b, mine),
  ];
  if (!drawn && b.aims?.plans?.length && b.aims.building && !lately(state, b, 'build:', REST.build) && !state.projects.some((p) => p.owner === b.id)) out.push({ deed: 'build', road: '', score: buildsFor(state, b) ? 1 : 0.8, why: '' });
  for (const c of out) if (c.deed === 'buy') c.why = whyBuy(state, b, c.road, wants);
  return out.filter((c) => c.score >= WORTH_DOING).sort((x, y) => y.score - x.score);
}

/** How much a kind of move is in his nature. */
function temper(b: Baron, deed: Deed): number {
  const a = b.aims!;
  if (deed === 'buy') return a.raiding;
  if (deed === 'war') return a.aggression;
  if (deed === 'build') return a.building;
  if (deed === 'lease') return Math.max(a.raiding, a.building);
  if (deed === 'suit') return 0.5 + 0.5 * a.aggression;
  return 1;
}

/** Buy shares at the market out of his own money, a lot at a time. The number bought. */
function take(state: RailGameState, b: Baron, id: string, most: number, spend: number): number {
  const c = state.companies[id]!;
  let n = Math.floor(Math.min(most, publicShares(state, id) * 0.2, spend / (c.price * 1.03)));
  while (n >= 50 && buyCost(c, n) > spend) n = Math.floor(n * 0.8);
  if (n < 50) return 0;
  state.baronCash[b.id] = cashOf(state, b.id) - buyCost(c, n);
  printTrade(c, n, 'buy', true);
  c.stakes[b.id] = (c.stakes[b.id] ?? 0) + n;
  return n;
}

/** A reason with the man's name in it, for a story that has not named him yet. */
export function named(why: string, name: string): string {
  return why.replace(/\b(he|his)\b/i, (m) => (m.toLowerCase() === 'his' ? `${name}'s` : name));
}

/** Do it. Whether it came off. Mutates the state. */
function act(state: RailGameState, b: Baron, m: Choice, news: RailNews[]): boolean {
  const c = state.companies[m.road];
  const say = (text: string, kind: RailNews['kind'] = 'rivals') => news.push({ kind, ...(m.road ? { railroad: m.road } : {}), barons: [b.id], text: `${text} ${m.why}`.trim() });
  /** Told once in a few years, however long it goes on. */
  const once = (text: string) => {
    if (!lately(state, b, `told-${m.deed}:${m.road}`, TOLD_AGAIN)) say(text);
    note(state, b, `told-${m.deed}:${m.road}`);
  };
  switch (m.deed) {
    case 'buy':
      state.raids[b.id] = { target: m.road, months: 0, reported: 0 };
      if (watched(state, b.id)) news.push({ kind: 'market', tip: true, from: 'wire', railroad: m.road, text: `Word from your man at ${b.name}'s brokers. He is about to buy ${short(state, m.road)} shares, and has told nobody. ${m.why}` });
      return true;
    case 'lease':
      signLease(state, m.other!, m.road, news);
      Object.assign(news[news.length - 1]!, { barons: [b.id], text: `${news[news.length - 1]!.text} ${named(m.why, b.name)}` });
      for (const [k, r] of Object.entries(state.raids)) if (r.target === m.road) delete state.raids[k];
      return true;
    case 'build':
      return beginLine(state, b, news);
    case 'war': {
      c!.rateIndex = Math.max(RATE_RANGE.min, standardRate(state, m.road) * 0.82);
      // The aggressor holds the cut for months, whatever the others do.
      c!.warHold = 6 + Math.round(b.aims!.aggression * 8);
      say(`${b.name} opens a rate war. The ${short(state, m.road)} cuts its rates 18% to take traffic from the ${short(state, m.other!)}.`);
      hurt(state, state.companies[m.other!]!.controller, b.id, 'war', m.other);
      return true;
    }
    case 'suit': {
      state.baronCash[b.id] = cashOf(state, b.id) - suitCost(state, b);
      c!.injunction = { against: m.other!, months: SUIT_MONTHS };
      const you = m.other === PLAYER;
      news.push({ ...(you ? { pop: 'injunction' as const } : {}), kind: you ? 'scandal' : 'rivals', railroad: m.road, barons: [b.id, ...(you ? [] : [m.other!])],
        text: `${b.name} finds a judge who enjoins ${you ? `your ${short(state, m.road)} shares from voting` : `${whoName(state, m.other!)} from voting ${short(state, m.road)} shares or buying more`} for ${SUIT_MONTHS} months. ${m.why}` });
      hurt(state, m.other!, b.id, 'order', m.road);
      return true;
    }
    case 'hold': {
      const half = Math.floor(c!.shares / 2) + 1;
      if (!take(state, b, m.road, Math.min(c!.shares * 0.01, half - (c!.stakes[b.id] ?? 0)), idleOf(state, b) * 0.4)) return false;
      if (c!.stakes[b.id]! >= half) say(`${b.name} has put his idle money into ${short(state, m.road)} shares until he holds more than half of them. Nobody can vote him out of the road now.`);
      return true;
    }
    case 'invest': {
      const flush = isFlush(state, b, idleOf(state, b));
      const most = c!.shares * (flush ? FLUSH_INVESTS : INVESTS) - (c!.stakes[b.id] ?? 0);
      return take(state, b, m.road, Math.min(c!.shares * (flush ? 0.03 : 0.01), most), idleOf(state, b) * (flush ? 0.4 : 0.25)) > 0;
    }
    case 'sell': {
      const held = c!.stakes[b.id] ?? 0;
      const n = Math.min(held, Math.max(100, Math.ceil(Math.min(held * 0.34, c!.shares * 0.01))));
      state.baronCash[b.id] = cashOf(state, b.id) + sellProceeds(c!, n);
      printTrade(c!, n, 'sell', true);
      if (held === n) delete c!.stakes[b.id];
      else c!.stakes[b.id] = held - n;
      if (held * c!.price > NOTICED * sizeOf(state, b)) once(`${b.name} is selling his ${short(state, m.road)} shares.`);
      return true;
    }
    case 'dividend': {
      const more = m.other === 'more';
      c!.payout = Math.round((more ? Math.min(0.95, c!.payout + 0.1) : Math.max(0.5, c!.payout - 0.2)) * 100) / 100;
      say(`${b.name} has the ${short(state, m.road)} pay out ${more ? 'more' : 'less'} of what it earns.`);
      return true;
    }
  }
}

/** Why he would give up a purchase he is in the middle of, if he would. */
function givesUp(state: RailGameState, b: Baron, r: Raid): string | undefined {
  const c = state.companies[r.target];
  if (!c || r.months < 3) return undefined;
  if (outOfReach(state, b, r.target)) return `${c.controller === PLAYER ? 'You hold' : `${whoName(state, c.controller)} holds`} more than half of it.`;
  if (r.months >= 6 && votesWanting(state, b, r.target) > publicShares(state, r.target)) return 'There are not shares enough left on the market to win it.';
  const drawn = drawsIn(state, b);
  if (drawn && !nearly(state, b, r.target)) return `He is drawing in after ${drawn}.`;
  if (r.months >= 47) return 'Four years of buying have not won him the votes.';
  if (over(state, c) > 1.9) return 'The price has run away from him.';
  // With the votes all but in his hands he sits tight and waits for the meeting.
  if (r.months >= 6 && !nearly(state, b, r.target) && funds(state, b) < c.shares * 0.01 * c.price && cashOf(state, b.id) < keepsOf(state, b)) return 'His money has run out.';
  return undefined;
}

/** The rivals' month of decisions. Mutates the state. */
export function mindsMonth(state: RailGameState, news: RailNews[]): void {
  for (const b of worldOf(state).scenario.barons) {
    if (!b.aims || b.firm || !baronActive(state, b)) continue;
    const r = state.raids[b.id];
    const enough = r && givesUp(state, b, r);
    if (enough) {
      const c = state.companies[r.target]!;
      if (r.out || r.reported) news.push({ kind: 'rivals', railroad: r.target, barons: [b.id], text: `${b.name} gives up buying ${short(state, r.target)} shares, with ${pct((c.stakes[b.id] ?? 0) / c.shares)} of the road in his hands. ${enough}` });
      hurt(state, b.id, c.controller, 'beaten', r.target);
      note(state, b, `gave:${r.target}`);
      delete state.raids[b.id];
    }
    // One move of a kind a month, the best of it he can: one throw for each kind, and once he has begun a purchase or a war he does not begin another.
    const done = new Set<Deed>();
    for (const m of choicesOf(state, b)) {
      if (done.size >= DEEDS) break;
      if (done.has(m.deed)) continue;
      if (roll(state, `mind-${b.id}-${m.deed}`) >= PACE[m.deed] * unhurried(state, m.deed) * atYou(state, m) * temper(b, m.deed) * m.score * (m.spite ? SOONER : 1)) continue;
      if (!act(state, b, m, news)) {
        // A line put off is not asked about again for most of a year.
        if (m.deed === 'build') note(state, b, 'build:');
        continue;
      }
      note(state, b, `${m.deed}:${m.road}`);
      done.add(m.deed);
    }
  }
}

/** Whether a purchase of his has come to be talked of: he has been at it for months, or holds too big a block to hide. */
export const comesOut = (r: Raid, share: number): boolean => share >= OUT_BLOCK || (r.months >= OUT_MONTHS && share >= OUT_BLOCK * 0.4);

/** The man who asks for terms in a rate war, and why. Nothing when two boards settle it between them. */
export function whyPeace(state: RailGameState, roads: string[]): string {
  const { scenario } = worldOf(state);
  const months = Math.max(...roads.map((id) => state.companies[id]!.warMonths ?? 0));
  const men = roads.flatMap((id) => scenario.barons.filter((b) => b.id === state.companies[id]!.controller && b.aims).map((b) => ({ b, id })));
  const { b, id } = men.sort((x, y) => (y.b.aims!.pooling) - (x.b.aims!.pooling))[0] ?? {};
  if (!b || !id) return `The war had gone on for ${months} months.`;
  if (roads.every((x) => x === id || together(state, b.id, state.companies[x]!.controller))) return 'They have a common enemy, and agree to leave each other alone.';
  const drawn = drawsIn(state, b);
  if (drawn) return `${b.name} asked for terms after ${months} months of war. He is in no state to fight after ${drawn}.`;
  const goals = objectivesOf(state, b);
  const kinds = goals.map((o) => o.kind);
  const to = goals.find((o) => o.kind === 'through' && progressOn(state, b, o).value < 1)?.to;
  return `${b.name} asked for terms after ${months} months of war. ${kinds.includes('dividends') ? `He wants the ${short(state, id)}'s dividend back.` : to ? `He needs the money for his line to ${cityName(state, to)}.` : kinds.includes('build') ? 'He needs the money for the lines he means to build.' : 'It was costing him more than it won.'}`;
}

/** How ready a baron is to settle, by temper and by what the war does to what he is after. */
export function peaceMind(state: RailGameState, road: string, foe: string, pooling: number): number {
  const b = worldOf(state).scenario.barons.find((x) => x.id === state.companies[road]!.controller);
  if (!b?.aims) return pooling;
  const short8 = objectivesOf(state, b).some((o) => o.kind === 'dividends' && progressOn(state, b, o).value < 0.95);
  // A man who means to have the other road is in no hurry to let it recover.
  const after = wantsOf(state, b).get(foe)?.value ?? 0;
  // Nor does he make it easy for a man he has a score to settle with, unless he has been beaten himself.
  const other = state.companies[foe]!.controller;
  const feels = (drawsIn(state, b) ? 0.3 : 0) + (together(state, b.id, other) ? 0.5 : against(state, b.id, other) ? -0.2 : 0) - 0.35 * grudge(state, b, other);
  return clamp(pooling + feels + (short8 ? 0.25 : 0) + (interestCover(state.companies[road]!) < 1.4 ? 0.2 : 0) - (after >= 0.5 ? 0.3 : 0));
}

/** What he is said to have put into a line the bankers would not take. */
export const tookBonds = (sum: number): string => `The bankers would not take the bonds, so he takes ${coin(sum)} of them himself.`;
