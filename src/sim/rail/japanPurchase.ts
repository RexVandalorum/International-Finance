import { PLAYER } from './control';
import { takeForCrown } from './crown';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { alongYourLines } from './electricRoads';
import { isJapan } from './era';
import { exchangeOf, instrumentsOf } from './exchange';
import { hash } from './executives';
import { applyBillMove, billMoveProblem, type BillTrack, type FederalMove } from './federal';
import { warLines } from './germanWars';
import { influence } from './lobbying';
import { coin } from './money';
import { opinionIn } from './opinion';
import { CONGRESS, effectiveMood } from './politics';
import { parOf, railNetWorth, takeUpWork, worldOf, type RailGameState, type RailNews } from './railGame';
import type { Rng } from '../rng';
import { yourPart } from './theSale';

// The purchase of 1906. The army had run a war on the lines of thirty-odd
// companies and did not mean to do it again, and Prince Saionji's cabinet laid
// a bill to buy them. The Lower House passed it with thirty-two names in it,
// the Peers struck out fifteen, and the Lower House took what was left on the
// last evening of the session, after a fight with chairs. The seventeen
// changed hands on days between October 1906 and October 1907. The price was
// twenty times what a road had earned in an average year from the second half
// of 1902 to the first half of 1905, against what it had cost, less its debts,
// and it was paid in bonds at five percent that were worth rather less.
//
// The bill passes, as it did. What you can fight for is your own roads: that
// they are small lines of no concern to the army, before the vote, or, by the
// votes you gather against the bill, that the ministers leave them out to have
// the rest. A road that is bought goes at the formula, or a little over.

export type Fate = 'bought' | 'local' | 'peers' | 'yours';

export interface PurchaseRoad {
  /** What the road had cost when the list was drawn up. New track since is paid for as well. */
  cost: number;
  /** You have told the ministers it is a local line, and were heard or not. */
  pled?: 'won' | 'lost';
  /** You have asked for a better price, and got it or not. */
  asked?: 'won' | 'lost';
  /** What became of it: set by a plea, and for all of them by the vote. */
  fate?: Fate;
  /** The month it changes hands. */
  due?: number;
}

export interface Purchase {
  roads: Record<string, PurchaseRoad>;
  /** The bill, while it is before the Diet and a road of yours is in it. */
  bill?: BillTrack;
  /** The month of the vote, and whether it has been held. */
  vote: number;
  passed?: boolean;
  /** Attorney's amendments were in it when it passed. */
  amended?: boolean;
  sold: { id: string; each: number; pct: number; year: number; mine: boolean }[];
}

/** The day each of the seventeen changed hands. */
const BOUGHT: Record<string, readonly [number, number]> = {
  'jp-horonai': [1906, 10], 'jp-kobu': [1906, 10], 'jp-nippon': [1906, 11], 'jp-ganetsu': [1906, 11], 'jp-sanyo': [1906, 12],
  'jp-kyushu': [1907, 7], 'jp-hokkaido-railway': [1907, 7], 'jp-kyoto-railway': [1907, 8], 'jp-hankaku': [1907, 8], 'jp-hokuetsu': [1907, 8],
  'jp-sobu': [1907, 9], 'jp-boso': [1907, 9], 'jp-nanao': [1907, 9], 'jp-tokushima-railway': [1907, 9], 'jp-kansai': [1907, 10], 'jp-sangu': [1907, 10],
};
/** Roads history merged away, still alone here, go with the last. */
const OTHERS: readonly [number, number] = [1907, 9];
/** Roads the Peers struck out that are on this map. The rest are struck by their length. */
const STRUCK = ['jp-narita', 'jp-tobu', 'jp-nankai', 'jp-chugoku', 'jp-hankai'];
/** A road shorter than this that history did not buy is a local line. */
export const LOCAL_MILES = 45;

