import { Rng } from '../rng';
import { rivalWorksOf, theirContext, type RivalWorks } from './capitalists';
import { PLAYER } from './control';
import { hash } from './executives';
import { firmName } from './firmMarket';
import { dealFor, evenerFor, evenersOf, type Evener, type FreightAsk, type FreightBooks, type FreightDeal, type ShipTerms, type Trade } from './freightTerms';
import { grudge, hurt, poolBroken, revengeWhy, settled, SORE } from './grudges';
import { noteIllicit } from './illicit';
import { addedPart, monthIndex, planContext, planWorks, SIZES, WORKS_SPECS, worksFreight, worksOf, type PlanContext, type Works, type WorksKind, type WorksPlan } from './industry';
import { coin } from './money';
import { heirOf, objectivesOf } from './objectives';
import { haulTaper, STEADY_COST, type RebateDeal, type RebateMonth } from './operations';
import { LEGISLATURES } from './politics';
import { priced } from './prices';
import { exposureOdds, outOnYou, rebatesUnlawful, SHIPPER_SHARE, townTons } from './rebates';
import { canManage, trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { minded, watched } from './rivalMind';
import { lawfulStandard, poolOf, relativeRate, SLUMP, WAR_LEVEL } from './rivals';
import { BASE_COST } from './traffic';
import type { Baron } from './types';
import { interestCover } from './wrecking';
import { anyCompany, asWorks, spendFor } from './worksCompany';

// The works owners' schemes with the railroads. Until now it was always the
// road that went to the shipper. Here the owner of a works goes to the roads:
// you, a baron or the capitalists of some city. He asks for part of his
// charges back in secret, and gives one road all his freight for it. Where two
// roads could carry it he takes the one's letter to the other, and lets them
// bid. And the works of a trade together can agree with the roads that carry
// for them: so much to each, no cutting, and a tenth back for keeping the
// freight even. The Standard's refiners did all three. They gave the Lake
// Shore sixty carloads a day for a rebate, and in January 1872 the South
// Improvement Company was to give the Pennsylvania 45 percent of the oil and
// the Erie and the Central 27½ each, with a drawback on every barrel its
// rivals shipped. The oil country found out within weeks, and it was given up.
//
// A road answers by what the freight is worth to it and by what its master is
// after: one short of traffic gives in, a man who has given his word to a pool
// does not. It is all secret until it comes out. Every chance here is a hash
// of the month, so that the rest of the month runs as it would without it.

/** The steps a road's price is haggled in, and the most any road pays back. */
export const STEP = 0.05;
export const MOST_BACK = 0.3;
/** Months a bargain holds, and an agreement of a whole trade. */
export const TERM = 24;
export const EVEN_TERM = 36;
/** What the works in an agreement get back on their own freight, and with a drawback, on everyone else's. */
export const EVEN_CUT = 0.1;
export const EVEN_DRAWBACK = 0.05;
/** A works that pays the roads less than this a month, at the prices of 1865, is not worth a secret bargain to anyone. */
const LEAST_BILL = 700;
/** Tons a month that fill a train a day or so. They cost a road less to work. */
export const STEADY_TONS = 1500;
/** A road that could have this much more of a works' freight than it has is in the running for it. */
const IN_RUNNING = 0.15;
/** Months before an owner goes round the roads again, and the odds in a month that he does. */
const ROUND_REST = 12;
const ROUND_ODDS = 0.07;
/** Months a road's letter is good, and you have to answer. */
export const LETTER_MONTHS = 2;
/** Months before a road that has said no will hear a works again, where it has nothing new to show. */
const ASK_REST = 12;
/** Months a road will not deal with a works that broke its bargain with it. */
const BROKE_REST = 36;
/** What a road wants out of a bargain, against the freight it is about: more from a man who lives by his dividend, less from one short of traffic. */
const NEED = { plain: 0.03, dividend: 0.05, unlawful: 0.05, hungry: -0.08, fight: -0.05, own: -0.1, spread: 0.04 };
/** The least works in a trade for an agreement, and the least part of its freight a road must carry to be in it. */
const EVEN_FEWEST = 2;
const EVEN_ROAD = 0.08;
const EVEN_LEAST = 0.15;
/** A way to market counts where it has this much of the freight. */
const EVEN_WAY = 0.1;
/** Odds in a month that a trade gets one up, and months before it tries again. */
const EVEN_ODDS = 0.04;
const EVEN_REST = 24;
/** Nobody had thought of it before this. */
const EVEN_FROM = 1868;
/** Odds in a month that an agreement comes out, and what a drawback adds. */
const EVEN_OUT = 0.015;
const EVEN_OUT_DRAWBACK = 0.05;
/** A bargain between two others is less looked for than one of yours, and one that has paid less than this is not worth the ink. */
const OUT_OTHERS = 0.5;
const OUT_LEAST = 1500;
/** What it does to a state's mood when one does, and to your name if you were in it. */
const EVEN_MOOD = 0.1;
const EVEN_NOTORIETY = 6;
/** What your own bargain with another man's road does to your name when it comes out: a base, and a share for the cut. */
const OUT_NOTORIETY = 3;
const OUT_PER_CUT = 15;

export const TRADES: Record<Trade, { kinds: WorksKind[]; men: string; goods: string }> = {
  iron: { kinds: ['furnace', 'rollingmill'], men: 'ironmasters', goods: 'iron' },
  coal: { kinds: ['colliery'], men: 'coal operators', goods: 'coal' },
  lumber: { kinds: ['sawmill'], men: 'lumbermen', goods: 'lumber' },
  oil: { kinds: ['oilwells', 'refinery'], men: 'refiners', goods: 'oil' },
  flour: { kinds: ['flourmill'], men: 'millers', goods: 'flour' },
  cattle: { kinds: ['ranch', 'packing'], men: 'packers', goods: 'cattle' },
};
export const tradeOfKind = (kind: WorksKind): Trade | undefined => (Object.keys(TRADES) as Trade[]).find((t) => TRADES[t].kinds.includes(kind));

/** Whether the works owners deal with the roads on this map. The Trunk Line Wars try it first. */
export const freightHere = (state: Pick<RailGameState, 'scenarioId'>): boolean => minded(state);

const nowOf = (state: Pick<RailGameState, 'year' | 'month'>) => monthIndex(state.year, state.month);
const cents = (x: number) => Math.round(x * 20) / 20;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const listed = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const manOf = (state: RailGameState, who: string): Baron | undefined => worldOf(state).scenario.barons.find((b) => b.id === who);
/** A throw of the dice for one thing this month. What tells it from the next goes first, for the hash hardly changes when only its last letters do. */
const roll = (state: RailGameState, what: string): number => hash(`${what}|${nowOf(state)}|${state.seed}|a works owner and the roads`);
/** The same for what does not change within a year. */
const yearly = (state: RailGameState, what: string): number => hash(`${what}|${state.year}|${state.seed}|a works owner and the roads`);

export const emptyBooks = (): FreightBooks => ({ next: 1, deals: [], offers: [], asks: [], eveners: [], seen: {} });
const booksFor = (state: RailGameState): FreightBooks => (state.freight ??= emptyBooks());

// ---- The works --------------------------------------------------------------

/** A works by its number: yours, or another man's. */
export function worksBy(state: RailGameState, id: number): Works | undefined {
  if (id > 0) return worksOf(state).find((w) => w.id === id);
  const r = rivalWorksOf(state).find((x) => x.id === -id);
  return r && theirs(r);
}

/** Another man's works, with what of it was in its town's trade already. */
const theirs = (r: RivalWorks): Works => ({ ...asWorks(r), ...(r.localHands ? { localHands: r.localHands } : {}) });

/** Who owns a works: you, a baron, or nobody with a name. */
export function ownerOf(state: RailGameState, w: Pick<Works, 'id' | 'co'>): string {
  return w.id > 0 ? PLAYER : anyCompany(state, w.co)?.baron ?? '';
}

/** What a works goes by in a sentence. */
export function worksSaid(state: RailGameState, w: Pick<Works, 'id' | 'co' | 'name'>, start = false): string {
  const co = anyCompany(state, w.co);
  return co ? firmName(co, start) : w.name;
}
const saidBy = (state: RailGameState, id: number, start = false): string => {
  const w = worksBy(state, id);
  return w ? worksSaid(state, w, start) : start ? 'A works' : 'a works';
};

/** A works' freight as the roads see it, and what would become of it on other terms. */
export interface Look {
  state: RailGameState;
  w: Works;
  plan: WorksPlan;
  /** What it pays the roads a month. */
  bill: number;
  steady: boolean;
  /** Its month with all its freight promised to one road, for part of the charges back. */
  on: (road: string, cut: number) => WorksPlan;
  /** Its month on any terms. */
  under: (terms: ShipTerms) => WorksPlan;
}

export function lookAt(state: RailGameState, w: Works, ctx: PlanContext = w.id > 0 ? planContext(state, worldOf(state)) : theirContext(state, worldOf(state))): Look {
  const base = { ...ctx, terms: undefined };
  const plan = planWorks(base, w);
  const seen = new Map<string, WorksPlan>();
  const under = (terms: ShipTerms) => planWorks({ ...base, terms: new Map([[w.id, terms]]) }, w);
  return {
    under,
    state, w, plan, bill: Object.values(plan.carriers).reduce((s, v) => s + v, 0), steady: plan.shipments.reduce((s, x) => s + x.volume, 0) >= STEADY_TONS,
    on: (road, cut) => {
      const k = `${road}|${cut}`;
      if (!seen.has(k)) seen.set(k, under({ roads: { [road]: 1 }, cut }));
      return seen.get(k)!;
    },
  };
}

/** A road that carries for a works or could: its part of what the works pays now, and the part it could have. */
export interface Runner { road: string; now: number; could: number }

/** The roads in the running for a works' freight, the one that has most of it first. */
export function runnersFor(look: Look): Runner[] {
  const { state, plan, bill } = look;
  if (bill <= 0) return [];
  const roads = new Set(plan.shipments.flatMap((s) => s.options.flatMap((o) => o.route.legs.map((l) => l.railroad))));
  return [...roads].filter((id) => state.companies[id]).map((road) => {
    const now = (plan.carriers[road] ?? 0) / bill;
    const all = look.on(road, 0);
    const whole = Object.values(all.carriers).reduce((s, v) => s + v, 0);
    return { road, now, could: whole > 0 ? Math.max(now, (all.carriers[road] ?? 0) / whole) : now };
  }).filter((r) => r.could >= IN_RUNNING).sort((a, b) => b.now - a.now || b.could - a.could);
}

/** What a works' freight brings a road in a year, and what it costs the road to carry. */
function worthTo(look: Look, plan: WorksPlan, road: string, steady: boolean): { gets: number; keeps: number } {
  const { state } = look;
  let work = 0;
  for (const s of plan.shipments) for (const o of s.options) {
    const taper = Math.sqrt(haulTaper(o.route.miles));
    for (const l of o.route.legs) if (l.railroad === road) work += s.volume * o.share * l.miles * BASE_COST[s.freight] * taper;
  }
  const rr = worldOf(state).network.railroads.get(road);
  const gets = 12 * (plan.carriers[road] ?? 0);
  return { gets, keeps: gets - ((12 * work) / 100) * state.costLevel * (rr?.costFactor ?? 1) * (steady ? STEADY_COST : 1) };
}

// ---- How a road answers -----------------------------------------------------

export interface Letter { road: string; cut: number }
/** The part of the charges a road would pay back, nothing where it refuses, and why. */
export interface Answer { cut: number; why: string }

/** What has a road taking freight at almost any price, if anything has. */
export function shortOfTraffic(state: RailGameState, id: string): string | undefined {
  const c = state.companies[id]!;
  if ((c.warMonths ?? 0) >= 2) return 'The rate war has left it short of money, and it will take freight at almost any price.';
  if (state.economy < SLUMP) return 'Trade is slack and its trains run half empty.';
  if (interestCover(c) < 1.5) return 'It needs every dollar it can find to pay its bondholders.';
  const year = trailing(c.results).gross;
  const before = c.results.slice(-24, -12);
  if (before.length === 12 && year < 0.95 * before.reduce((s, r) => s + r.gross, 0)) return 'It carries less than it did a year ago.';
  return undefined;
}

/** The most a road would pay a works back for all its freight, where another road has written to it or nobody has. */
export function mostFor(look: Look, road: string, rival?: Letter): Answer {
  const { state, w } = look;
  const c = state.companies[road]!;
  const man = manOf(state, c.controller);
  const no = (why: string): Answer => ({ cut: 0, why });
  const who = ownerOf(state, w);
  if (c.receivership > 0) return no('A receiver has it, and he may not bargain with anyone.');
  if ((state.freight?.seen[`broke:${w.id}|${road}`] ?? -Infinity) > nowOf(state) - BROKE_REST) return no('It has not forgotten the last bargain, and how it was broken.');
  if (evenersOf(state, road).some((e) => TRADES[e.trade].kinds.includes(w.kind))) return no('It has agreed with the rest of the trade to share the freight out, and will not go behind them.');
  if (man && who && grudge(state, man, who) >= SORE) return no(revengeWhy(state, man, who));
  if (poolOf(state, road) && (man?.aims?.pooling ?? 0.6) >= 0.5) return no(man ? `${man.name} has given his word to the pool, and keeps it.` : 'It is in a pool, and its board keeps to the tariff.');
  const now = worthTo(look, look.plan, road, false);
  const stake = Math.max(now.gets, worthTo(look, look.on(road, 0), road, false).gets);
  if (stake <= 0) return no('It cannot carry the freight.');
  const otherwise = rival ? worthTo(look, look.on(rival.road, rival.cut), road, false) : now;
  const own = !!man && who === man.id;
  const hungry = shortOfTraffic(state, road);
  const has = Object.entries(look.plan.carriers).sort((a, b) => b[1] - a[1])[0]?.[0];
  const foe = rival?.road ?? (has !== road ? has : undefined);
  const fights = (man?.aims?.aggression ?? 0) >= 0.7 && !!foe && state.companies[foe]?.controller !== c.controller;
  const need = NEED.plain + (own ? NEED.own : 0) + (hungry ? NEED.hungry : 0) + (fights ? NEED.fight : 0) + (rebatesUnlawful(state) ? NEED.unlawful : 0)
    + (man && objectivesOf(state, man).some((o) => o.kind === 'dividends') ? NEED.dividend : 0) + NEED.spread * (yearly(state, `mind|${road}|${w.id}`) - 0.5);
  for (let cut = MOST_BACK; cut >= STEP - 1e-9; cut = cents(cut - STEP)) {
    if (worthTo(look, look.on(road, cut), road, look.steady).keeps - otherwise.keeps < need * stake) continue;
    return { cut, why: own ? 'The works are his own.' : hungry ?? (fights && man ? `${man.name} would carry it for next to nothing to take it from the ${short(state, foe!)}.`
      : rival && now.gets > otherwise.gets ? `It would sooner have the freight at that price than see the ${short(state, rival.road)} take it.`
        : has && has !== road ? `It is freight the ${short(state, has)} has now.` : 'Full trains every day are worth the price to it.') };
  }
  if (!rival && now.gets > 0.8 * stake) return no('It has the freight already, and no other road has offered for it.');
  if (man && objectivesOf(state, man).some((o) => o.kind === 'dividends')) return no(`${man.name} holds his rates up for the sake of the dividend.`);
  return no('At any lower price it would cost more to carry than it brings in.');
}

/** What a road writes back when it is asked, holding something in hand where nobody else has written. */
export function bidOf(look: Look, road: string, letter?: Letter): Answer {
  const most = mostFor(look, road, letter);
  if (most.cut < STEP) return most;
  if (!letter) return { ...most, cut: Math.max(STEP, cents(most.cut - STEP)) };
  if (most.cut >= letter.cut + STEP - 1e-9) return { ...most, cut: cents(letter.cut + STEP) };
  // The road that has the freight need only match the other to keep it.
  const has = (look.plan.carriers[road] ?? 0) >= (look.plan.carriers[letter.road] ?? 0);
  if (has && most.cut >= letter.cut - 1e-9) return { ...most, cut: letter.cut };
  return { cut: 0, why: `It will not go lower than the ${short(look.state, letter.road)} has.` };
}

// ---- Bargains -----------------------------------------------------------------

/** Whether a bargain is between two others, and you have heard of it. */
const hears = (s: RailGameState, men: (string | undefined)[]): boolean => men.some((m) => !!m && watched(s, m));

/** Sign a works' freight over to a road. Mutates the state. */
function sign(look: Look, road: string, cut: number): FreightDeal {
  const { state, w } = look;
  const f = booksFor(state);
  const now = nowOf(state);
  const from = Object.entries(look.plan.carriers).sort((a, b) => b[1] - a[1])[0]?.[0];
  // A town's own works is in its town's trade already, and its part of that trade is what the terms are for.
  const inTown = 1 - addedPart(w, state.scenarioId);
  const all = inTown > 0 ? townTons(state, w.city, worksFreight(w.kind, state.scenarioId)) * 1000 : 0;
  const d: FreightDeal = {
    id: f.next++, works: w.id, railroad: road, cut: cents(cut), since: now, until: now + TERM, paid: 0,
    ...(all > 0 ? { part: Math.round(Math.min(SHIPPER_SHARE, (12 * inTown * look.plan.byRail) / all) * 1000) / 1000 } : {}),
    ...(from && from !== road ? { from } : {}),
  };
  f.deals.push(d);
  f.offers = f.offers.filter((o) => o.works !== w.id);
  f.asks = f.asks.filter((a) => a.works !== w.id || a.even);
  return d;
}

/** Your road's or your works' part in a bargain, if you have one. */
export const inOn = (s: RailGameState, d: Pick<FreightDeal, 'works' | 'railroad'>): 'works' | 'road' | undefined => (d.works > 0 ? 'works' : s.companies[d.railroad]?.controller === PLAYER ? 'road' : undefined);

/** Two others have made a bargain. You hear of it only through a man of yours. Mutates the state. */
function quietly(state: RailGameState, look: Look, d: FreightDeal, why: string, news: RailNews[]): void {
  const master = state.companies[d.railroad]!.controller;
  const owner = ownerOf(state, look.w);
  if (!hears(state, [master, owner])) return;
  d.known = true;
  news.push({
    kind: 'rivals', railroad: d.railroad, from: 'wire', barons: [...new Set([master, owner].filter((x) => !!manOf(state, x)))],
    text: `Your clerk at the telegraph office reads that the ${short(state, d.railroad)} will pay ${worksSaid(state, look.w)} back ${pct(d.cut)} of its freight charges, in secret${d.from ? `, and takes the freight from the ${short(state, d.from)}` : ''}. ${why}`,
  });
}

/** Another man's works lets the roads bid for its freight, and takes the best of it. None of them is yours. Mutates the state. */
export function auction(look: Look, runners: Runner[], news: RailNews[]): FreightDeal | undefined {
  const { state } = look;
  const [has, ...rest] = runners;
  if (!has) return undefined;
  const others = rest.filter((r) => r.could - r.now >= IN_RUNNING && state.companies[r.road]!.controller !== state.companies[has.road]!.controller).slice(0, 3)
    .map((r) => ({ road: r.road, ...mostFor(look, r.road) })).filter((r) => r.cut >= STEP).sort((a, b) => b.cut - a.cut);
  const best = others[0];
  let deal: FreightDeal;
  let why: string;
  if (!best) {
    const a = mostFor(look, has.road);
    if (a.cut < STEP) return undefined;
    deal = sign(look, has.road, Math.max(STEP, a.cut / 2));
    why = a.why;
  } else {
    const stay = mostFor(look, has.road, best);
    if (stay.cut >= best.cut) { deal = sign(look, has.road, best.cut); why = stay.why; } else {
      deal = sign(look, best.road, Math.min(best.cut, Math.max(stay.cut, others[1]?.cut ?? 0) + STEP));
      why = best.why;
    }
  }
  quietly(state, look, deal, why, news);
  return deal;
}

/** The works owners who go round the roads this month. Mutates the state. */
function rounds(state: RailGameState, news: RailNews[]): void {
  const f = booksFor(state);
  const now = nowOf(state);
  let ctx: PlanContext | undefined;
  for (const r of rivalWorksOf(state)) {
    const id = -r.id;
    if (r.building > 0 || r.sale || WORKS_SPECS[r.kind].trade || dealFor(state, id) || evenerFor(state, id) || f.asks.some((a) => a.works === id)) continue;
    if (now - (f.seen[`go:${id}`] ?? -Infinity) < ROUND_REST || roll(state, `go|${r.id}`) >= ROUND_ODDS) continue;
    const look = lookAt(state, theirs(r), (ctx ??= theirContext(state, worldOf(state))));
    if (look.bill < priced(state, LEAST_BILL)) continue;
    f.seen[`go:${id}`] = now;
    const runners = runnersFor(look);
    const has = runners[0];
    if (!has) continue;
    // A baron ships by his own road where he can, on what terms he likes.
    const owner = ownerOf(state, look.w);
    const own = owner && runners.find((x) => state.companies[x.road]!.controller === owner && x.could >= 0.3);
    if (own) {
      quietly(state, look, sign(look, own.road, 2 * STEP), 'The works and the road are both his.', news);
      continue;
    }
    const mine = runners.filter((x) => canManage(state, x.road) && (x === has || x.could - x.now >= IN_RUNNING))[0];
    if (!mine) { auction(look, runners, news); continue; }
    if (dealtByYou(state, id)) continue;
    // A road of yours is in it: he tries the others first, and comes to you with the best of what they say.
    const others = runners.filter((x) => state.companies[x.road]!.controller !== PLAYER && (x === has || x.could - x.now >= IN_RUNNING)).slice(0, 3)
      .map((x) => ({ road: x.road, ...bidOf(look, x.road) })).sort((a, b) => b.cut - a.cut);
    const best = others.find((x) => x.cut >= STEP);
    // With nobody else to go to he has only his full trains to bargain with.
    if (mine === has && !best && !look.steady) continue;
    const rival = best ?? (mine === has ? undefined : others.find((x) => x.road === has.road));
    f.asks.push({ id: f.next++, made: now, works: id, railroad: mine.road, cut: best ? Math.min(MOST_BACK, cents(best.cut + STEP)) : 2 * STEP, ...(rival ? { rival: rival.road } : {}), ...(best ? { bid: best.cut } : {}) });
    news.push({ kind: 'personal', railroad: mine.road, text: `${worksSaid(state, look.w, true)} asks your ${short(state, mine.road)} for part of its freight charges back, in private.${best ? ` It shows you a letter from the ${short(state, best.road)}.` : ''}` });
  }
}

/** Whether the town's great shipper of the same freight has a bargain with you already, so that the works comes under it. */
const dealtByYou = (state: RailGameState, id: number): boolean => {
  const w = worksBy(state, id);
  return !!w && !!state.rebates?.deals.some((d) => d.works === undefined && d.city === w.city && d.freight === worksFreight(w.kind, state.scenarioId));
};

// ---- Asked of you --------------------------------------------------------------

export const asksOf = (state: Pick<RailGameState, 'freight'>, road?: string): FreightAsk[] => (state.freight?.asks ?? []).filter((a) => road === undefined || a.railroad === road);

/** What each answer to an owner would mean to your road: what it would keep a year of his freight after the cost of carrying it, against what comes of refusing him. */
export function askTerms(state: RailGameState, a: FreightAsk): { bill: number; now: number; cuts: { cut: number; gain: number }[]; look: Look } | null {
  const w = worksBy(state, a.works);
  if (!w || !state.companies[a.railroad]) return null;
  const look = lookAt(state, w);
  const refuse = a.rival && a.bid ? worthTo(look, look.on(a.rival, a.bid), a.railroad, false) : worthTo(look, look.plan, a.railroad, false);
  const cuts = [STEP, 2 * STEP, 3 * STEP, 4 * STEP, 5 * STEP, 6 * STEP].map(cents).map((cut) => ({ cut, gain: Math.round(worthTo(look, look.on(a.railroad, cut), a.railroad, look.steady).keeps - refuse.keeps) }));
  return { bill: look.bill, now: runnersFor(look).find((r) => r.road === a.railroad)?.now ?? 0, cuts, look };
}

/** Answer an owner: the part of his charges your road will pay back, or nothing. Mutates the state. */
export function answerFreight(state: RailGameState, id: number, cut: number, news: RailNews[]): boolean {
  const f = booksFor(state);
  const a = f.asks.find((x) => x.id === id && !x.even);
  const w = a && worksBy(state, a.works);
  if (!a || !w || (cut !== 0 && !(cut >= STEP - 1e-9 && cut <= MOST_BACK + 1e-9))) return false;
  f.asks = f.asks.filter((x) => x !== a);
  const look = lookAt(state, w);
  const road = short(state, a.railroad);
  const who = worksSaid(state, w, true);
  const rival = a.rival && state.companies[a.rival] ? a.rival : undefined;
  const lost = (d: FreightDeal, how: string) => {
    d.known = true;
    news.push({ kind: 'personal', railroad: a.railroad, text: `${who} ${how}. Its freight goes by the ${short(state, d.railroad)} from now on, for ${pct(d.cut)} back.` });
  };
  if (cut < STEP) {
    if (rival && a.bid) lost(sign(look, rival, a.bid), `takes the ${short(state, rival)}'s offer`);
    else news.push({ kind: 'personal', railroad: a.railroad, text: `You refuse ${worksSaid(state, w)}. It has nobody else to go to, and goes on paying the tariff.` });
    return true;
  }
  const back = rival ? bidOf(look, rival, { road: a.railroad, cut }) : undefined;
  const best = Math.max(a.bid ?? 0, back?.cut ?? 0);
  // The other road may better your price. At the same price he stays with the road that has him.
  const stays = rival && (look.plan.carriers[rival] ?? 0) > (look.plan.carriers[a.railroad] ?? 0);
  if (rival && (best > cut + 1e-9 || (stays && best >= cut - 1e-9 && best > 0))) {
    lost(sign(look, rival, best), `takes your letter to the ${short(state, rival)}, which ${best > cut + 1e-9 ? 'betters' : 'matches'} it`);
    return true;
  }
  if (!rival && cut < a.cut - STEP - 1e-9) {
    news.push({ kind: 'personal', railroad: a.railroad, text: `${who} calls ${pct(cut)} an insult, and goes on paying the tariff.` });
    return true;
  }
  sign(look, a.railroad, cut);
  news.push({ kind: 'personal', railroad: a.railroad, text: `${who} gives your ${road} all the freight it can carry for ${TERM / 12} years, and gets ${pct(cut)} of its charges back in cash each month. The posted tariff does not change.` });
  return true;
}

// ---- What your works can ask --------------------------------------------------

/** A road your works can go to, as its page shows it. */
export interface RoadRow extends Runner { letter?: number; problem: string | null }

const bestLetter = (state: RailGameState, works: number, but?: string): Letter | undefined => (state.freight?.offers ?? []).filter((o) => o.works === works && o.railroad !== but).map((o) => ({ road: o.railroad, cut: o.cut })).sort((a, b) => b.cut - a.cut)[0];

/** Why your works cannot bargain with any road now, or null. */
export function worksBarred(state: RailGameState, id: number): string | null {
  if (!freightHere(state)) return 'Not here.';
  if (state.finished) return 'The game is over.';
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return 'No such works.';
  if (WORKS_SPECS[w.kind].trade) return 'It ships nothing of its own.';
  if (w.building > 0) return 'It is not open yet.';
  if (dealFor(state, id)) return 'Its freight is promised already.';
  if (state.rebates?.deals.some((d) => d.works === id)) return 'Your own road pays it back already.';
  if (evenerFor(state, id)) return 'It ships under the agreement of its trade.';
  return null;
}

/** Why your works cannot ask a road for terms now, or null. */
export function askProblem(state: RailGameState, id: number, road: string, look?: Look): string | null {
  const barred = worksBarred(state, id);
  if (barred) return barred;
  if (!state.companies[road]) return 'No such road.';
  if (state.companies[road]!.controller === PLAYER) return 'The road is yours. Its Back room can pay your works a rebate.';
  const w = worksOf(state).find((x) => x.id === id)!;
  if (!runnersFor(look ?? lookAt(state, w)).some((r) => r.road === road)) return 'It carries none of the works\' freight, and could not.';
  const seen = state.freight?.seen ?? {};
  const at = seen[`ask:${id}|${road}`];
  if (at !== undefined && nowOf(state) - at < ASK_REST) {
    const best = bestLetter(state, id, road);
    if (!best || Math.round(best.cut * 100) <= (seen[`shown:${id}|${road}`] ?? 0)) return 'It has given its answer. Bring it a better letter from another road.';
  }
  return null;
}

/** The roads your works could go to, with their letters. */
export function roadsFor(state: RailGameState, id: number): { rows: RoadRow[]; look: Look } | null {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w || w.building > 0 || WORKS_SPECS[w.kind].trade || !freightHere(state)) return null;
  const look = lookAt(state, w);
  const rows = runnersFor(look).map((r) => {
    const letter = state.freight?.offers.find((o) => o.works === id && o.railroad === r.road)?.cut;
    return { ...r, ...(letter !== undefined ? { letter } : {}), problem: askProblem(state, id, r.road, look) };
  });
  return { rows: rows.slice(0, 6), look };
}

