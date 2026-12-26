import type { ManagerSpec } from './agents';
import { bondLedger, RETIRE_PREMIUM } from './banks';
import { costsKept, laneOf } from './carriage';
import { PLAYER, publicShares } from './control';
import { defaulted, exchangeOf, instrumentsOf, listed } from './exchange';
import { estimateYear, foundProblem, OUTPUT_LEVELS, planContext, planWorks, siteProblemFor, WORKS_KINDS, worksLabel, worksOf, type OutputLevel, type WorksKind } from './industry';
import { loanRate, personalLoan } from './loans';
import type { Matter } from './manager';
import { callRate, marginLoan } from './margin';
import { coin } from './money';
import { at, LONG, type OfficePage, type OfficeView, type Step } from './officeBooks';
import { officeRoads, otherRoads, printedResults } from './officeRoads';
import { operateMonth } from './operations';
import { upkeep } from './personal';
import { buildingLeft, harvestTrade, monthBudgets, monthInput, plantOf, railNetWorth, trailing, worldOf, type RailGameState } from './railGame';
import { rateCap } from './politics';
import { poolOf, relativeRate, standardRate } from './rivals';
import { linesOf } from './shipping';
import { officePage } from './statistician';
import { FREIGHT_LABEL, FREIGHTS } from './traffic';
import type { Freight } from './types';
import { wageForecast } from './wagesWatch';

// What your manager looks for. Every worry and every chance is taken from the
// Statistician's Office's own pages, or from the sums the game itself works
// by, so what he says is what the page he opens shows. He only reads.

export type Found = Omit<Matter, 'since'>;
type Sees = ManagerSpec['sees'];

/** A sum as a man says it: three figures of it, and noughts or millions. */
export function about(n: number): string {
  const x = Math.abs(n);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, x))) - 2);
  const round = Math.round(x / step) * step;
  return round < 1_000_000 ? coin(round) : `${coin(round / 1_000_000, 2).replace(/\.?0+$/, '')} million`;
}
const pct = (x: number, places = 0): string => `${(x * 100).toFixed(places)}%`;
const COUNTS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const lately = (months: number): string => (months <= 1 ? 'in the last month' : `in the last ${COUNTS[months] ?? months} months`);
const page = (state: RailGameState, path: Step[], more: Partial<OfficeView> = {}): OfficePage =>
  officePage(state, worldOf(state).network, { path, period: { unit: 'year' }, beside: 'before', ...more });
const short = (state: RailGameState, road: string): string => worldOf(state).network.railroads.get(road)?.short ?? road;
const town = (state: RailGameState, city: string): string => worldOf(state).network.cities.get(city)?.name ?? city;
/** Your own roads with books, but for those a receiver runs. */
const running = (state: RailGameState): string[] => officeRoads(state).filter((id) => state.companies[id]!.receivership === 0);

// ---- What goes wrong ----

/** The months of books he wants before he says a thing loses money. */
const BOOKS = 12;
/** A road's losing lanes are worth a word from this part of its earnings. */
const LANES = 0.01;
/** A quarter's net this far under the same months a year before, against what it was and against what the road takes in. */
const SLIDE = 0.25;
const SLIDE_GROSS = 0.04;
/** A works sells less than this part of what it sold the year before. */
const SOLD = 0.8;
/** A road pays its shareholders more than it earns when its earnings cover less than this part of the dividend. */
const COVER = 0.9;

/** What its freight cost to haul is only known for the months a road has been yours. He goes by the last twelve, or the last three where there are fewer. */
export function laneMonths(state: RailGameState, road: string): 'year' | 'quarter' | undefined {
  const book = state.carriage?.[road];
  const kept = book ? book.months.slice(-12).filter((m) => costsKept(book, m)).length : 0;
  return kept >= 12 ? 'year' : kept >= 3 ? 'quarter' : undefined;
}

