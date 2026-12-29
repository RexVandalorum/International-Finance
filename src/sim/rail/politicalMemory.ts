import { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';
import type { BillTrack } from './federal';
import type { Temper } from './charters';
import type { FavourKind } from './favours';
import type { HouseMembers, Member } from './members';
import type { House } from './parties';
import { hasBlocs, houseHere, minds } from './blocs';
import { rivalsIn } from './bosses';
import { officialById, officialPrice, officialsOf } from './charters';
import { PLAYER } from './control';
import { legalChance } from './difficulty';
import { FAVOURS, favourCost, favourRoad } from './favours';
import { BILLS } from './federal';
import { offence } from './legal';
import { playerStates } from './lobbying';
import { memberLean, membersOf, partyNow, ROLE_TITLE } from './members';
import { coin } from './money';
import { opinionIn } from './opinion';
import { control } from './parties';
import { legislators, monthOf, noteMoney, ownerOf, politiciansIn, polKey, recordFor, recordOf, type Politician } from './politicians';
import { CONGRESS, LEGISLATURES } from './politics';
import { priced } from './prices';
import { billTitle, wantOf } from './stateBills';
import { worldOf } from './railGame';
import { heatIn, HEAT_ON_NERVE, markup, noteSpend, probeOn, PROBE_LEAK } from './backlash';
import { familyName, nationOf } from './era';

// What the politicians remember (roadmap step 7.3). A man's record says what
// happened to him; this says what he makes of it. Each thing you did for him
// or to him is a deed that fades over the years, favors sooner than injuries.
// Deeds, promises and whoever pays him pull his vote on a bill, and all the
// named men's pulls together move the house a little every month. Nothing
// here rolls the game's own dice in a month where you have done nothing.

export type DeedKind = 'favor' | 'backed' | 'paid' | 'kept' | 'refused' | 'broken' | 'exposed' | 'dirt' | 'insulted';

export interface Deed {
  at: number;
  kind: DeedKind;
}

/** A promise you made him, and the last month he will wait for it. */
export interface PolPromise {
  what: FavourKind;
  due: number;
}

/** What each deed weighs with him when it is fresh, and how he puts it. */
export const DEEDS: Record<DeedKind, { weight: number; text: string }> = {
  favor: { weight: 0.35, text: 'You did him a favor' },
  backed: { weight: 0.6, text: 'Your money won him his seat' },
  paid: { weight: 0.15, text: 'You paid him' },
  kept: { weight: 0.5, text: 'You kept your promise' },
  refused: { weight: -0.3, text: 'You refused him a favor' },
  broken: { weight: -0.8, text: 'You broke your promise' },
  exposed: { weight: -0.7, text: 'Your money got him into the papers' },
  dirt: { weight: -0.6, text: 'Your detective had his letters' },
  insulted: { weight: -0.5, text: 'You tried to buy him' },
};

/** Deeds kept for each man. */
export const DEEDS_KEPT = 10;
/** Months for a kindness to lose half its weight, and for an injury. */
export const HALF_LIFE = { good: 24, bad: 48 } as const;
/** Feeling at which a man is grateful, or bears a grudge. */
export const STRONG = 0.3;

/** Write down something a man will remember. Mutates the state. */
export function noteDeed(state: RailGameState, key: string, kind: DeedKind): void {
  const r = recordFor(state, key);
  r.deeds = [...(r.deeds ?? []), { at: monthOf(state), kind }].slice(-DEEDS_KEPT);
}

/** How a man feels about you, from -1 to 1, whatever anyone pays him. */
export function regard(state: RailGameState, p: Pick<Politician, 'key'>): number {
  const now = monthOf(state);
  const sum = (recordOf(state, p).deeds ?? []).reduce((a, d) => {
    const w = DEEDS[d.kind].weight;
    return a + w * 0.5 ** ((now - d.at) / (w > 0 ? HALF_LIFE.good : HALF_LIFE.bad));
  }, 0);
  return Math.max(-1, Math.min(1, sum));
}

/** Pull on a man's vote of whoever pays him, of a boss he answers to, and of a promise he waits for. */
export const PULL = { paid: 0.8, boss: 0.5, promise: 0.5, regard: 0.4 } as const;

/**
 * What moves a man for or against a bill beyond his own mind, -1 to 1: above 0
 * he is pulled to vote for it. `side` is the one you have taken, and `dir` the
 * one that is good for you, which is the one your rivals pay against.
 */
export function pullOn(state: RailGameState, body: string, p: Politician, side: 1 | -1, dir: 1 | -1, direct = false): number {
  const owner = ownerOf(state, body, p);
  let pull = regard(state, p) * PULL.regard * side;
  // A boss pushes his house's bills himself, and a bought session is counted in its mood.
  if (owner && (owner.paid || !direct)) {
    const w = owner.boss ? PULL.boss : PULL.paid;
    if (owner.who === 'you') pull += w * side;
    else if (owner.who === 'rival') pull -= w * dir;
  }
  if (recordOf(state, p).promise && owner?.who !== 'you') pull += PULL.promise * side;
  return Math.max(-1, Math.min(1, pull));
}

/** How heavily a pull tells against a man's own mind on the count. */
export const PULL_ON_VOTE = 0.7;
/** What a house would shift in a month if every named man in it were pulled the whole way. */
export const HOUSE_PUSH = 0.04;

/** The Speaker, the chairman and the floor leaders count for two: they bring their friends. */
const weightOf = (p: Pick<Politician, 'title' | 'kind'>) => (p.kind === 'member' && p.title !== ROLE_TITLE.member ? 2 : 1);

/** The pull of all the named men of a house together, from what you or your rivals did to them, -1 to 1. */
export function housePull(state: RailGameState, body: string, side: 1 | -1, dir: 1 | -1): number {
  if (!minds(state, body) || !state.politicians) return 0;
  const men = legislators(state, body);
  const total = men.reduce((a, p) => a + weightOf(p), 0);
  return total ? men.reduce((a, p) => a + weightOf(p) * pullOn(state, body, p, side, dir, true), 0) / total : 0;
}

/** The named men work on their friends for another month. Mutates the bill. */
export function membersPush(state: RailGameState, body: string, b: BillTrack, dir: 1 | -1): void {
  const push = housePull(state, body, b.side ?? dir, dir) * HOUSE_PUSH;
  if (push) b.support = Math.max(-1, Math.min(1, b.support + push));
}

/** What the men of the states a charter goes through add to your side of it. */
export const CHARTER_PULL = 0.3;
export function charterPull(state: RailGameState, states: readonly string[]): number {
  if (!states.length) return 0;
  return states.reduce((a, st) => a + housePull(state, st, 1, 1), 0) / states.length * CHARTER_PULL;
}

/** What a governor you pay is taken to have been asked, and how far his memory of you moves him to sign, -1 to 1. */
export function governorFeels(state: RailGameState, body: string, side: 1 | -1): { asked?: 1 | -1; sign: number } {
  if (!minds(state, body)) return { sign: 0 };
  const g = politiciansIn(state, body).find((p) => p.kind === 'governor');
  if (!g) return { sign: 0 };
  const owner = ownerOf(state, body, g);
  return { sign: regard(state, g) * side, ...(owner?.who === 'you' && owner.paid ? { asked: side } : {}) };
}

// Working on one man.

/** Named men the moves can reach: the members of a house, its governor, and the officials under him. */
export function reachable(state: RailGameState, body: string, id: string): Politician | undefined {
  if (!minds(state, body)) return undefined;
  return politiciansIn(state, body).find((p) => p.id === id && (p.kind === 'member' || p.kind === 'governor' || p.kind === 'official'));
}

/** Share of the house's price a member takes, and a floor leader. The officials have prices of their own. */
export const MEMBER_PRICE = { member: 0.06, leader: 0.15 } as const;
/** How many times over you pay for a man a rival has bought. */
export const OUTBID = 2;

export function manPrice(state: RailGameState, body: string, p: Politician): number {
  const o = officialById(state, p.id);
  const base = o ? officialPrice(state, o)
    : priced(state, (LEGISLATURES[body]?.price ?? 50_000) * (p.title === ROLE_TITLE.member ? MEMBER_PRICE.member : MEMBER_PRICE.leader) * markup(state, body));
  const owner = ownerOf(state, body, p);
  const m = (p.temper === 'ambitious' ? 1.25 : 1) * (owner?.who === 'rival' ? OUTBID : 1) * (1 - regard(state, p) * 0.4);
  return Math.max(500, Math.round((base * m) / 500) * 500);
}

/** The bill before a house that is nearest its vote. */
export function openBill(state: RailGameState, body: string): { b: BillTrack; dir: 1 | -1; title: string } | undefined {
  if (body === CONGRESS) {
    const b = [...(state.federal?.bills ?? [])].sort((x, y) => x.monthsLeft - y.monthsLeft)[0];
    return b && { b, dir: BILLS[b.id].good ? 1 : -1, title: BILLS[b.id].title };
  }
  const b = state.stateBills?.open.find((x) => x.body === body);
  return b && { b, dir: wantOf(b), title: billTitle(b) };
}

export function payManProblem(state: RailGameState, body: string, id: string): string | null {
  const p = reachable(state, body, id);
  if (!p) return 'There is no such man there.';
  if (state.finished) return 'The game is over.';
  if (p.temper === 'principled') return 'He is not for sale.';
  if (ownerOf(state, body, p)?.who === 'you' && ownerOf(state, body, p)?.paid) return 'He is in your pay already.';
  if (recordOf(state, p).asked === monthOf(state)) return 'You have been to see him this month.';
  if (state.legal?.warrants.some((w) => w.state === body)) return `There is a warrant for your arrest in ${body}.`;
  if (state.cash < manPrice(state, body, p)) return 'You do not have the cash.';
  return null;
}

/** Odds he takes your money: a venal man always, an ambitious one if the public would not mind and he likes you. */
export function payManOdds(state: RailGameState, body: string, p: Politician): number {
  if (p.temper === 'venal') return 1;
  if (p.temper !== 'ambitious') return 0;
  return Math.max(0.15, Math.min(0.95, 0.6 - heatIn(state, body) * HEAT_ON_NERVE + opinionIn(state, body) * 0.3 + regard(state, p) * 0.4));
}

export const PAY_NOTORIETY = 2;
/** What one man brings to a bill the day he is won over. A leader brings twice that. */
export const ONE_VOTE = 0.03;

/** The man comes over on the bill now before his house. Mutates the state. */
function bringOver(state: RailGameState, body: string, p: Politician): string {
  const open = openBill(state, body);
  if (!open || p.kind !== 'member') return '';
  const side = open.b.side ?? open.dir;
  (open.b.swayed ??= {})[p.id] = side;
  open.b.support = Math.max(-1, Math.min(1, open.b.support + ONE_VOTE * weightOf(p) * side));
  return ` He will vote ${side === 1 ? 'for' : 'against'} ${open.title.charAt(0).toLowerCase()}${open.title.slice(1)}.`;
}

/** A man and where he sits, for the papers. */
function office(state: RailGameState, body: string, p: Politician): string {
  const nation = nationOf(state.scenarioId);
  if (p.kind === 'governor' && nation !== 'gb' && nation !== 'de') return `Governor ${p.name} of ${body}`;
  if (p.kind === 'governor' && nation === 'gb') return `${p.name} of the Board of Trade`;
  if (p.kind === 'member') return `${p.name} of ${houseHere(state, body)}`;
  return `${p.name} in ${body}`;
}

/** Pay one man to be yours. Mutates the state; the caller checks payManProblem. */
export function payMan(state: RailGameState, body: string, id: string, rng: Rng, news: RailNews[]): void {
  const p = reachable(state, body, id)!;
  const r = recordFor(state, p.key);
  r.asked = monthOf(state);
  if (!rng.chance(payManOdds(state, body, p))) {
    news.push({ kind: 'politics', text: `${office(state, body, p)} thanks you for calling and leaves your envelope on the table.` });
    return;
  }
  const cost = manPrice(state, body, p);
  state.cash -= cost;
  noteSpend(state, body, cost);
  state.notoriety = Math.min(100, state.notoriety + PAY_NOTORIETY);
  noteMoney(state, p.key, { what: 'To be your man', amount: cost, by: PLAYER, secret: true });
  noteDeed(state, p.key, 'paid');
  news.push({ kind: 'politics', text: `${office(state, body, p)} takes ${coin(cost)} from you.${bringOver(state, body, p)}` });
}

/** Months a man waits for what you promised him. */
export const PROMISE_MONTHS = 12;
/** Promises you can have out at once. */
export const MAX_PROMISES = 5;
/** What a broken promise does to the house's feeling for the railroads. */
export const BROKEN_MOOD = 0.03;

/** What a man would like to be promised: a depot for his town, or a place for his nephew. */
export function wouldLike(state: RailGameState, p: Politician): FavourKind {
  return p.temper !== 'venal' && p.home && favourRoad(state) ? 'depot' : 'nephew';
}

export const promisesOut = (state: Pick<RailGameState, 'politicians'>) => Object.values(state.politicians ?? {}).filter((r) => r.promise).length;

export function promiseProblem(state: RailGameState, body: string, id: string): string | null {
  const p = reachable(state, body, id);
  if (!p) return 'There is no such man there.';
  if (state.finished) return 'The game is over.';
  const r = recordOf(state, p);
  if (r.promise) return 'He is waiting on your promise already.';
  if (r.deeds?.some((d) => d.kind === 'broken')) return 'He has had your promises before.';
  if (promisesOut(state) >= MAX_PROMISES) return 'You have more promises out than anyone will believe.';
  return null;
}

/** Promise a man something, to be paid for later. Mutates the state; the caller checks promiseProblem. */
export function promiseMan(state: RailGameState, body: string, id: string, news: RailNews[]): void {
  const p = reachable(state, body, id)!;
  const what = wouldLike(state, p);
  recordFor(state, p.key).promise = { what, due: monthOf(state) + PROMISE_MONTHS };
  news.push({ kind: 'politics', text: `You give ${office(state, body, p)} your word on ${FAVOURS[what].label.replace(/^A/, 'a')}. He expects it within the year.${bringOver(state, body, p)}` });
}

export function keepProblem(state: RailGameState, body: string, id: string): string | null {
  const p = reachable(state, body, id);
  const promise = p && recordOf(state, p).promise;
  if (!p || !promise) return 'You have promised him nothing.';
  const cost = favourCost(state, body, promise.what);
  if (FAVOURS[promise.what].road) {
    const road = favourRoad(state);
    if (!road) return 'You run no road to do it.';
    if (state.companies[road]!.treasury < cost) return 'Your road cannot spare the money.';
  } else if (state.cash < cost) return 'You do not have the cash.';
  return null;
}

/** Do as you promised. Mutates the state; the caller checks keepProblem. */
export function keepPromise(state: RailGameState, body: string, id: string, news: RailNews[]): void {
  const p = reachable(state, body, id)!;
  const r = recordFor(state, p.key);
  const what = r.promise!.what;
  const cost = favourCost(state, body, what);
  if (FAVOURS[what].road) state.companies[favourRoad(state)!]!.treasury -= cost;
  else state.cash -= cost;
  delete r.promise;
  noteMoney(state, p.key, { what: FAVOURS[what].label, amount: cost, by: PLAYER });
  noteDeed(state, p.key, 'kept');
  news.push({ kind: 'politics', text: `${office(state, body, p)} has ${what === 'depot' ? `his depot${p.home ? ` at ${p.home}` : ''}` : 'his nephew at a desk in your offices'}. He tells the others you are a man of your word.` });
}

/** Odds a month that money paid to one man comes out, before the difficulty. An ambitious man has more enemies looking. */
export const LEAK: Record<Temper, number> = { venal: 0.004, ambitious: 0.008, principled: 0 };
/** Months after which nobody looks into it any more. */
export const LEAK_MONTHS = 36;
/** Odds a month that a rival who runs track beside yours buys a member of a house, and more while a bill is before it. */
export const RIVAL_BUYS = 1 / 60;

/** Promises fall due, old payments come out, and rivals buy men of their own. Rolls its own dice. Mutates the state. */
export function memoryMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasBlocs(state) || !state.legislatures) return;
  const now = monthOf(state);
  const rng = new Rng(((state.seed ?? 0) ^ (now * 2246822519)) >>> 0);
  const houses = Object.keys(LEGISLATURES).filter((body) => minds(state, body));
  const waiting = Object.values(state.politicians ?? {}).some((r) => r.promise || r.money?.some((m) => m.secret && !m.out));
  if (waiting) for (const body of houses) for (const p of politiciansIn(state, body)) {
    const r = state.politicians?.[p.key];
    if (!r) continue;
    if (r.promise && now > r.promise.due) {
      const what = r.promise.what;
      delete r.promise;
      noteDeed(state, p.key, 'broken');
      const l = state.legislatures[body];
      if (l) l.mood = Math.max(-1, l.mood - BROKEN_MOOD);
      news.push({ kind: 'politics', text: `${office(state, body, p)} never got ${what === 'depot' ? 'his depot' : 'the place for his nephew'}. He tells the others what your word is worth.` });
    }
    for (const m of r.money ?? []) {
      if (!m.secret || m.out || now - m.at > LEAK_MONTHS || now === m.at || !p.temper || !rng.chance(legalChance(state, LEAK[p.temper] * (probeOn(state, body) ? PROBE_LEAK : 1)))) continue;
      m.out = true;
      noteDeed(state, p.key, 'exposed');
      state.notoriety = Math.min(100, state.notoriety + 6);
      const l = state.legislatures[body];
      if (l) l.mood = Math.max(-1, l.mood - 0.05);
      news.push({ pop: 'bribery', kind: 'scandal', text: `The papers have it that ${office(state, body, p)} took ${coin(m.amount)} from you. He says he was deceived, and votes against you from now on.` });
      offence(state, rng, news, { states: body === CONGRESS ? [] : [body], body, severity: 0.25, cause: body === CONGRESS ? `bribing ${CONGRESS}` : 'corrupting the legislature' });
    }
  }
  const mine = playerStates(state);
  for (const body of houses) {
    if (!mine.has(body)) continue;
    const roll = rng.next();
    if (roll >= RIVAL_BUYS * (openBill(state, body) ? 2 : 1)) continue;
    const men = legislators(state, body).filter((p) => p.temper !== 'principled' && !ownerOf(state, body, p) && regard(state, p) < STRONG);
    const man = men.sort((a, b) => Number(b.temper === 'venal') - Number(a.temper === 'venal') || regard(state, a) - regard(state, b))[0];
    if (!man) continue;
    // What you have spent there is no affair of his.
    const cost = Math.round(manPrice(state, body, man) / markup(state, body));
    const baron = rivalsIn(state, body).filter((id) => (state.baronCash[id] ?? 0) > cost * 20).sort((a, b) => (state.baronCash[b] ?? 0) - (state.baronCash[a] ?? 0))[0];
    if (!baron) continue;
    state.baronCash[baron]! -= cost;
    noteMoney(state, man.key, { what: 'To be his man', amount: cost, by: baron });
    news.push({ kind: 'politics', text: `The word in the lobbies is that ${office(state, body, man)} is ${worldOf(state).scenario.barons.find((b) => b.id === baron)?.name ?? 'a rival'}'s man now.` });
  }
}