/** Your works asks a road for terms, showing it the best letter you have from another. Mutates the state; the caller checks askProblem. */
export function askFreight(state: RailGameState, id: number, road: string, news: RailNews[]): void {
  const f = booksFor(state);
  const w = worksOf(state).find((x) => x.id === id)!;
  const letter = bestLetter(state, id, road);
  const a = bidOf(lookAt(state, w), road, letter);
  f.seen[`ask:${id}|${road}`] = nowOf(state);
  f.seen[`shown:${id}|${road}`] = letter ? Math.round(letter.cut * 100) : 0;
  const shown = letter ? `You show the ${short(state, road)} the ${short(state, letter.road)}'s letter. ` : '';
  const barons = manOf(state, state.companies[road]!.controller) ? [state.companies[road]!.controller] : [];
  if (a.cut < STEP) {
    news.push({ kind: 'personal', railroad: road, tab: 'industry', barons, text: `${shown}The ${short(state, road)} will pay ${w.name} nothing back. ${a.why}` });
    return;
  }
  f.offers = f.offers.filter((o) => o.works !== id || o.railroad !== road);
  f.offers.push({ works: id, railroad: road, cut: a.cut, at: nowOf(state) });
  news.push({ kind: 'personal', railroad: road, tab: 'industry', barons, text: `${shown}The ${short(state, road)} writes that it will pay ${w.name} back ${pct(a.cut)} of its charges for all its freight. ${a.why}` });
}