function losingLanes(state: RailGameState, road: string): Found[] {
  const unit = laneMonths(state, road);
  if (!unit) return [];
  const p = page(state, [{ k: 'road', id: road }, { k: 'gross' }], { split: 'lane', period: { unit } });
  const lost = p.losing;
  if (!lost?.lanes) return [];
  const months = LONG[unit];
  const year = (lost.lost * 12) / months;
  if (year < LANES * trailing(state.companies[road]!.results).gross) return [];
  const worst = p.parts.filter((x) => x.step?.k === 'lane' && (x.cleared ?? 0) < 0 && !x.key.startsWith('>>')).sort((a, b) => a.cleared! - b.cleared!)[0];
  const lane = worst && laneOf(worst.key);
  return [{
    key: `lanes:${road}`, worth: year, title: `The ${short(state, road)} hauls freight at a loss`,
    detail: `${lost.lanes} of its ${lost.of} lanes by name cost more to haul than they pay, ${about(lost.lost)} more ${lately(months)}.${lane?.from && lane.to ? ` Worst is ${FREIGHT_LABEL[lane.freight].toLowerCase()} from ${town(state, lane.from)} to ${town(state, lane.to)}, which lost ${about(worst!.cleared!)}.` : ''}`,
  }];
}

function losingRoad(state: RailGameState, road: string): Found[] {
  const p = page(state, [{ k: 'road', id: road }]);
  if (p.months < BOOKS || p.main >= 0) return [];
  const interest = -(p.parts.find((x) => x.key === 'interest')?.main ?? 0);
  const trains = p.main + interest;
  return [{
    key: `net:${road}`, worth: -p.main, title: `The ${short(state, road)} loses money`,
    detail: `It lost ${about(p.main)} ${lately(p.months)}. ${trains > 0 ? `The trains cleared ${about(trains)}, and interest took ${about(interest)}.` : 'The trains cost more than they bring in, before any interest is paid.'}`,
  }];
}

function slidingRoad(state: RailGameState, road: string): Found[] {
  const asked = { period: { unit: 'quarter' }, beside: 'lastYear' } as const;
  const p = page(state, [{ k: 'road', id: road }], asked);
  const then = p.beside;
  const gross = p.parts.find((x) => x.key === 'gross');
  if (then === undefined || !gross || p.months < 3) return [];
  const drop = then - p.main;
  if (then <= 0 || drop < SLIDE * then || drop < SLIDE_GROSS * gross.main) return [];
  // The account that moved most against you, and for earnings the goods.
  const cause = p.parts.filter((x) => x.beside !== undefined).sort((a, b) => a.main - a.beside! - (b.main - b.beside!))[0];
  let why = '';
  if (cause?.key === 'gross') {
    const goods = page(state, [{ k: 'road', id: road }, { k: 'gross' }], { ...asked, split: 'goods' });
    const less = goods.parts.filter((x) => x.beside !== undefined && !x.rest).sort((a, b) => a.main - a.beside! - (b.main - b.beside!))[0];
    if (less && less.main < less.beside!) why = ` ${less.label} brought in ${about(less.beside! - less.main)} less.`;
  } else if (cause) why = ` ${cause.key === 'interest' ? 'Interest' : 'Working expenses'} took ${about(cause.beside! - cause.main)} more.`;
  return [{
    key: `slide:${road}`, worth: drop * 4, title: `The ${short(state, road)} earns less than a year ago`,
    detail: `It ${p.main < 0 ? `lost ${about(p.main)}` : `cleared ${about(p.main)}`} ${lately(p.months)}, ${p.main < 0 ? 'where it cleared' : 'against'} ${about(then)} in the same months a year before.${why}`,
  }];
}

const firmPath = (kind: 'works' | 'line', id: number): Step[] => [{ k: 'worth' }, { k: 'gain', id: kind === 'works' ? 'works' : 'shipping' }, { k: 'firm', id: `${kind}:${id}` }];

function losingFirm(state: RailGameState, kind: 'works' | 'line', f: { id: number; name: string }): Found[] {
  const p = page(state, firmPath(kind, f.id));
  if (p.months < BOOKS || p.main >= 0) return [];
  const [most] = p.parts.filter((x) => x.out).sort((a, b) => a.main - b.main);
  return [{
    key: `firm:${kind}:${f.id}`, worth: -p.main, title: `${f.name} loses money`,
    detail: `It lost ${about(p.main)} ${lately(12)}.${most ? ` ${most.label} took the most, ${about(most.main)}.` : ''}`,
  }];
}