// Men who move up take their memories with them.

/** A man's record and debts go with him to a new office. Mutates the state. */
function carry(state: RailGameState, from: Pick<Politician, 'id' | 'name'>, to: string): void {
  const was = polKey(from.id, from.name);
  const r = state.politicians?.[was];
  if (r) {
    delete state.politicians![was];
    r.faceKey ??= was;
    state.politicians![polKey(to, from.name)] = r;
  }
  for (const i of state.favours?.ious ?? []) if (i.memberId === from.id) i.memberId = to;
}

/** A house that changes hands chooses the new majority's leader as its Speaker. Mutates the state. */
export function chooseSpeaker(state: RailGameState, body: string, was: HouseMembers, house: House): void {
  const o = officialsOf(body, state).find((x) => x.office === 'speaker');
  const party = control(house).party;
  const then = o?.party ?? /^[^\d]+/.exec(was.sig)?.[0];
  const before = then && partyNow(house, then);
  if (!o || !before || before === party) return;
  const man = was.list.filter((m) => m.party === party).sort((a, b) => a.since - b.since || a.id.localeCompare(b.id))[0];
  if (!man) return;
  was.list = was.list.filter((m) => m !== man);
  (state.officeholders ??= {})[o.id] = { name: man.name, temper: man.temper, party };
  carry(state, man, o.id);
}