/** Take a road's letter for your works. Mutates the state. */
export function signFreight(state: RailGameState, id: number, road: string, news: RailNews[]): boolean {
  const o = state.freight?.offers.find((x) => x.works === id && x.railroad === road);
  const w = worksOf(state).find((x) => x.id === id);
  if (!o || !w || worksBarred(state, id) || !state.companies[road]) return false;
  const d = sign(lookAt(state, w), road, o.cut);
  news.push({ kind: 'personal', railroad: road, tab: 'industry', text: `${w.name} gives the ${short(state, road)} all the freight it can carry for ${TERM / 12} years, and gets ${pct(d.cut)} of its charges back. Nobody else is to know.` });
  return true;
}

/** Break off a bargain of yours, on either side. Mutates the state. */
export function endFreight(state: RailGameState, id: number, news: RailNews[]): boolean {
  const f = state.freight;
  const d = f?.deals.find((x) => x.id === id);
  if (!f || !d || !inOn(state, d)) return false;
  f.deals = f.deals.filter((x) => x !== d);
  if (d.works > 0) f.seen[`broke:${d.works}|${d.railroad}`] = nowOf(state);
  // A works you have dropped is on the road again within a few months.
  else f.seen[`go:${d.works}`] = nowOf(state) - ROUND_REST;
  news.push({ kind: 'personal', railroad: d.railroad, text: d.works > 0 ? `${saidBy(state, d.works, true)} breaks its bargain with the ${short(state, d.railroad)}, and pays the tariff again. The road will not deal with it for ${BROKE_REST / 12} years.` : `Your ${short(state, d.railroad)} pays ${saidBy(state, d.works)} nothing back from now on. It will look for another road.` });
  return true;
}