/** A works that sold much less last year than the year before. That is known when the year's books are closed, and is old news by summer. */
function fewerBuyers(state: RailGameState, w: { id: number; name: string }): Found[] {
  if (state.month > 6) return [];
  const year = state.year - 1;
  const sales = (y: number) => page(state, [...firmPath('works', w.id), { k: 'entry', id: 'sales' }], { split: 'buyer', period: { unit: 'one', year: y } });
  const p = sales(year);
  if (p.beside === undefined || p.main > SOLD * p.beside) return [];
  const now = new Map(p.parts.map((x) => [x.key, x.main]));
  const less = sales(year - 1).parts.map((x) => ({ who: x.label, by: x.main - (now.get(x.key) ?? 0) })).sort((a, b) => b.by - a.by)[0];
  const pages = state.yearbook?.pages ?? [];
  const net = (y: number) => pages.find((b) => b.year === y)?.firms[`works:${w.id}`]?.net ?? 0;
  return [{
    key: `buyers:works:${w.id}`, worth: Math.max(net(year - 1) - net(year), (p.beside - p.main) / 5), title: `${w.name} is losing its buyers`,
    detail: `It sold ${about(p.main)} of goods in ${year}, against ${about(p.beside)} the year before.${less && less.by > 0 ? ` ${less.who} took ${about(less.by)} less.` : ''}`,
  }];
}

/** Shares you hold in a road that someone else runs, where it loses money or pays out more than it earns. By its own accounts, since you see no others. */
function weakShares(state: RailGameState, road: string): Found[] {
  const c = state.companies[road]!;
  const mine = state.holdings[road] ?? 0;
  if (mine <= 0 || c.shares <= 0 || c.receivership > 0 || c.results.length < BOOKS) return [];
  const { net } = trailing(printedResults(state, road));
  const each = net / c.shares;
  const name = `The ${short(state, road)}`;
  const hold = `You hold ${mine.toLocaleString('en-US')} of its shares.`;
  if (net < 0) return [{ key: `share:${road}`, worth: -each * mine, title: `${name} loses money, and you own shares in it`, detail: `Its accounts show a loss of ${about(net)} ${lately(12)}. ${hold}` }];
  if (!c.dividend || each >= COVER * c.dividend) return [];
  return [{
    key: `share:${road}`, worth: (c.dividend - each) * mine, title: `${name} pays out more than it earns`,
    detail: `It pays ${coin(c.dividend, 2)} a share a year and earned ${coin(each, 2)} by its own accounts. The dividend may be cut. ${hold}`,
  }];
}

export function worriesFor(state: RailGameState, sees: Sees): Found[] {
  const found: Found[] = [];
  if (sees.includes('worries')) {
    for (const road of running(state)) {
      const loss = losingRoad(state, road);
      found.push(...losingLanes(state, road), ...loss, ...(loss.length ? [] : slidingRoad(state, road)));
    }
    for (const w of worksOf(state)) if (w.building <= 0) found.push(...losingFirm(state, 'works', w), ...fewerBuyers(state, w));
    for (const l of linesOf(state)) found.push(...losingFirm(state, 'line', l));
  }
  if (sees.includes('chances')) for (const road of otherRoads(state)) found.push(...weakShares(state, road));
  return found;
}

// ---- What could go better ----

/** The months he tries other rates over, one of spring and one of fall, and how far from today's he will go. */
const TRIALS = [4, 10];
const STEP = 0.1;
const FAR = 3;
/** What better rates must add to a year, as a part of what the road takes in. Lower ones must add more, since the other roads answer a cut. */
const BETTER = { up: 0.01, down: 0.03 };

/**
 * What a road would clear in a year at other rates, by running its months
 * again with nothing else changed. Its own traffic is all it needs: only the
 * freight that could go by the road, by any route.
 */