const LISTED = monthAt(1906, 1);
const VOTE = monthAt(1906, 3);
/** The law's multiple of a year's profit. */
export const YEARS_PAID = 20;
/** The least a road gets, against its cost. */
export const LEAST_OF_COST = 0.9;
/** What a better answer adds to a price, what a worse one takes off, and what your attorney's amendments add. */
export const PRICE_MORE = 0.06;
export const PRICE_LESS = 0.03;
export const PRICE_AMENDED = 0.03;
/** The half-years the law goes by. */
const FROM = 1902 * 2 + 1;
const TO = 1905 * 2;
/** The bonds a holder is paid in (exchangeTokyo.ts). */
export const PURCHASE_BOND = 'jp-purchase-5';
/** How much of a push on the bill counts, with the army and three ministries behind it. */
const STAKED = 0.5;
/** How far a price goes toward the offer in a month, once the act is law. */
const TOWARD = 0.35;

export const PURCHASE_TITLE = 'The Railroad Purchase Bill';
export const PURCHASE_BLURB = 'The state will buy the private railroads and run them as one. The army wants it, the Finance Ministry has been talked round, and Baron Kato has left the Foreign Ministry over it. It will pass. If you turn enough members against it, the ministers will leave your roads out to be sure of the rest.';
export const PURCHASE_LOBBY = [{ who: 'The army and the Seiyukai', push: 1 }, { who: 'The Kensei Honto and the Tokyo bankers', push: -1 }];

const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const milesOf = (state: RailGameState, id: string) => (worldOf(state).network.railroads.get(id)?.segments ?? []).reduce((n, s) => n + s.miles, 0);
const the = (xs: string[]) => (xs.length > 1 ? `the ${xs.slice(0, -1).join(', the ')} and the ${xs.at(-1)}` : `the ${xs[0]}`);
export const purchaseOf = (state: Pick<RailGameState, 'japan'>): Purchase | undefined => state.japan?.purchase;

/** A road the bill can name: private, on the map, with trains, and not on the light gauge. */
function listable(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  return !!c && !c.crown && !!rr && !rr.foreign && rr.gauge !== 'broad' && rr.segments.length > 0;
}

/** Whether the Peers will call a road a local line and strike it out. */
export function localLine(state: RailGameState, id: string): boolean {
  if (BOUGHT[id]) return false;
  return STRUCK.includes(id) || milesOf(state, id) < LOCAL_MILES;
}

/** What the law would pay for a whole road today, in bonds at their face. */
export function purchasePrice(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  const e = purchaseOf(state)?.roads[id];
  const shift = state.sandbox?.shift ?? 0;
  const halves = c.accounts.filter((a) => {
    const k = (a.year - shift) * 2 + a.half - 1;
    return k >= FROM && k <= TO;
  });
  const used = halves.length ? halves : c.accounts.slice(-2);
  const year = used.length ? (used.reduce((n, a) => n + a.gross - a.expenses, 0) / used.length) * 2 : 0;
  const cost = Math.max(c.invested, 1);
  // The rate the road earned on what it had cost, on what it has cost by now.
  const grown = e ? Math.max(1, cost / Math.max(1, e.cost)) : 1;
  const whole = Math.max(year * YEARS_PAID * grown, cost * LEAST_OF_COST);
  const over = 1 + (e?.asked === 'won' ? PRICE_MORE : e?.asked === 'lost' ? -PRICE_LESS : 0) + (purchaseOf(state)?.amended ? PRICE_AMENDED : 0);
  return Math.max(0, whole * over - c.bonds);
}
/** The same for one share. */
export const purchaseEach = (state: RailGameState, id: string): number => {
  const c = state.companies[id];
  return c?.shares ? Math.max(1, Math.round((purchasePrice(state, id) / c.shares) * 100) / 100) : 0;
};
/** What the bonds fetch on the Exchange for each ¥100 of their face. */
export function bondQuote(state: RailGameState): number {
  const x = exchangeOf(state);
  const i = instrumentsOf(state).find((y) => y.id === PURCHASE_BOND);
  return i && x.prices[PURCHASE_BOND] ? x.prices[PURCHASE_BOND]! : 95;
}