// ---- The agreement of a whole trade ---------------------------------------------

/** Who would come into an agreement of a trade, and who would not. */
export interface EvenPlan {
  trade: Trade;
  works: number[];
  /** Each road that carries enough of the freight, with its part of it and its answer. Yours have none yet. */
  roads: { road: string; part: number; yes?: boolean; why: string; against: string[] }[];
}

/** Of the roads that say yes, those with another among them to agree with: a road and the one it hands its freight to have nothing to share out. */
export const agreeing = (plan: EvenPlan, roads: string[]): string[] => roads.filter((id) => plan.roads.find((r) => r.road === id)?.against.some((x) => roads.includes(x)));

/** Whether a road would come into an agreement with the others that carry a trade's freight. */
function roadComes(state: RailGameState, road: string, others: string[], more: boolean): { yes: boolean; why: string } {
  const c = state.companies[road]!;
  const man = manOf(state, c.controller);
  if (c.receivership > 0) return { yes: false, why: 'A receiver has it.' };
  const sore = man && others.map((id) => state.companies[id]!.controller).find((who) => who !== man.id && grudge(state, man, who) >= SORE);
  if (man && sore) return { yes: false, why: revengeWhy(state, man, sore) };
  const war = Math.max(0, ...[road, ...others].map((id) => state.companies[id]!.warMonths ?? 0)) >= 3;
  const hungry = shortOfTraffic(state, road);
  const will = (man?.aims?.pooling ?? 0.6) - 0.3 * (man?.aims?.aggression ?? 0.25) + (war ? 0.2 : 0) + (hungry ? 0.15 : 0) + (more ? 0.3 : 0) + 0.1 * (yearly(state, `even|${road}`) - 0.5);
  if (will >= 0.45) return { yes: true, why: war ? 'It is tired of cutting rates.' : more ? 'It would carry more by the agreement than it does now.' : hungry ?? 'It would sooner have a sure part of the freight than fight for all of it.' };
  return { yes: false, why: man ? `${man.name} thinks he would carry more on his own terms.` : 'Its board will not tie its hands.' };
}