export function rateTrial(state: RailGameState, road: string): (share: number) => number {
  const world = worldOf(state);
  const plants = Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world)]));
  const budgets = monthBudgets(state, world);
  const calm = Object.fromEntries(FREIGHTS.map((f) => [f, f === 'grain' ? harvestTrade(state) : 1])) as Record<Freight, number>;
  const months = TRIALS.map((month) => {
    const input = monthInput({ ...state, month }, world, plants, budgets, calm, true);
    return { ...input, flows: input.flows.filter((f) => f.routes.some((r) => r.legs.some((l) => l.railroad === road))) };
  });
  const run = (rate: number) => months.reduce((s, input) => {
    const r = operateMonth({ ...input, rates: { ...input.rates, [road]: rate } }).results[road]!;
    return { gross: s.gross + r.gross, running: s.running + r.runningCost };
  }, { gross: 0, running: 0 });
  const now = run(state.companies[road]!.rateIndex);
  const year = state.companies[road]!.results.slice(-12);
  const gross = year.reduce((s, r) => s + r.gross, 0);
  const cost = year.reduce((s, r) => s + r.runningCost, 0);
  const standard = standardRate(state, road);
  // The change is taken on the year the road has had, so its seasons and its luck are in it.
  return (share) => {
    const then = run(share * standard);
    return now.gross > 0 && now.running > 0 ? gross * (then.gross / now.gross - 1) - cost * (then.running / now.running - 1) : 0;
  };
}

/** One road a month, in turn: whether it would clear more at other rates. A road in a pool has given its word. */
function betterRates(state: RailGameState): Found[] {
  const roads = running(state).filter((id) => state.companies[id]!.results.length >= BOOKS && !poolOf(state, id) && !state.companies[id]!.lease);
  const road = roads[at(state) % Math.max(1, roads.length)];
  if (!road) return [];
  const gain = rateTrial(state, road);
  const now = relativeRate(state, road);
  const cap = Math.min(1.5, rateCap(state, road) / standardRate(state, road));
  const start = Math.round(now / STEP) * STEP;
  let best = { share: now, gain: 0 };
  for (const way of [1, -1]) {
    for (let n = 1; n <= FAR; n++) {
      const share = Math.round((start + way * n * STEP) * 100) / 100;
      if (share > cap + 1e-9 || share < 0.5) break;
      const more = gain(share);
      if (more <= best.gain) break;
      best = { share, gain: more };
    }
    if (best.gain > 0) break;
  }
  const up = best.share > now;
  if (best.gain < (up ? BETTER.up : BETTER.down) * trailing(state.companies[road]!.results).gross) return [];
  return [{
    key: `rate:${road}`, chance: true, worth: best.gain, mark: Math.round(now * 1000) / 1000, title: `The ${short(state, road)} would earn more at ${up ? 'higher' : 'lower'} rates`,
    detail: `At ${pct(best.share)} of the standard tariff, against ${pct(now)} now, it would clear about ${about(best.gain)} more a year, if the other roads hold theirs.${up && best.share > 1.05 ? ' Farmers and merchants would grumble.' : ''}`,
  }];
}

/** A road's money that lies idle while it pays interest on bonds it could call in. Its treasurer may have said so already. */
function idleTreasury(state: RailGameState, road: string): Found[] {
  const c = state.companies[road]!;
  if (c.results.length < BOOKS) return [];
  const year = trailing(c.results);
  const now = at(state);
  const due = (c.issues ?? []).filter((i) => at(i) <= now + 12).reduce((s, i) => s + i.amount, 0);
  const spare = c.treasury - year.expenses / 4 - c.bondInterest / 2 - Math.max(0, buildingLeft(state, road)) - due;
  const dear = bondLedger(c).filter((l) => !l.due || at(l.due) > now + 24).sort((a, b) => b.rate - a.rate)[0];
  if (!dear || spare <= 0) return [];
  if (state.advised?.[`${road}:dear:${dear.index}`] !== undefined && now + 1 - state.advised[`${road}:dear:${dear.index}`]! < 12) return [];
  const amount = Math.min(dear.amount, spare / (1 + RETIRE_PREMIUM));
  return [{
    key: `idle:${road}`, chance: true, worth: amount * dear.rate, title: `The ${short(state, road)} has idle money and costly bonds`,
    detail: `Interest took ${about(year.interest)} ${lately(12)}, and its treasury holds ${about(spare)} more than its bills call for. Calling in ${about(amount)} of its ${pct(dear.rate, 1)} bonds would save ${about(amount * dear.rate)} a year.`,
  }];
}