/** The part of a road's miles on the army's timetables of 1904. */
function armyPart(state: RailGameState, id: string): number {
  const { network } = worldOf(state);
  const on = warLines(network, 'russia').get(id);
  const all = milesOf(state, id);
  if (!on || !all) return 0;
  return (network.railroads.get(id)!.segments.reduce((n, s) => (on.has(s.from < s.to ? `${s.from}|${s.to}` : `${s.to}|${s.from}`) ? n + s.miles : n), 0)) / all;
}

export type PurchasePlea = 'local' | 'more';

/** Odds the ministers agree that a road is a local line, or find a little more for it. */
export function purchaseOdds(state: RailGameState, id: string, plea: PurchasePlea): number {
  const friends = effectiveMood(state, CONGRESS) * 0.25 + Math.min(0.2, influence(state, CONGRESS) * 0.12) - state.notoriety / 300;
  const odds = plea === 'more' ? 0.45 + friends : 0.95 - milesOf(state, id) / 220 - armyPart(state, id) * 0.4 + friends;
  return Math.max(0.03, Math.min(0.92, odds));
}

/** Why you cannot make a plea for a road now, or null. */
export function pleaProblem(state: RailGameState, id: string, plea: PurchasePlea): string | null {
  const p = purchaseOf(state);
  const e = p?.roads[id];
  const c = state.companies[id];
  if (!p || !e || !c || c.crown || state.finished) return 'There is nothing to answer.';
  if (c.controller !== PLAYER) return 'You do not run this road.';
  if (e.fate && e.fate !== 'bought') return 'It is off the list.';
  if (plea === 'local') return p.passed ? 'The act is law.' : e.pled ? 'You have told them so already.' : null;
  return e.asked ? 'You have asked already.' : null;
}

/** Make a plea. The caller checks pleaProblem. Mutates the state. */
export function makePlea(state: RailGameState, id: string, plea: PurchasePlea, news: RailNews[]): void {
  const e = purchaseOf(state)!.roads[id]!;
  const won = hash(`${state.seed}|purchase|${plea}|${id}|${calendarNow(state)}`) < purchaseOdds(state, id, plea);
  const name = short(state, id);
  if (plea === 'local') {
    e.pled = won ? 'won' : 'lost';
    if (won) e.fate = 'local';
    news.push({ kind: 'politics', railroad: id, text: won
      ? `The Ministry of Communications agrees that the ${name} is a local line, on which the fate of the empire does not turn. It is taken off the list.`
      : `The Ministry of Communications has shown your letter about the ${name} to the General Staff, who have shown the ministry a map. The road stays on the list.` });
    return;
  }
  e.asked = won ? 'won' : 'lost';
  news.push({ kind: 'politics', railroad: id, text: won
    ? `The auditors go through the ${name}'s books again and find some bridges they had missed. The price goes up by ${Math.round(PRICE_MORE * 100)}%.`
    : `The auditors go through the ${name}'s books again and find some rails that are not there any more. The price comes down by ${Math.round(PRICE_LESS * 100)}%.` });
}

/** Where the bill starts, by what the Diet and the public think of railroad men. */
export function purchaseSupport(state: RailGameState): number {
  const start = 0.4 - effectiveMood(state, CONGRESS) * 0.25 - opinionIn(state, CONGRESS) * 0.1;
  return Math.max(0.1, Math.min(0.7, start));
}
export function purchaseMoveProblem(state: RailGameState, move: FederalMove): string | null {
  return billMoveProblem(state, CONGRESS, purchaseOf(state)?.bill, move);
}
/** Push the bill one way or the other. The caller checks purchaseMoveProblem. Mutates the state. */
export function movePurchase(state: RailGameState, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  applyBillMove(state, CONGRESS, purchaseOf(state)!.bill!, PURCHASE_TITLE, move, side, rng, news);
}