/** The pairs of roads that go against each other for a works' freight: each on a way of its own to the same market. */
function against(plan: WorksPlan, pairs: Set<string>): void {
  for (const s of plan.shipments) {
    const ways = s.options.filter((o) => o.share >= EVEN_WAY).map((o) => new Set(o.route.legs.map((l) => l.railroad)));
    for (const a of ways) for (const z of ways) if (a !== z) for (const x of a) if (!z.has(x)) for (const y of z) if (!a.has(y)) pairs.add(`${x}|${y}`);
  }
}

/** Who carries a trade's freight, and whether they would share it out. Null where there is nothing to agree about. */
export function evenPlan(state: RailGameState, trade: Trade, ctx?: PlanContext): EvenPlan | null {
  if (!freightHere(state) || rebatesUnlawful(state) || state.year < EVEN_FROM || state.freight?.eveners.some((e) => e.trade === trade)) return null;
  const kinds = TRADES[trade].kinds;
  const all = [...worksOf(state), ...rivalWorksOf(state).filter((r) => !r.sale).map(theirs)].filter((w) => kinds.includes(w.kind) && w.building <= 0);
  if (all.length < EVEN_FEWEST) return null;
  const others = ctx ?? theirContext(state, worldOf(state));
  const own = worksOf(state).length ? planContext(state, worldOf(state)) : others;
  const paid = new Map<string, number>();
  const works: number[] = [];
  const pairs = new Set<string>();
  for (const w of all) {
    const p = planWorks({ ...(w.id > 0 ? own : others), terms: undefined }, w);
    if (!p.shipments.length) continue;
    works.push(w.id);
    against(p, pairs);
    for (const [id, v] of Object.entries(p.carriers)) if (state.companies[id]) paid.set(id, (paid.get(id) ?? 0) + v);
  }
  if (works.length < EVEN_FEWEST || new Set(works.map((id) => ownerKey(state, id))).size < 2) return null;
  const total = [...paid.values()].reduce((s, v) => s + v, 0);
  const big = [...paid].filter(([, v]) => v >= EVEN_ROAD * total).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id);
  // They must run against each other, and not be one man's.
  const foes = (id: string) => big.filter((k) => pairs.has(`${id}|${k}`) && state.companies[k]!.controller !== state.companies[id]!.controller);
  const roads = big.filter((id) => foes(id).length);
  if (roads.length < 2) return null;
  const least = EVEN_LEAST * total;
  const sum = roads.reduce((s, id) => s + Math.max(least, paid.get(id)!), 0);
  return {
    trade, works,
    roads: roads.map((road) => ({
      road, part: Math.round((Math.max(least, paid.get(road)!) / sum) * 1000) / 1000, against: foes(road),
      ...(state.companies[road]!.controller === PLAYER ? { why: '' } : roadComes(state, road, roads.filter((x) => x !== road), paid.get(road)! < least)),
    })),
  };
}

/** The company or the men a works belongs to, for telling one owner from another. */
const ownerKey = (state: RailGameState, id: number): string => {
  const w = worksBy(state, id)!;
  return ownerOf(state, w) || (w.co !== undefined ? `co:${w.co}` : `men:${rivalWorksOf(state).find((r) => r.id === -id)?.owner ?? id}`);
};
/** Whether another owner's works would come in under a leader. */
const comesIn = (state: RailGameState, id: number): boolean => (dealFor(state, id)?.cut ?? 0) <= EVEN_CUT && yearly(state, `even-works|${id}`) < 0.85;

/** How the freight is shared out among the roads that come in. */
function splitOf(plan: EvenPlan | null, roads: string[]): Record<string, number> {
  const part = (id: string) => plan?.roads.find((r) => r.road === id)?.part ?? EVEN_LEAST;
  const sum = roads.reduce((s, id) => s + part(id), 0);
  // In whole hundredths, with what is left over to the first.
  const out = Object.fromEntries(roads.map((id) => [id, Math.round((part(id) / sum) * 100) / 100]));
  const [first] = [...roads].sort((x, y) => part(y) - part(x));
  if (first) out[first] = Math.round((1 - roads.filter((id) => id !== first).reduce((s, id) => s + out[id]!, 0)) * 100) / 100;
  return out;
}

/** Put an agreement in force. Mutates the state. */
function even(state: RailGameState, p: { trade: Trade; works: number[]; roads: string[]; drawback?: number }, lead: number): Evener {
  const f = booksFor(state);
  const now = nowOf(state);
  const e: Evener = {
    id: f.next++, trade: p.trade, lead, works: p.works, roads: splitOf(evenPlan(state, p.trade), p.roads), cut: EVEN_CUT,
    ...(p.drawback ? { drawback: p.drawback } : {}), since: now, until: now + EVEN_TERM, paid: 0,
  };
  f.eveners.push(e);
  f.deals = f.deals.filter((d) => !p.works.includes(d.works));
  f.offers = f.offers.filter((o) => !p.works.includes(o.works));
  f.asks = f.asks.filter((a) => !p.works.includes(a.works) && a.even?.trade !== p.trade);
  // Nobody cuts against the others while it lasts, so the rates go back to the standard.
  for (const id of p.roads) {
    const c = state.companies[id]!;
    c.rateIndex = Math.max(c.rateIndex, lawfulStandard(state, id));
    c.warMonths = 0;
    if (c.warHold) c.warHold = 0;
  }
  settled(state, p.roads);
  return e;
}