const HOURS: Record<OutputLevel, string> = { shut: 'shut', half: 'on half time', full: 'on full time', push: 'with a night shift' };

/** A works that would clear more, or lose less, at another output at the prices of the month. */
function betterOutput(state: RailGameState): Found[] {
  const works = worksOf(state).filter((w) => w.building <= 0 && !w.strike && w.books.length >= 3);
  if (!works.length) return [];
  const ctx = planContext(state, worldOf(state));
  return works.flatMap((w) => {
    const now = planWorks(ctx, w);
    const best = (Object.keys(OUTPUT_LEVELS) as OutputLevel[]).map((output) => ({ output, net: output === w.output ? now.net : planWorks(ctx, { ...w, output }).net })).sort((a, b) => b.net - a.net)[0]!;
    const more = best.net - now.net;
    if (best.output === w.output || more < 0.1 * now.wages) return [];
    return [{
      key: `output:works:${w.id}`, chance: true as const, worth: more * 12, title: `${w.name} would do better ${HOURS[best.output]}`,
      detail: `At this month's prices it would ${best.net < 0 ? `lose ${about(best.net)}` : `clear ${about(best.net)}`} a month ${HOURS[best.output]}, against ${now.net < 0 ? `a loss of ${about(now.net)}` : about(now.net)} ${HOURS[w.output]}.`,
    }];
  });
}

/** Cash of your own beyond half a year of your bills. */
const spareCash = (state: RailGameState): number => state.cash - 6 * (wageForecast(state).due + upkeep(state));
/** Cash is idle when it is more than this part of all you are worth. */
const IDLE = 0.3;
/** A government paying more than this is paying for its past, unless even the safest pays about as much. */
const SOUND = 0.07;

/** Your own money: what you owe while you hold cash, and cash that earns nothing. */
function ownMoney(state: RailGameState): Found[] {
  const found: Found[] = [];
  let spare = spareCash(state);
  const owed = [
    { key: 'debt:bank', who: 'banker', loan: personalLoan(state), rate: loanRate(state) },
    { key: 'debt:margin', who: 'broker', loan: marginLoan(state), rate: callRate(state) },
  ].sort((a, b) => b.rate - a.rate);
  for (const { key, who, loan, rate } of owed) {
    const amount = Math.min(loan, spare);
    if (amount < 1) continue;
    spare -= amount;
    found.push({
      key, chance: true, worth: amount * rate, title: `You owe your ${who} while cash lies idle`,
      detail: `You owe ${about(loan)} at ${pct(rate, 1)}. Paying ${amount < loan ? `${about(amount)} of it` : 'it'} back from your cash would save ${about(amount * rate)} a year.`,
    });
  }
  if (spare > IDLE * railNetWorth(state)) {
    const { prices } = exchangeOf(state);
    const paying = instrumentsOf(state)
      .filter((i) => i.kind === 'government' && !!i.income && listed(state, i) && !defaulted(state, i) && prices[i.id]! > 0)
      .map((i) => ({ i, pays: i.income! / prices[i.id]! })).sort((a, b) => b.pays - a.pays);
    const best = paying.find((x) => x.pays <= Math.max(SOUND, paying.at(-1)!.pays * 1.25));
    if (best) found.push({
      key: 'cash', chance: true, worth: spare * best.pays, title: 'Your cash earns nothing',
      detail: `You hold ${about(state.cash)}, far more than your bills call for. ${best.i.name} pay ${pct(best.pays, 1)} on their price today.`,
    });
  }
  return found;
}

/** A road that earns this much more on its price than most is cheap, if it pays a dividend it can afford. */
const CHEAP = 1.2;
const PAID_UP = 1.2;