/** The list is out. Mutates the state. */
function publish(state: RailGameState, news: RailNews[]): Purchase {
  const roads = Object.keys(state.companies).filter((id) => listable(state, id));
  const p: Purchase = (state.japan!.purchase = { roads: {}, vote: Math.max(VOTE, calendarNow(state) + 2), sold: [] });
  for (const id of roads) p.roads[id] = { cost: Math.max(1, state.companies[id]!.invested) };
  const mine = roads.filter((id) => state.companies[id]!.controller === PLAYER);
  news.push({ kind: 'politics', text: `Prince Saionji's cabinet will buy the private railroads. The list has ${roads.length} names on it. The price is ${YEARS_PAID} years' profit, taken over three years that the companies would not have chosen, and it will be paid in bonds.${mine.length ? '' : ' Mr. Shibusawa, who has been against it for fifteen years, says that he may have to agree.'}` });
  for (const id of mine) {
    news.push({ pop: 'stateOffer', kind: 'control', railroad: id, text: `The ${short(state, id)} is on the government's list. By the formula its owners would have ${coin(purchaseEach(state, id), 2)} a share, in five percent bonds at their face, and the Exchange says ${coin(state.companies[id]!.price, 2)}. The bill is before the Diet. It will be voted on in March, and it will pass.` });
  }
  return p;
}