/** The terms of an agreement in a sentence. */
export function evenSaid(state: RailGameState, e: Pick<Evener, 'trade' | 'roads' | 'cut' | 'drawback'>): string {
  const parts = Object.entries(e.roads).sort((a, b) => b[1] - a[1]).map(([id, x]) => `${pct(x)} to the ${short(state, id)}`);
  return `The ${TRADES[e.trade].goods} is shared out, ${listed(parts)}. No road cuts its rates, and the works get ${pct(e.cut)} of their charges back${e.drawback ? ` with ${pct(e.drawback)} of what every other shipper pays` : ''}.`;
}

/** The trades that get up an agreement this month. Mutates the state. */
function evens(state: RailGameState, news: RailNews[]): void {
  const f = booksFor(state);
  const now = nowOf(state);
  for (const trade of Object.keys(TRADES) as Trade[]) {
    if (now - (f.seen[`even:${trade}`] ?? -Infinity) < EVEN_REST || roll(state, `even|${trade}`) >= EVEN_ODDS || f.asks.some((a) => a.even?.trade === trade)) continue;
    const plan = evenPlan(state, trade);
    if (!plan) continue;
    f.seen[`even:${trade}`] = now;
    const joined = plan.works.filter((id) => id < 0 && comesIn(state, id));
    if (joined.length < 2) continue;
    const size = (id: number) => SIZES[worksBy(state, id)!.size]!.scale;
    const lead = [...joined].sort((a, b) => size(b) - size(a))[0]!;
    // Yours are counted in until you have answered.
    const all = agreeing(plan, plan.roads.filter((r) => r.yes !== false).map((r) => r.road));
    const mine = all.filter((id) => state.companies[id]!.controller === PLAYER);
    const roads = all.filter((id) => !mine.includes(id));
    const yours = plan.works.filter((id) => id > 0);
    // One in three of them is greedy enough to want a drawback too.
    const drawback = roll(state, `drawback|${trade}`) < 0.35 ? EVEN_DRAWBACK : undefined;
    const terms = { trade, works: joined, roads, ...(drawback ? { drawback } : {}) };
    if (all.length < 2) continue;
    if (mine.length || yours.length) {
      f.asks.push({ id: f.next++, made: now, works: lead, railroad: mine[0] ?? '', cut: EVEN_CUT, even: terms });
      news.push({ kind: 'personal', ...(mine[0] ? { railroad: mine[0] } : {}), text: `${saidBy(state, lead, true)} is getting up an agreement of the ${TRADES[trade].men} with the railroads, to share out the freight and hold the rates. It asks you to come in.` });
      continue;
    }
    if (joined.length < EVEN_FEWEST) continue;
    const e = even(state, terms, lead);
    if (!hears(state, [...Object.keys(e.roads).map((id) => state.companies[id]!.controller), ownerOf(state, worksBy(state, lead)!)])) continue;
    e.known = true;
    news.push({ kind: 'rivals', from: 'wire', barons: mastersOf(state, e), text: `Your clerk at the telegraph office reads of a secret agreement between the ${TRADES[trade].men} and the railroads. ${evenSaid(state, e)}` });
  }
}

const mastersOf = (state: RailGameState, e: Pick<Evener, 'roads' | 'works'>): string[] => [...new Set([...Object.keys(e.roads).map((id) => state.companies[id]?.controller ?? ''), ...e.works.map((id) => { const w = worksBy(state, id); return w ? ownerOf(state, w) : ''; })])].filter((x) => !!manOf(state, x));

/** What part you have in an agreement, or would have. */
export function yoursIn(state: RailGameState, e: { roads: string[]; works: number[] }): { roads: string[]; works: number[] } {
  return { roads: e.roads.filter((id) => state.companies[id]?.controller === PLAYER), works: e.works.filter((id) => id > 0) };
}

/** Who would be in an agreement another man is getting up, with you or without you, and whether that is enough. */
export function evenWith(state: RailGameState, a: FreightAsk, yes: boolean): { works: number[]; roads: Record<string, number>; enough: boolean } {
  const plan = a.even ? evenPlan(state, a.even.trade) : null;
  if (!a.even || !plan) return { works: [], roads: {}, enough: false };
  const works = [...a.even.works.filter((w) => worksBy(state, w)), ...(yes ? plan.works.filter((w) => w > 0) : [])];
  const roads = agreeing(plan, [...a.even.roads, ...(yes ? plan.roads.filter((r) => r.yes === undefined).map((r) => r.road) : [])]);
  return { works, roads: splitOf(plan, roads), enough: roads.length >= 2 && works.length >= EVEN_FEWEST };
}

/** What an agreement would bring one of your roads in a year on the freight of the works in it and out of it, or your works together, against today. */
export function evenGain(state: RailGameState, a: FreightAsk, t: { works: number[]; roads: Record<string, number> }, road?: string): number {
  const back = a.even?.drawback ?? 0;
  let sum = 0;
  const ctx = theirContext(state, worldOf(state));
  const own = planContext(state, worldOf(state));
  // The roads in it put their rates back up.
  const raised = { ...ctx.rates };
  for (const id of Object.keys(t.roads)) raised[id] = Math.max(raised[id] ?? 1, lawfulStandard(state, id));
  for (const id of t.works) {
    const w = worksBy(state, id);
    if (!w || (!road && id < 0)) continue;
    const from = id < 0 ? ctx : own;
    const look = lookAt(state, w, from);
    const plan = lookAt(state, w, { ...from, rates: raised }).under({ roads: t.roads, cut: a.cut });
    sum += road ? worthTo(look, plan, road, false).keeps - worthTo(look, look.plan, road, false).keeps : 12 * (plan.net - look.plan.net);
  }
  if (road && back) for (const id of outsiders(state, { trade: a.even!.trade, works: t.works })) sum -= 12 * back * (lookAt(state, worksBy(state, id)!, id < 0 ? ctx : own).plan.carriers[road] ?? 0);
  return Math.round(sum);
}

/** Say yes or no to an agreement another man is getting up. Mutates the state. */
export function answerEven(state: RailGameState, id: number, yes: boolean, news: RailNews[]): boolean {
  const f = booksFor(state);
  const a = f.asks.find((x) => x.id === id && x.even);
  if (!a?.even) return false;
  f.asks = f.asks.filter((x) => x !== a);
  const { works, roads: split, enough } = evenWith(state, a, yes);
  const roads = Object.keys(split);
  const men = TRADES[a.even.trade].men;
  if (!enough) {
    news.push({ kind: 'personal', text: `The agreement of the ${men} with the railroads comes to nothing.${yes ? '' : ' It could not be done without you.'}` });
    return true;
  }
  const e = even(state, { ...a.even, works, roads }, a.works);
  e.known = true;
  news.push({ kind: 'personal', barons: mastersOf(state, e), text: `The ${men} and the railroads sign${yes ? ', and you with them' : ' without you'}. ${evenSaid(state, e)}` });
  return true;
}

/** Why your works cannot get up an agreement of its trade, or null. */
export function evenProblem(state: RailGameState, id: number, plan?: EvenPlan | null): string | null {
  if (!freightHere(state)) return 'Not here.';
  if (state.finished) return 'The game is over.';
  const w = worksOf(state).find((x) => x.id === id);
  const trade = w && tradeOfKind(w.kind);
  if (!w || !trade) return 'The trade has nothing to agree about.';
  if (w.building > 0) return 'It is not open yet.';
  if (rebatesUnlawful(state)) return 'The law forbids it.';
  if (state.year < EVEN_FROM) return 'The roads have not thought of such a thing yet.';
  if (evenerFor(state, id)) return 'It is in one.';
  if (state.freight?.eveners.some((e) => e.trade === trade)) return 'The trade has one, and it is full.';
  if (nowOf(state) - (state.freight?.seen[`evenask:${trade}`] ?? -Infinity) < ASK_REST) return 'You asked them this year.';
  const p = plan === undefined ? evenPlan(state, trade) : plan;
  if (!p) return 'It takes two works of two owners, and two roads that compete for their freight.';
  return null;
}