/** The share that earns most for its price among the roads other people run. What a road prints is all he has to go by. */
function cheapShare(state: RailGameState): Found[] {
  const roads = otherRoads(state).flatMap((id) => {
    const c = state.companies[id]!;
    if (c.crown || c.receivership > 0 || c.shares <= 0 || c.price <= 0 || c.results.length < BOOKS) return [];
    const printed = printedResults(state, id);
    const net = trailing(printed).net;
    const before = printed.length >= 24 ? trailing(printed.slice(0, -12)).net : net;
    return [{ id, c, each: net / c.shares, earns: net / c.shares / c.price, steady: net >= 0.9 * before }];
  });
  const middle = roads.map((r) => r.earns).filter((e) => e > 0).sort((a, b) => a - b);
  const usual = middle[Math.floor(middle.length / 2)];
  if (!usual || roads.length < 5) return [];
  const r = roads.filter((x) => x.steady && x.c.dividend > 0 && x.each >= PAID_UP * x.c.dividend && x.earns >= CHEAP * usual && publicShares(state, x.id) > 0).sort((a, b) => b.earns - a.earns)[0];
  if (!r) return [];
  const spend = Math.min(spareCash(state) / 2, publicShares(state, r.id) * r.c.price * 0.2);
  return [{
    key: `cheap:${r.id}`, chance: true, worth: Math.max(0, spend) * r.earns, title: `The ${short(state, r.id)} is cheap for what it earns`,
    detail: `At ${coin(r.c.price, 2)} its shares earn ${pct(r.earns)} on their price by its own accounts, where most roads' earn ${pct(usual)}. They pay ${pct(r.c.dividend / r.c.price, 1)}.`,
  }];
}

/** Years a new works may take to pay for itself, and the most of your cash he would put in one. */
const PAYBACK = 5;
const PART = 0.5;

function siteAt(state: RailGameState, kind: WorksKind, city: string, ctx: ReturnType<typeof planContext>): Found | undefined {
  const world = worldOf(state);
  if (siteProblemFor(state, world.network, kind, city) || foundProblem(state, world.network, kind, city)) return undefined;
  const e = estimateYear(state, world, kind, city, ctx);
  if (e.net <= 0 || e.cost > PAYBACK * e.net || e.cost > PART * state.cash) return undefined;
  const what = worksLabel(kind, state.year, state.scenarioId);
  const plain = what.startsWith('Bessemer') ? what : what.toLowerCase();
  const many = /^(oil wells|wharves)/.test(plain) || plain.endsWith('works');
  return {
    key: `site:${kind}:${city}`, chance: true, worth: e.net, title: `${many ? what : `${/^[aeiou]/i.test(plain) ? 'An' : 'A'} ${plain}`} at ${town(state, city)} would pay`,
    detail: `A small start would cost ${about(e.cost)} and clear about ${about(e.net)} a year at the usual prices.`,
  };
}

/** One kind of works a month, in turn, over every town on the map: the site that would soonest pay for itself. */
function newSite(state: RailGameState): Found[] {
  const kind = WORKS_KINDS[at(state) % WORKS_KINDS.length]!;
  const ctx = planContext(state, worldOf(state));
  const sites = worldOf(state).scenario.cities.flatMap((c) => siteAt(state, kind, c.id, ctx) ?? []);
  return sites.sort((a, b) => b.worth - a.worth).slice(0, 1);
}

export function chancesFor(state: RailGameState, sees: Sees): Found[] {
  const found: Found[] = [];
  if (sees.includes('chances')) found.push(...betterRates(state), ...running(state).flatMap((road) => idleTreasury(state, road)), ...betterOutput(state), ...ownMoney(state));
  if (sees.includes('outside')) found.push(...cheapShare(state), ...newSite(state));
  return found;
}

/**
 * A matter he did not come round to this month, if it still holds. He tries one
 * road's rates and one kind of works at a time, so those wait for their turn:
 * the rates while they are as they were, and the site while it would still pay.
 */
export function stillGood(state: RailGameState, m: Matter): Found | undefined {
  const [what, id = '', city = ''] = m.key.split(':');
  if (what === 'rate') {
    const c = state.companies[id];
    return c?.controller === PLAYER && c.receivership === 0 && !poolOf(state, id) && Math.abs(relativeRate(state, id) - (m.mark ?? 0)) < STEP / 4 ? m : undefined;
  }
  return what === 'site' ? siteAt(state, id as WorksKind, city, planContext(state, worldOf(state))) : undefined;
}