/** The vote. The Peers strike out the local lines, and yours go with them if you have made it worth the ministers' while. Mutates the state. */
function vote(state: RailGameState, p: Purchase, news: RailNews[]): void {
  p.passed = true;
  const beaten = !!p.bill && p.bill.support < 0;
  if (p.bill?.amended) p.amended = true;
  delete p.bill;
  const now = calendarNow(state);
  const kept: string[] = [];
  const mine: string[] = [];
  const bought: string[] = [];
  for (const [id, e] of Object.entries(p.roads)) {
    if (!listable(state, id)) {
      delete p.roads[id];
      continue;
    }
    const yours = state.companies[id]!.controller === PLAYER;
    e.fate ??= yours && beaten ? 'yours' : localLine(state, id) ? 'peers' : 'bought';
    if (e.fate !== 'bought') {
      (yours ? mine : kept).push(short(state, id));
      continue;
    }
    e.due = Math.max(now + 1, monthAt(...(BOUGHT[id] ?? OTHERS)));
    bought.push(id);
  }
  const yours = bought.filter((id) => state.companies[id]!.controller === PLAYER);
  news.push({ kind: 'politics', text: `The bill passes on the last evening of the session. The Peers have struck out ${kept.length + mine.length > 1 ? `${kept.length + mine.length} local lines` : 'the local lines'}, and the Lower House takes what is left, by two hundred and fourteen to none, after the opposition has thrown its chairs and gone home. The state will buy ${bought.length} railroads and own nine miles in ten.` });
  if (mine.length) news.push({ ...(beaten ? { pop: 'leftOut' as const } : {}), kind: 'politics', text: beaten
    ? `The ministers did not have the votes with you against them, and went round you instead. ${the(mine).replace(/^the/, 'The')} ${mine.length > 1 ? 'are' : 'is'} not in the act. The army is annoyed, your brother presidents are more so, and you will be running one of the last private railroads in Japan.`
    : `${the(mine).replace(/^the/, 'The')} ${mine.length > 1 ? 'are' : 'is'} not in the act, and ${mine.length > 1 ? 'stay' : 'stays'} yours.` });
  if (yours.length) {
    const first = yours[0]!;
    news.push({ pop: 'stateOffer', kind: 'control', railroad: first, text: `${the(yours.map((id) => short(state, id))).replace(/^the/, 'The')} will be the state's. ${yours.map((id) => `The ${short(state, id)} changes hands in ${monthName(state, p.roads[id]!.due!)}, at ${coin(purchaseEach(state, id), 2)} a share`).join('. ')}. You run ${yours.length > 1 ? 'them' : 'it'} until then.` });
  }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (state: RailGameState, m: number) => `${MONTHS[m % 12]} ${Math.floor(m / 12) + (state.sandbox?.shift ?? 0)}`;

/** One road changes hands: its holders are paid in bonds, and yours lie in your portfolio. Mutates the state. */
function handOver(state: RailGameState, p: Purchase, id: string, news: RailNews[]): string | null {
  const c = state.companies[id]!;
  const name = short(state, id);
  const each = purchaseEach(state, id);
  const quote = bondQuote(state);
  const held = state.holdings[id] ?? 0;
  const mine = c.controller === PLAYER || yourPart(state, id) > 0.2;
  p.sold.push({ id, each, pct: Math.round((each / parOf(c)) * 100) / 100, year: state.year, mine });
  delete state.japan!.subscribed[id];
  const cash = state.cash;
  const from = news.length;
  takeForCrown(state, id, 'Japan', (each * quote) / 100, news, '');
  news.splice(from);
  for (const q of state.projects) if (q.railroad === id) takeUpWork(q, state.companies[id]!.controller);
  if (!held && !mine) return name;
  // What came in for the shares goes into the bonds the state pays with.
  const i = instrumentsOf(state).find((x) => x.id === PURCHASE_BOND);
  const got = Math.min(state.cash - cash, Math.round((held * each * quote) / 100));
  let said = '';
  if (i && got > 0) {
    const lots = Math.floor(got / (i.lot * quote));
    const x = (state.exchange = structuredClone(exchangeOf(state)));
    const paid = Math.round(lots * i.lot * quote);
    if (lots > 0) {
      x.held[i.id] = (x.held[i.id] ?? 0) + lots;
      x.cost[i.id] = (x.cost[i.id] ?? 0) + paid;
      state.cash -= paid;
    }
    said = ` For your ${held.toLocaleString('en-US')} shares you have ${coin(lots * i.lot * 100)} of Purchase 5s, which fetch ${quote.toFixed(1)} on the Exchange.`;
  }
  news.push({ ...(mine ? { pop: 'crownBuy' as const } : {}), kind: 'control', railroad: id, text: `The ${name} belongs to the state from today, at ${coin(each, 2)} a share. The station masters have new caps.${said}` });
  return mine ? null : name;
}

/** The purchase, by the month. Mutates the state. */
export function purchaseMonth(state: RailGameState, news: RailNews[]): void {
  if (!isJapan(state.scenarioId) || !historyOn(state)) return;
  const now = calendarNow(state);
  if (now < LISTED) return;
  const p = purchaseOf(state) ?? publish(state, news);
  if (!p.passed) {
    const mine = Object.entries(p.roads).some(([id, e]) => !e.fate && state.companies[id]?.controller === PLAYER);
    if (!mine) delete p.bill;
    else if (now < p.vote) {
      p.bill ??= { monthsLeft: 0, support: purchaseSupport(state), staked: STAKED } as BillTrack;
      p.bill.monthsLeft = p.vote - now;
    }
    if (now < p.vote) return;
    vote(state, p, news);
    return;
  }
  const gone: string[] = [];
  for (const [id, e] of Object.entries(p.roads)) {
    if (e.fate !== 'bought') continue;
    if (!listable(state, id)) {
      delete p.roads[id];
      continue;
    }
    if (now >= e.due!) {
      const name = handOver(state, p, id, news);
      if (name) gone.push(name);
      continue;
    }
    const c = state.companies[id]!;
    const worth = (purchaseEach(state, id) * bondQuote(state)) / 100;
    c.price = Math.max(2, Math.round((c.price + TOWARD * (worth * 0.98 - c.price)) * 8) / 8);
  }
  if (gone.length) news.push({ kind: 'control', text: `The state takes over ${the(gone)}. The trains run as they did the day before, and the presidents are photographed on the steps.` });
}

// The goals.

/** A year from what stands beside your electric roads. */
const LINE_GOAL = 1_500_000;

/** What there is to win in Japan beside the fortune, for the Barons page and the summing up. */
export function japanGoals(state: RailGameState): { label: string; value: string; tip: string }[] {
  if (!isJapan(state.scenarioId) || !historyOn(state)) return [];
  const p = purchaseOf(state);
  const g = state.japan;
  const mine = Object.entries(state.companies).filter(([id, c]) => c.controller === PLAYER && milesOf(state, id) > 0).map(([id]) => id).sort((a, b) => milesOf(state, b) - milesOf(state, a));
  const over = !!p?.passed && !Object.values(p.roads).some((e) => e.fate === 'bought' && state.companies[Object.keys(p.roads).find((k) => p.roads[k] === e)!]?.controller === PLAYER);
  const yours = p?.sold.filter((x) => x.mine).sort((a, b) => b.pct - a.pct)[0];
  const best = p?.sold.reduce((a, x) => Math.max(a, x.pct), 0) ?? 0;
  const served = g?.served ?? {};
  const wars = Object.keys(served).length;
  const well = Object.values(served).filter((x) => x === 'time').length;
  const line = alongYourLines(state);
  const wide = g?.gauge;
  const worth = g?.after ?? Math.round(railNetWorth(state));
  return [
    { label: 'A private railroad still', value: !p?.passed ? 'Not yet tested' : !mine.length ? 'No, you run no railroad now' : over ? `Yes, the ${short(state, mine[0]!)}, ${Math.round(milesOf(state, mine[0]!))} miles` : 'Not yet settled', tip: 'Run a private railroad of your own when the state has bought the rest.' },
    { label: 'The best price', value: yours ? (yours.pct >= best ? `Yes, ${coin(yours.each, 2)} a share for the ${short(state, yours.id)}` : `No, ${Math.round(yours.pct * 100)} for each 100 of the ${short(state, yours.id)}, and another road got ${Math.round(best * 100)}`) : 'You have sold nothing to the state', tip: 'Sell a road of yours to the state for more, against the par of its shares, than any other road gets.' },
    { label: 'The army on time', value: wars ? (well === wars ? `Yes, in ${wars > 1 ? 'both wars' : 'one war'}` : `No, in ${well} of ${wars}`) : 'No road of yours has been called on', tip: 'When the army takes over the timetable of a road of yours, get its divisions to the ships on time.' },
    { label: 'A line that people live on', value: line.year >= LINE_GOAL ? `Yes, ${coin(line.year)} a year from what stands beside it` : line.sites ? `No, ${coin(line.year)} a year from ${line.sites} ${line.sites > 1 ? 'things' : 'thing'} beside it` : 'Nothing of yours stands beside a line', tip: `Have an electric road of your own, with houses, baths, light and a store along it that bring in ${coin(LINE_GOAL)} a year.` },
    { label: 'The gauge of the country', value: wide?.won !== undefined ? 'Wide, by an act of the Diet' : wide?.went.second ? 'Narrow, and the Seiyukai has its branch lines' : wide?.went.first ? 'Narrow, so far' : 'Not yet before the Diet', tip: 'The bill for the wide gauge comes to the Diet in 1911, and again in 1918. In life it lost both times.' },
    { label: 'Richer than before the earthquake', value: g?.before === undefined ? 'The ground has not moved' : worth > g.before ? `Yes, ${coin(worth)} against ${coin(g.before)}` : `No, ${coin(worth)} against ${coin(g.before)}`, tip: 'Be worth more at the end of the depression than you were on the last day of August 1923.' },
  ];
}