/** Your works gets up an agreement of its trade. Mutates the state; the caller checks evenProblem. */
export function proposeEven(state: RailGameState, id: number, drawback: boolean, news: RailNews[]): void {
  const f = booksFor(state);
  const trade = tradeOfKind(worksOf(state).find((x) => x.id === id)!.kind)!;
  const plan = evenPlan(state, trade)!;
  f.seen[`evenask:${trade}`] = nowOf(state);
  // A drawback is more than some of the roads will stand.
  const willing = plan.roads.filter((r) => r.yes === undefined || (r.yes && (!drawback || yearly(state, `even-back|${r.road}`) < 0.6))).map((r) => r.road);
  const roads = agreeing(plan, willing);
  const works = plan.works.filter((w) => w > 0 || comesIn(state, w));
  const { men } = TRADES[trade];
  if (roads.length < 2 || works.length < EVEN_FEWEST) {
    const no = plan.roads.filter((r) => !willing.includes(r.road));
    news.push({ kind: 'personal', tab: 'industry', text: `You ask the ${men} and the railroads to share out the freight and hold the rates. ${roads.length < 2 ? `${listed(no.map((r) => `the ${short(state, r.road)}`)).replace(/^t/, 'T')} will not come in${no.length === 1 ? `. ${no[0]!.yes === false ? no[0]!.why : 'It will not pay you on other men\'s freight.'}` : '.'}` : 'Too few of the other works will come in.'}` });
    return;
  }
  const e = even(state, { trade, works, roads, ...(drawback ? { drawback: EVEN_DRAWBACK } : {}) }, id);
  e.known = true;
  news.push({ kind: 'personal', tab: 'industry', barons: mastersOf(state, e), text: `The ${men} and the railroads sign the agreement you got up. ${evenSaid(state, e)}` });
}

/** Take everything of yours out of an agreement. Mutates the state. */
export function leaveEven(state: RailGameState, id: number, news: RailNews[]): boolean {
  const e = state.freight?.eveners.find((x) => x.id === id);
  if (!e) return false;
  const mine = yoursIn(state, { roads: Object.keys(e.roads), works: e.works });
  if (!mine.roads.length && !mine.works.length) return false;
  for (const r of mine.roads) poolBroken(state, Object.keys(e.roads), r);
  e.works = e.works.filter((w) => w < 0);
  e.roads = Object.fromEntries(Object.entries(e.roads).filter(([r]) => !mine.roads.includes(r)));
  news.push({ kind: 'personal', text: `You leave the agreement of the ${TRADES[e.trade].men} with the railroads.` });
  tidy(state, e, news);
  return true;
}

/** End an agreement that has lost too many to go on, and share the freight out again among those left. Mutates the state. */
function tidy(state: RailGameState, e: Evener, news: RailNews[]): boolean {
  const sum = Object.values(e.roads).reduce((s, x) => s + x, 0);
  if (Object.keys(e.roads).length >= 2 && e.works.length >= 2) {
    if (Math.abs(sum - 1) > 0.01) e.roads = Object.fromEntries(Object.entries(e.roads).map(([k, x]) => [k, Math.round((x / sum) * 1000) / 1000]));
    return true;
  }
  drop(state, e);
  if (e.known) news.push({ kind: 'pool', barons: mastersOf(state, e), text: `The agreement of the ${TRADES[e.trade].men} with the railroads falls apart. Too few are left in it.` });
  return false;
}
const drop = (state: RailGameState, e: Evener): void => { state.freight!.eveners = state.freight!.eveners.filter((x) => x !== e); };

// ---- The month's traffic ---------------------------------------------------------

const townsIn = (state: RailGameState, e: Evener): { city: string; freight: ReturnType<typeof worksFreight> }[] => {
  const out = new Map<string, { city: string; freight: ReturnType<typeof worksFreight> }>();
  for (const id of e.works) {
    const w = worksBy(state, id);
    if (!w) continue;
    const freight = worksFreight(w.kind, state.scenarioId);
    out.set(`${w.city}|${freight}`, { city: w.city, freight });
  }
  return [...out.values()];
};

/** The works of a trade that are not in its agreement. */
const outsiders = (state: RailGameState, e: Pick<Evener, 'trade' | 'works'>): number[] => [...worksOf(state).filter((w) => w.building <= 0).map((w) => ({ id: w.id, kind: w.kind })), ...rivalWorksOf(state).filter((r) => r.building <= 0).map((r) => ({ id: -r.id, kind: r.kind }))].filter((w) => TRADES[e.trade].kinds.includes(w.kind) && !e.works.includes(w.id)).map((w) => w.id);

/** Every private bargain as the traffic needs it, in the order recordFreight() reads them. */
export function freightDeals(state: RailGameState): RebateDeal[] {
  const f = state.freight;
  if (!f) return [];
  const out: RebateDeal[] = f.deals.map((d) => {
    const w = worksBy(state, d.works);
    return { railroad: d.railroad, city: w?.city ?? '', freight: w ? worksFreight(w.kind, state.scenarioId) : 'merchandise', cut: d.cut, share: d.part ?? 0, by: [d.works], steady: !!w && w.size > 0 };
  });
  for (const e of f.eveners) for (const [railroad, part] of Object.entries(e.roads)) {
    out.push({ railroad, city: '', freight: 'merchandise', cut: e.cut, share: 0, by: e.works });
    // A drawback is paid on the freight of every works of the trade that is left out, wherever it ships from.
    if (e.drawback) out.push({ railroad, city: '', freight: 'merchandise', cut: e.drawback, share: 0, by: outsiders(state, e) });
    // The town's other shippers of the trade find their freight sent the way the agreement says.
    for (const t of townsIn(state, e)) out.push({ railroad, ...t, cut: 0, share: SHIPPER_SHARE * part, even: true, ...(e.drawback ? { drawback: e.drawback } : {}) });
  }
  return out;
}

/** Book the month on each bargain, and share a drawback out among the works. Mutates the state. */
export function recordFreight(state: RailGameState, months: RebateMonth[]): void {
  const f = state.freight;
  if (!f) return;
  let i = 0;
  for (const d of f.deals) {
    const m = months[i++];
    if (!m) return;
    d.last = { paid: Math.round(m.paid), kept: Math.round(m.kept) };
    d.paid += d.last.paid;
  }
  for (const e of f.eveners) {
    const towns = townsIn(state, e).length;
    let own = 0;
    let drawn = 0;
    for (const _ of Object.keys(e.roads)) {
      own += months[i++]?.paid ?? 0;
      if (e.drawback) drawn += months[i++]?.paid ?? 0;
      for (let k = 0; k < towns; k++) drawn += months[i++]?.paid ?? 0;
    }
    e.last = Math.round(own + drawn);
    e.paid += e.last;
    if (drawn < 1) continue;
    const size = (w: Works) => SIZES[w.size]!.scale;
    const works = e.works.map((id) => worksBy(state, id)).filter((w): w is Works => !!w);
    const all = works.reduce((s, w) => s + size(w), 0);
    for (const w of works) {
      const sum = Math.round((drawn * size(w)) / all);
      if (w.id > 0) {
        spendFor(state, w, -sum);
        noteIllicit(state, 'rebates', sum);
      } else {
        const co = anyCompany(state, w.co);
        if (co) co.treasury += sum;
      }
    }
  }
}

// ---- The month -------------------------------------------------------------------