/** Odds a new governor is one of the named men of his state's house, where one of his party and nature sits. */
export const RISES = 0.4;

/** The member who goes up to be governor, if one does. He leaves the house. Mutates the state. */
export function memberForGovernor(state: RailGameState, body: string, office: string, party: string | undefined, temper: Temper, roll: number): Member | undefined {
  const h = state.members?.[body];
  if (!h || !hasBlocs(state, body) || ['de', 'jp'].includes(nationOf(state.scenarioId)) || !party || roll >= RISES) return undefined;
  const man = h.list.filter((m) => m.party === party && m.temper === temper).sort((a, b) => Number(b.role !== 'member') - Number(a.role !== 'member') || a.since - b.since || a.id.localeCompare(b.id))[0];
  if (!man) return undefined;
  h.list = h.list.filter((m) => m !== man);
  carry(state, man, office);
  return man;
}

/**
 * The men you put in take their seats under their own names, and those who
 * went home take their debts with them. Mutates the state.
 */
export function seatFriends(state: RailGameState, body: string, fresh: readonly Member[]): void {
  const f = state.favours;
  if (!f) return;
  const last = familyName;
  const open = [...fresh];
  for (const i of f.ious) {
    if (i.body !== body || i.memberId || !i.seat) continue;
    const taken = new Set(membersOf(state, body).map((m) => last(m.name)));
    const m = open.find((x) => x.party === i.party && (last(x.name) === last(i.member) || !taken.has(last(i.member))));
    if (!m) continue;
    open.splice(open.indexOf(m), 1);
    m.name = i.member;
    m.own = 0.2;
    i.memberId = m.id;
    noteDeed(state, polKey(m.id, m.name), 'backed');
  }
  const here = new Set([...membersOf(state, body).map((m) => m.id), ...officialsOf(body, state).map((o) => o.id)]);
  f.ious = f.ious.filter((i) => i.body !== body || !i.memberId || here.has(i.memberId));
}

/** How a member stands on a bill, from his own mind and what pulls him, in the terms of the count. */
export function memberScore(state: RailGameState, body: string, m: Member, support: number, side: 1 | -1, dir: 1 | -1): number {
  const p = { id: m.id, key: polKey(m.id, m.name), kind: 'member', name: m.name, title: '', temper: m.temper } as const;
  return support + 0.6 * memberLean(state, body, m) * dir + PULL_ON_VOTE * pullOn(state, body, p, side, dir);
}
