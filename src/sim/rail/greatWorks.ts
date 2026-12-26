import { crossingAt, crossingsOf, crossingWeight, FERRY_DRAG, setCrossing } from './bridges';
import { calendarNow, fundsTrack, historyOn, monthAt } from './datedHistory';
import { PLAYER } from './control';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { routeMiles } from './network';
import { buildPrice } from './prices';
import { trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { grant, powerTerms, powerWays } from './runningPowers';
import type { Railroad } from './types';

// The great works: the Midland's own road to Scotland over the fells from
// Settle, the bridge over the Tay that fell and the one that did not, the
// tunnel under the Severn, and the Forth Bridge. History builds them on their
// dates. If the company is yours the engineers bring the drawings to you, and
// what they say it will cost is what engineers say.

export type GreatWorkId = 'settle' | 'tay' | 'severn' | 'forth';
export type GreatPlan = 'build' | 'terms' | 'light' | 'stout' | 'share' | 'guarantee';

export interface GreatWork { id: GreatWorkId; road: string; plan: GreatPlan; cost: number; spent: number; due: number; /** What nobody foresaw has happened. */ struck?: boolean }
export interface GreatBooks {
  works?: GreatWork[];
  /** Engineers waiting for your answer. */
  offers?: { id: GreatWorkId; road: string; until: number }[];
  /** Sir Thomas Bouch's bridge over the Tay, while it stands: whose, and since when. */
  light?: { road: string; from: string; to: string; since: number };
  /** The month it fell. */
  fell?: number;
  /** Companies that guaranteed the Forth Bridge's four percent. */
  partners?: string[];
}

export interface PlanView { plan: GreatPlan; label: string; cost: number; months: number; /** What it would bring in a year, where that can be told. */ gain?: number; points: string[] }

interface Spec {
  title: string;
  from: number;
  /** The last month anyone would take it up. */
  to: number;
  offer: (state: RailGameState, road: string) => string;
}

const FORTH_CAPITAL = 3_200_000;
const FORTH_RATE = 0.04;
/** What each company stood for of the Forth Bridge: the North British builds, the English companies guarantee. */
const FORTH_PARTS: Record<string, number> = { 'north-british': 0.35, midland: 0.3, 'great-northern': 0.175, 'york-newcastle-berwick': 0.175 };
export const FORTH_OPENS = monthAt(1890, 3);
const FORTH_LIFT = { passengers: 1.04, merchandise: 1.025 };
const TAY_OPENS = monthAt(1878, 6);
const TAY_FALLS = monthAt(1879, 12);
const TAY_AGAIN = monthAt(1887, 6);
/** The odds in a winter month that a gale finds a bridge of that sort out, after the first. */
const GALE = 0.05;
const OFFER_MONTHS = 6;
/** How far the Settle and Carlisle ran over its estimate, and what the Great Spring adds under the Severn. */
const FELLS = 0.55;
const SPRING = 0.35;

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const roadOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id);
const line = (r: Railroad | undefined, a: string, b: string) => r?.segments.find((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
const stopsAt = (r: Railroad | undefined, town: string) => !!r?.segments.some((s) => s.from === town || s.to === town);
const heirOf = (state: RailGameState, id: string) => { let road = id; for (let i = 0; i < 10 && state.merged?.[road]; i++) road = state.merged[road]!; return road; };
const atPrices = (state: RailGameState, sum: number) => Math.round((sum * buildPrice(state)) / 10_000) * 10_000;

export const GREAT_WORKS: Record<GreatWorkId, Spec> = {
  settle: {
    title: 'Over the Fells to Carlisle', from: monthAt(1866, 7), to: monthAt(1890, 1),
    offer: (s, r) => `Your ${shortOf(s, r)}'s wagons for Scotland stop at Ingleton, and its passengers cross the platform to another company's coal train. Mr. Crossley has walked a line of your own from Settle to Carlisle, over the top of England. It is seventy miles of bog and rock where nobody lives.`,
  },
  tay: {
    title: 'A Bridge over the Tay', from: monthAt(1870, 7), to: monthAt(1914, 7),
    offer: (s, r) => `Every passenger your ${shortOf(s, r)} brings to Dundee has been seasick. Mr. Thomas Bouch has drawings for a bridge two miles long, on piers so slender that it can be done for a price nobody else will name. Another engineer would make it heavier. Mr. Bouch asks what for.`,
  },
  severn: {
    title: 'Under the Severn', from: monthAt(1872, 7), to: monthAt(1914, 7),
    offer: (s, r) => `Your ${shortOf(s, r)} takes a day's coal to Bristol by way of Gloucester, which is ninety miles, or puts it on a boat. Mr. Charles Richardson would go under the river, two miles and a quarter of it, through whatever is there.`,
  },
  forth: {
    title: 'The Forth Bridge', from: monthAt(1882, 7), to: FORTH_OPENS - 1,
    offer: (s, r) => FORTH_PARTS[r] === FORTH_PARTS['north-british']
      ? `Mr. Fowler and Mr. Baker have a design for the Forth, in steel, that no wind will move. It will cost ${coin(FORTH_CAPITAL)}. The Midland, the Great Northern and the North Eastern will carry two thirds of it if your ${shortOf(s, r)} finds the rest.`
      : `The Forth is to be bridged in steel, for ${coin(FORTH_CAPITAL)}. The companies whose trains will use it are asked to guarantee four percent on the money between them. Your ${shortOf(s, r)}'s part would be ${Math.round(partOf(r) * 1000) / 10}%.`,
  },
};
const partOf = (road: string) => FORTH_PARTS[road] ?? 0;

/** The ferry over a firth that a road works, if it has one. */
const ferryOf = (state: RailGameState, road: string, river: string) => crossingsOf(state, road).find((x) => x.river === river && x.type === 'ferry' && !x.out);
/** What a road would take in a year more with a bridge where it has a boat. */
function bridgeGain(state: RailGameState, road: string, river: string): number {
  const x = ferryOf(state, road, river);
  const c = state.companies[road]!;
  if (!x || c.results.length < 12) return 0;
  const w = FERRY_DRAG * crossingWeight(x.miles, routeMiles(roadOf(state, road)!));
  return trailing(c.results).gross * (x.origin === 'ferry' ? w : w / (1 - w));
}

/** Another company's way to Carlisle that would save building one. */
function wayNorth(state: RailGameState, road: string): { over: string; from: string; to: string; toll: number; least: number } | undefined {
  for (const r of worldOf(state).network.railroads.values()) {
    if (r.id === road || !stopsAt(r, 'carlisle') || state.companies[r.id]?.controller === PLAYER) continue;
    const way = powerWays(state, road, r.id).find((w) => w.to === 'carlisle');
    const terms = way && powerTerms(state, road, r.id, way.from, way.to);
    if (way && terms) return { over: r.id, from: way.from, to: way.to, toll: terms.toll, least: terms.least };
  }
  return undefined;
}

/** What a company of yours could do about one of the great works, this month. Empty when it is done, or none of its business. */
export function greatPlans(state: RailGameState, id: GreatWorkId, road: string): PlanView[] {
  const now = calendarNow(state);
  const spec = GREAT_WORKS[id];
  const r = roadOf(state, road);
  const g = state.interest?.great;
  if (!isInterest(state.scenarioId) || !r || state.companies[road]?.controller !== PLAYER || now < spec.from || now > spec.to || g?.works?.some((w) => w.id === id)) return [];
  if (id === 'settle') {
    if (heirOf(state, 'midland') !== road || !stopsAt(r, 'skipton') || stopsAt(r, 'carlisle')) return [];
    const way = wayNorth(state, road);
    return [
      { plan: 'build', label: 'Build', cost: atPrices(state, 2_300_000), months: 78, points: ['Eighty-seven miles, Skipton to Carlisle', 'Your own way to Scotland, and nobody\'s leave to ask', 'The estimate is an estimate'] },
      ...(way ? [{ plan: 'terms' as const, label: `Use the ${shortOf(state, way.over)}'s`, cost: 0, months: 0, points: [`It takes ${Math.round(way.toll * 100)}% of what your trains earn on the way`, 'Nothing to build', 'For ten years, and then at its price'] }] : []),
    ];
  }
  if (id === 'tay') {
    const x = ferryOf(state, road, 'Tay');
    if (!x) return [];
    const gain = bridgeGain(state, road, 'Tay');
    return [
      ...(!g?.fell && now < TAY_FALLS ? [{ plan: 'light' as const, label: 'Mr. Bouch\'s bridge', cost: atPrices(state, 350_000), months: 72, gain, points: ['The longest bridge in the world', 'Half the iron of the other design, and half the price', 'He has not been asked about the wind'] }] : []),
      { plan: 'stout', label: 'A heavier one', cost: atPrices(state, 700_000), months: 66, gain, points: ['Two tracks on double piers', 'Built to stand a gale'] },
    ];
  }
  if (id === 'severn') {
    if (!stopsAt(r, 'bristol') || !stopsAt(r, 'newport-wales') || line(r, 'bristol', 'newport-wales')) return [];
    return [{ plan: 'build', label: 'Dig', cost: atPrices(state, 1_250_000), months: 120, points: ['Bristol to Newport in twenty-five miles, and not a hundred', 'South Wales coal goes straight to London and Southampton', 'Nobody knows what is under the river'] }];
  }
  if (!partOf(road) || g?.partners?.includes(road)) return [];
  if (road === 'north-british') {
    if (!stopsAt(r, 'edinburgh') || !stopsAt(r, 'dunfermline') || line(r, 'edinburgh', 'dunfermline')) return [];
    return [{ plan: 'share', label: 'Build it together', cost: atPrices(state, FORTH_CAPITAL * partOf(road)), months: Math.max(48, FORTH_OPENS - now), points: ['Your part of the money, and the others find theirs', 'A line from Edinburgh to Dunfermline with no boat in it'] }];
  }
  // The English companies have a bridge to guarantee only if someone is going to build it.
  const nb = state.companies['north-british'];
  if (!nb || (nb.controller === PLAYER && !line(roadOf(state, 'north-british'), 'edinburgh', 'dunfermline') && !g?.works?.some((w) => w.id === 'forth'))) return [];
  return [{ plan: 'guarantee', label: 'Guarantee', cost: 0, months: 0, points: [`${coin(guarantee(road))} a year from the day it opens`, `${Math.round((FORTH_LIFT.passengers - 1) * 100)}% more passengers and ${Math.round((FORTH_LIFT.merchandise - 1) * 1000) / 10}% more goods, once it is open`] }];
}
const guarantee = (road: string) => Math.round((FORTH_CAPITAL * FORTH_RATE * partOf(road)) / 100) * 100;

/** The works a company of yours could take up now. */
export const greatOpen = (state: RailGameState, road: string): GreatWorkId[] => (Object.keys(GREAT_WORKS) as GreatWorkId[]).filter((id) => greatPlans(state, id, road).length > 0);
export const greatUnderWay = (state: Pick<RailGameState, 'interest'>, road: string): GreatWork[] => state.interest?.great?.works?.filter((w) => w.road === road) ?? [];

export function greatProblem(state: RailGameState, road: string, id: GreatWorkId, plan: GreatPlan | 'stop'): string | null {
  const c = state.companies[road];
  if (state.finished || !c || c.controller !== PLAYER || !(id in GREAT_WORKS)) return 'You do not run this company.';
  if (plan === 'stop') return greatUnderWay(state, road).some((w) => w.id === id) ? null : 'There is nothing to stop.';
  const p = greatPlans(state, id, road).find((x) => x.plan === plan);
  if (!p) return 'It cannot be done now.';
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  const first = p.months ? Math.ceil(p.cost / p.months) * 6 : 0;
  return c.treasury < first ? `The engineers want to see ${coin(first)} in the treasury first, six months' work.` : null;
}

/** Take up one of the great works, or give it up. The caller checks greatProblem. Mutates the state. */
export function takeGreat(state: RailGameState, road: string, id: GreatWorkId, plan: GreatPlan | 'stop', news: RailNews[]): void {
  const g = (interestOf(state).great ??= {});
  const now = calendarNow(state);
  const name = shortOf(state, road);
  if (plan === 'stop') {
    g.works = g.works!.filter((w) => !(w.id === id && w.road === road));
    if (!g.works.length) delete g.works;
    news.push({ kind: 'building', railroad: road, text: `Your ${name} gives it up. The men are paid off, and what has been spent stays where it was put.` });
    return;
  }
  const p = greatPlans(state, id, road).find((x) => x.plan === plan)!;
  g.offers = g.offers?.filter((o) => !(o.id === id && o.road === road));
  if (!g.offers?.length) delete g.offers;
  if (plan === 'terms') {
    const w = wayNorth(state, road)!;
    grant(state, { road, over: w.over, from: w.from, to: w.to, toll: w.toll, ...(w.least ? { least: w.least } : {}), until: now + 120 });
    news.push({ kind: 'building', railroad: road, text: `Your ${name} will go to Carlisle over the ${shortOf(state, w.over)} for ${Math.round(w.toll * 100)}% of the takings. The engineers have rolled their drawings up again. It is remarked that the ${shortOf(state, w.over)} was never so polite before it heard of them.` });
    return;
  }
  if (plan === 'guarantee') {
    g.partners = [...(g.partners ?? []), road];
    news.push({ kind: 'building', railroad: road, text: `Your ${name} puts its name to the Forth Bridge. The money will come at four percent from people who have looked at the names and not at the drawings.` });
    return;
  }
  (g.works ??= []).push({ id, road, plan, cost: p.cost, spent: 0, due: now + p.months });
  const said: Record<GreatWorkId, string> = {
    settle: `Your ${name} will have its own road to Carlisle. Six thousand men are going up into the hills to live in huts and be rained on. The engineers say ${coin(p.cost)}.`,
    tay: plan === 'light' ? `Mr. Bouch has the order for the Tay. He says ${coin(p.cost)}, and that there is nothing about the wind that need trouble anybody.` : `The Tay will be bridged on double piers, for ${coin(p.cost)}. Mr. Bouch has told the Dundee papers that it is a great deal of iron.`,
    severn: `Your ${name} has begun a shaft on the Welsh side of the Severn. It is to go under the river, for ${coin(p.cost)}, and the geologists have been asked not to speak to the newspapers.`,
    forth: `Your ${name} will build the Forth Bridge with the three English companies. Its own part is ${coin(p.cost)}. Mr. Arrol of Glasgow has the contract, and has started by inventing the tools.`,
  };
  news.push({ kind: 'building', railroad: road, text: said[id] });
}

/** What nobody foresaw: once in each of the two that are dug. */
function trouble(state: RailGameState, w: GreatWork, news: RailNews[]): void {
  if (w.struck || (w.id !== 'settle' && w.id !== 'severn') || w.spent < w.cost * 0.45) return;
  w.struck = true;
  const more = atPrices(state, (w.id === 'settle' ? 2_300_000 * FELLS : 1_250_000 * SPRING));
  w.cost += more;
  w.due += w.id === 'settle' ? 9 : 20;
  const pop = state.companies[w.road]!.controller === PLAYER ? { pop: 'greatWork' as const } : {};
  news.push({ ...pop, kind: 'building', railroad: w.road, text: w.id === 'settle'
    ? `The boulder clay on the fells is like iron when it is dry and like soup when it is wet, and it is wet. Men go home after a week of it. Your ${shortOf(state, w.road)}'s line to Carlisle will cost ${coin(more)} more than the estimate. Mr. Crossley hopes to live to see one train on it.`
    : `A spring has broken into the workings under the Severn, more water than anybody has pumped before, and in a day the whole of it is drowned. A diver has gone a thousand feet along the heading in the dark to shut a door. It will be ${coin(more)} more, and the best part of two years, to be back where you were.` });
}

function finish(state: RailGameState, w: GreatWork, news: RailNews[]): void {
  const g = state.interest!.great!;
  const now = calendarNow(state);
  const opened = state.year + (state.month - 1) / 12;
  const r = roadOf(state, w.road);
  const name = shortOf(state, w.road);
  const mine = state.companies[w.road]!.controller === PLAYER;
  const lay = (from: string, to: string, miles: number) => { if (!line(r, from, to)) state.built.push({ railroad: w.road, from, to, miles, opened }); };
  let text = '';
  if (w.id === 'settle') {
    lay('skipton', 'carlisle', 87);
    text = `Your ${name}'s own trains run to Carlisle, over viaducts that cost a man for every arch and through a station a thousand feet up that is four miles from its village. There is no finer line in England, and hardly anybody on it.`;
  } else if (w.id === 'severn') {
    lay('bristol', 'newport-wales', 25);
    text = `The Severn Tunnel is open. Coal raised in Wales in the morning is in Southampton in the evening. Six great pumps are at work day and night, and must be for as long as anybody wants to use it.`;
  } else if (w.id === 'forth') {
    lay('edinburgh', 'dunfermline', 17);
    setCrossing(state, { railroad: w.road, from: 'edinburgh', to: 'dunfermline', river: 'Firth of Forth', type: 'steel', built: state.year });
    g.partners = [...new Set([...(g.partners ?? []), w.road])];
    text = `The Prince of Wales drives the last rivet of the Forth Bridge, which is gilded, and shakes hands with the chairman of the ${name}. It has six and a half million others. After the Tay nobody meant it to look anything but strong.`;
  } else {
    const x = crossingsOf(state, w.road).find((k) => k.river === 'Tay' && k.type === 'ferry');
    if (x) {
      setCrossing(state, { railroad: w.road, from: x.from, to: x.to, river: 'Tay', type: w.plan === 'light' ? 'iron' : 'steel', built: state.year });
      if (w.plan === 'light') g.light = { road: w.road, from: x.from, to: x.to, since: now };
    }
    text = w.plan === 'light'
      ? `The Tay Bridge is open, two miles of it, the longest in the world. The Queen has crossed and has made Mr. Bouch a knight. The painters say that you can feel it move, but painters are nervous men.`
      : `The Tay is bridged, on piers that a gunboat might hesitate to run into. The ferrymen have been given clocks.`;
  }
  news.push({ kind: 'building', railroad: w.road, ...(mine ? { pop: 'opened' as const } : {}), text });
}

function worksMonth(state: RailGameState, g: GreatBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  const done: GreatWork[] = [];
  for (const w of [...(g.works ?? [])]) {
    w.road = heirOf(state, w.road);
    const c = state.companies[w.road];
    if (!c) { g.works = g.works!.filter((x) => x !== w); continue; }
    if (c.receivership > 0) { w.due += 1; continue; }
    const left = w.cost - w.spent;
    const bill = Math.min(left, Math.ceil(left / Math.max(1, w.due - now)));
    if (c.controller !== PLAYER && c.treasury < bill) fundsTrack(state, w.road, bill);
    if (c.treasury < bill) {
      w.due += 1;
      if (c.controller === PLAYER) news.push({ kind: 'building', railroad: w.road, text: `The men have stopped on ${GREAT_WORKS[w.id].title.replace(/^(A|The|Over|Under)\b/, (x) => x.toLowerCase())} for want of ${coin(bill)}.` });
      continue;
    }
    c.treasury -= bill;
    c.invested += bill;
    w.spent += bill;
    trouble(state, w, news);
    if (w.spent < w.cost) continue;
    g.works = g.works!.filter((x) => x !== w);
    done.push(w);
  }
  if (g.works && !g.works.length) delete g.works;
  for (const w of done) finish(state, w, news);
}

/** The Tay of history, on every road but yours, and the night of the gale on any. Mutates the state. */
function tay(state: RailGameState, g: GreatBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  const done = interestOf(state).done;
  const roads = () => [...worldOf(state).network.railroads.values()].filter((r) => state.companies[r.id] && line(r, 'kirkcaldy', 'dundee'));
  if (historyOn(state) && now >= TAY_OPENS && !done.includes('tay-bridge')) {
    done.push('tay-bridge');
    for (const r of roads()) {
      const c = state.companies[r.id]!;
      const seg = line(r, 'kirkcaldy', 'dundee')!;
      if (c.controller === PLAYER || g.fell || crossingAt(state, r.id, seg, 'Tay').type !== 'ferry') continue;
      const late = now >= TAY_AGAIN;
      const cost = atPrices(state, late ? 990_000 : 350_000);
      if (c.treasury < cost) fundsTrack(state, r.id, cost);
      c.treasury -= cost;
      c.invested += cost;
      setCrossing(state, { railroad: r.id, from: seg.from, to: seg.to, river: 'Tay', type: late ? 'steel' : 'iron', built: late ? 1887 : state.year });
      // A game that was saved after the bridge fell has the second one.
      if (late || now > TAY_FALLS) { done.push('tay-again'); continue; }
      g.light = { road: r.id, from: seg.from, to: seg.to, since: now };
      news.push({ kind: 'building', railroad: r.id, text: `The ${r.short} opens the Tay Bridge, two miles long, the longest in the world. General Grant has been to see it, and said that it was a very long bridge. The Queen will cross next summer and make Mr. Bouch a knight.` });
    }
  }
  const l = g.light;
  if (l) {
    l.road = heirOf(state, l.road);
    const winter = state.month >= 11 || state.month <= 2;
    const r = roadOf(state, l.road);
    const seg = line(r, l.from, l.to);
    const c = state.companies[l.road];
    const x = r && seg && crossingAt(state, l.road, seg, 'Tay');
    if (!r || !seg || !c || !x || x.type !== 'iron' || x.out) delete g.light;
    else if (now === TAY_FALLS || (winter && now > TAY_FALLS && hash(`${now}|${state.seed}|gale over the firth`) < GALE)) {
      const mine = c.controller === PLAYER;
      delete g.light;
      g.fell = now;
      setCrossing(state, { railroad: l.road, from: seg.from, to: seg.to, river: 'Tay', type: 'iron', ...(x.built ? { built: x.built } : {}), out: { damage: 1, cause: 'gale', turn: state.year * 12 + state.month } });
      c.treasury -= atPrices(state, 60_000);
      c.price = Math.max(1, Math.round(c.price * 0.86 * 8) / 8);
      if (mine) state.notoriety = Math.min(100, state.notoriety + 8);
      news.push({ pop: 'disaster', kind: 'scandal', railroad: l.road, text: `On ${now === TAY_FALLS ? 'the Sunday after Christmas' : 'a Sunday night'}, in a gale, the high girders of ${mine ? `your ${r.short}'s` : 'the new'} Tay Bridge go down into the firth with the Edinburgh mail inside them. Seventy-five people are in the train and not one is saved. ${mine ? 'The wreck commissioner asks who chose the cheaper design, and has the minutes of the board in front of him. ' : ''}Sir Thomas Bouch will be found to have designed it badly, built it badly and kept it badly.` });
    }
  }
  if (historyOn(state) && now >= TAY_AGAIN && !done.includes('tay-again')) {
    done.push('tay-again');
    for (const r of roads()) {
      const c = state.companies[r.id]!;
      const seg = line(r, 'kirkcaldy', 'dundee')!;
      if (c.controller === PLAYER || !crossingAt(state, r.id, seg, 'Tay').out) continue;
      const cost = atPrices(state, 640_000);
      if (c.treasury < cost) fundsTrack(state, r.id, cost);
      c.treasury -= cost;
      c.invested += cost;
      setCrossing(state, { railroad: r.id, from: seg.from, to: seg.to, river: 'Tay', type: 'steel', built: state.year });
      news.push({ kind: 'building', railroad: r.id, text: `The second Tay Bridge is open, sixty feet from the stumps of the first. Mr. Barlow has used twice the metal, and some of the old girders. The driver of the first train over was seen to take off his hat.` });
    }
  }
}

/** The Forth Bridge's guarantee, from the companies of yours that signed. Mutates the state. */
function forth(state: RailGameState, g: GreatBooks): void {
  if (!g.partners || calendarNow(state) < FORTH_OPENS || !forthOpen(state)) return;
  for (const id of g.partners) {
    const c = state.companies[id];
    if (c && id !== 'north-british') c.treasury -= Math.round(guarantee(id) / 12);
  }
}
const forthOpen = (state: RailGameState) => [...worldOf(state).network.railroads.values()].some((r) => line(r, 'edinburgh', 'dunfermline'));

/** What the Forth Bridge brings the companies of yours that stood behind it. */
export function forthLift(state: RailGameState, road: string): { passengers: number; merchandise: number } | undefined {
  return state.interest?.great?.partners?.includes(road) && road !== 'north-british' && calendarNow(state) >= FORTH_OPENS && forthOpen(state) ? FORTH_LIFT : undefined;
}

/** The engineers bring you their drawings, once for each work and company. Mutates the state. */
function offers(state: RailGameState, g: GreatBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  const done = interestOf(state).done;
  if (g.offers) {
    g.offers = g.offers.filter((o) => o.until > now && greatPlans(state, o.id, o.road).length > 0);
    if (!g.offers.length) delete g.offers;
  }
  for (const [road, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0) continue;
    for (const id of greatOpen(state, road)) {
      const k = `great-${id}-${road}`;
      if (done.includes(k)) continue;
      done.push(k);
      (g.offers ??= []).push({ id, road, until: now + OFFER_MONTHS });
      news.push({ pop: 'greatWork', kind: 'building', railroad: road, text: GREAT_WORKS[id].offer(state, road) });
      // One roll of drawings to a company in a month.
      break;
    }
  }
}

/** A month of the great works. Mutates the state. */
export function greatWorksMonth(state: RailGameState, news: RailNews[]): void {
  if (calendarNow(state) < GREAT_WORKS.settle.from) return;
  const g = (interestOf(state).great ??= {});
  forth(state, g);
  tay(state, g, news);
  offers(state, g, news);
  // What changes the map comes last.
  worksMonth(state, g, news);
}