/** A road caught paying a shipper back is out of its pool, and the pool with it. Mutates the state. */
function poolCaught(state: RailGameState, road: string, news: RailNews[]): void {
  const pool = poolOf(state, road);
  if (!pool || pool.assoc) return;
  poolBroken(state, pool.members, road);
  state.pools = state.pools.filter((p) => p !== pool);
  for (const id of pool.members) state.companies[id]!.warMonths = 0;
  news.push({ kind: 'pool', railroad: road, barons: [...new Set(pool.members.map((m) => state.companies[m]!.controller))].filter((x) => !!manOf(state, x)), text: `The pool between ${listed(pool.members.map((id) => `the ${short(state, id)}`))} breaks up. The ${short(state, road)} was paying a shipper back behind the others' backs.` });
}

/** The odds in a month that a bargain comes out. */
export function outOdds(state: RailGameState, d: FreightDeal): number {
  const yours = !!inOn(state, d);
  if (!yours && d.paid < priced(state, OUT_LEAST)) return 0;
  return exposureOdds(state, { railroad: d.railroad, cut: d.cut, since: [Math.floor(d.since / 12), (d.since % 12) + 1] }) * (yours ? 1 : OUT_OTHERS);
}
/** The odds in a month that an agreement comes out. */
export const evenOutOdds = (e: Pick<Evener, 'drawback'>): number => EVEN_OUT + (e.drawback ? EVEN_OUT_DRAWBACK : 0);

/** A bargain comes out. Mutates the state. */
export function bargainOut(state: RailGameState, d: FreightDeal, rng: Rng, news: RailNews[]): void {
  const w = worksBy(state, d.works);
  const who = saidBy(state, d.works);
  const part = inOn(state, d);
  const f = state.freight!;
  f.deals = f.deals.filter((x) => x !== d);
  const master = state.companies[d.railroad]!.controller;
  const barons = [...new Set([master, w ? ownerOf(state, w) : ''])].filter((x) => !!manOf(state, x));
  if (part === 'road' && w) outOnYou(state, { railroad: d.railroad, city: w.city, cut: d.cut, paid: d.paid }, who, false, rng, news);
  else {
    if (part === 'works') state.notoriety = Math.min(100, state.notoriety + Math.round(OUT_NOTORIETY + OUT_PER_CUT * d.cut));
    news.push({
      kind: 'scandal', railroad: d.railroad, barons,
      text: `The Herald prints the ${short(state, d.railroad)}'s secret bargain with ${who}${part ? ', which is yours' : ''}. It has had ${coin(d.paid)} of its charges back while every other shipper paid the full tariff${d.from ? `, and the freight used to go by the ${short(state, d.from)}` : ''}. The bargain is off.`,
    });
  }
  if (d.from && state.companies[d.from]) hurt(state, state.companies[d.from]!.controller, master, 'freight', d.from);
  poolCaught(state, d.railroad, news);
}

/** An agreement of a trade comes out, and cannot stand the light. Mutates the state. */
export function evenOut(state: RailGameState, e: Evener, news: RailNews[]): void {
  const mine = yoursIn(state, { roads: Object.keys(e.roads), works: e.works });
  drop(state, e);
  const you = mine.roads.length + mine.works.length > 0;
  if (you) state.notoriety = Math.min(100, state.notoriety + Math.round(EVEN_NOTORIETY * (e.drawback ? 2 : 1)));
  const { cities } = worldOf(state).network;
  const home = new Set(e.works.map((id) => worksBy(state, id)?.city).map((c) => (c ? cities.get(c)?.state : undefined)).filter((s): s is string => !!s && !!LEGISLATURES[s]));
  for (const st of home) {
    const l = state.legislatures[st];
    if (l) l.mood = Math.max(-1, l.mood - EVEN_MOOD * (e.drawback ? 2 : 1));
  }
  news.push({
    kind: 'scandal', barons: mastersOf(state, e), ...(you ? { pop: 'exposed' as const } : {}),
    text: `The Herald prints a secret agreement between the ${TRADES[e.trade].men} and the railroads${you ? ', with your name on it' : ''}. ${evenSaid(state, e)} ${e.drawback ? 'The shippers left out of it had been paying their rivals on every ton they sent.' : 'The shippers left out of it hold meetings.'} It is given up within the week.`,
  });
}

/** The month of the works owners' schemes. Mutates the state. */
export function freightMonth(state: RailGameState, news: RailNews[]): void {
  if (!freightHere(state)) {
    if (state.freight) delete state.freight;
    return;
  }
  const f = booksFor(state);
  const now = nowOf(state);
  const rng = new Rng(Math.floor(roll(state, 'papers') * 4294967295) >>> 0);
  for (const [k, at] of Object.entries(f.seen)) if (!k.startsWith('shown:') && now - at > 60) delete f.seen[k];
  // Roads that have gone into others, and works that have changed hands or shut.
  const road = (id: string) => (state.companies[id] ? id : heirOf(state, id));
  f.offers = f.offers.map((o) => ({ ...o, railroad: road(o.railroad) })).filter((o) => state.companies[o.railroad] && worksBy(state, o.works) && now - o.at < LETTER_MONTHS);
  for (const d of [...f.deals]) {
    d.railroad = road(d.railroad);
    const c = state.companies[d.railroad];
    const w = worksBy(state, d.works);
    const part = c && inOn(state, d);
    if (c && w && now < d.until && !(part === 'works' && c.controller === PLAYER)) {
      // The letters are in the desk of a road that has become yours.
      if (part) d.known = true;
      continue;
    }
    f.deals = f.deals.filter((x) => x !== d);
    if (part && w && now >= d.until) news.push({ kind: 'personal', railroad: d.railroad, tab: 'industry', text: part === 'works' ? `${w.name}'s bargain with the ${short(state, d.railroad)} runs out. It got ${coin(d.paid)} back, and pays the tariff again.` : `Your ${short(state, d.railroad)}'s bargain with ${worksSaid(state, w)} runs out. It cost ${coin(d.paid)} in all.` });
  }
  for (const a of [...f.asks]) {
    const mine = a.even ? true : canManage(state, a.railroad);
    if (!worksBy(state, a.works) || (a.railroad && !mine) || (a.rival && !state.companies[a.rival])) f.asks = f.asks.filter((x) => x !== a);
    else if (now - a.made >= LETTER_MONTHS) a.even ? answerEven(state, a.id, false, news) : answerFreight(state, a.id, 0, news);
  }
  for (const e of [...f.eveners]) {
    e.roads = Object.fromEntries(Object.entries(e.roads).reduce((m, [id, x]) => m.set(road(id), (m.get(road(id)) ?? 0) + x), new Map<string, number>()));
    for (const id of Object.keys(e.roads)) if (!state.companies[id]) delete e.roads[id];
    e.works = e.works.filter((id) => worksBy(state, id));
    if (!tidy(state, e, news)) continue;
    const mine = yoursIn(state, { roads: Object.keys(e.roads), works: e.works });
    if (mine.roads.length || mine.works.length) e.known = true;
    const cut = Object.keys(e.roads).find((id) => relativeRate(state, id) < WAR_LEVEL && state.companies[id]!.rateIndex < lawfulStandard(state, id) * 0.97);
    const over = now >= e.until || rebatesUnlawful(state);
    if (!cut && !over) continue;
    drop(state, e);
    if (cut) poolBroken(state, Object.keys(e.roads), cut);
    if (e.known) news.push({ kind: 'pool', barons: mastersOf(state, e), text: cut ? `The ${short(state, cut)} cuts its rates, and the agreement of the ${TRADES[e.trade].men} with the railroads is at an end.` : `The agreement of the ${TRADES[e.trade].men} with the railroads ${now >= e.until ? 'runs out' : 'ends, for the law forbids it now'}.` });
  }
  rounds(state, news);
  evens(state, news);
  for (const d of [...f.deals]) {
    if (d.since < now && roll(state, `out|${d.id}`) < outOdds(state, d)) bargainOut(state, d, rng, news);
  }
  for (const e of [...f.eveners]) if (e.since < now && roll(state, `evenout|${e.id}`) < evenOutOdds(e)) evenOut(state, e, news);
}
