import { familyName } from './era';
import { hash } from './executives';
import { coin } from './money';
import { buyOutPrice, rivalWorksOf, roomForWorks, sellerOf, theirContext, theirYear, worksName, type RivalWorks } from './capitalists';
import { controlledBy } from './control';
import { onMapCities } from './edgeTowns';
import { boldness, companiesRunBy, interestsOf, linesRunBy, mayGrab, MOST_LINES, payBaron, plenty, purseOf, type Interests } from './baronInterests';
import { blockPrice, syndicate } from './firmControl';
import { firmEarnings, firmEntries, firmKey, firmName, firmWorth, isLine, payDividend, printFirm, settleShort, stockOf, type Firm, type FirmEntry } from './firmMarket';
import {
  expandCost, EXPAND_MONTHS, foundingCostAt, kindOpen, monthIndex, siteProblemFor, SIZES, worksDebt, worksLabel, worksOf, WORKS_SPECS, type PlanContext, type WorksKind,
} from './industry';
import { borrowOnFleet, fleetOrder, reviewDue } from './lineOfficers';
import { railroadsAt } from './network';
import { nameFor } from './otherFirms';
import { companyCredit, joinFirms, joinIssue, outsideDemand } from './companyShares';
import { sellProceeds, worldOf, type RailGameState, type RailNews, type World } from './railGame';
import { baronActive } from './rivals';
import {
  callable, estimateLineYear, KIND_SPECS, LINE_BOND_SHARE, lineBondRate, lineDebt, newLine, orderFor, otherLinesOf, planLine, vesselCost, vesselOpen, VESSELS, type ShippingLine,
} from './shipping';
import type { Baron } from './types';
import { asWorks, blockMen, forMen, hasCompanies, logCompany, newCompany, newOwner, otherCosOf, shareFirms, type IndustryCo } from './worksCompany';
import { PLANT_MORTGAGE, WORKS_BOND_LIMIT, WORKS_BOND_YEARS, worksBondOffer, worksBondRoom } from './worksFinance';
import { ownersPlant } from './worksPlant';

// The rival barons in industry and in ships. A baron starts a works in a town
// his roads serve, buys one that is for sale, takes a company from the men who
// run it, or puts boats on the water from his own port. He pays what you would
// pay, for the same returns, out of his own purse. The public takes shares
// beside him, the houses lend on the works, and he is in the same trouble as
// anyone when it does not pay. A company he cannot carry goes to its creditors
// and comes up for sale.
//
// The limits are his own (baronInterests.ts), and how many works there are on
// the map is left to the market. His choices come from a hash of the month, so
// they disturb nobody else's dice.

/** The chance in a month that a baron looks about for something new. */
const LOOK_ODDS = 0.12;
/** How often, when he does, it is another man's company he looks at first. */
const TAKE_ODDS = 0.4;
/** Months between one works of his own and the next, and before he takes a company from another man. */
const FOUND_REST = 24;
const TAKE_REST = 12;
/** Months a baron keeps a company before he will hear of another baron's offer for it. */
const KEEPS_MONTHS = 48;
/** What a works, a line or another man's company must return a year on its price. */
const HURDLE = 0.12;
const TAKE_HURDLE = 0.09;
/** Put in the treasury of a new company, against the cost of its works. */
const PURSE = 0.06;
/** Each trade further down his list must promise this much more. */
const TASTE = 0.08;
/** The least of a new company he keeps, as you must. */
const LEAST_STAKE = 0.51;
/** Monthly odds of enlarging a works that pays this well, and the largest he builds to. */
const ENLARGE_ODDS = 0.06;
const BOOM_ODDS = 0.15;
const ENLARGE_AT = 0.13;
/** Nobody enlarges in times slacker than this, and in times better than the other everybody means to. */
const SLACK = 0.95;
const BOOM = 1;
/** The most new stock a company sells to grow, against what it has out. */
const GROWS_BY = 0.6;
const LARGEST = 2;
/** How bold owners must be to borrow for five years, and trust to renewing it, where others borrow for ten. */
const SHORT_BOLD = 0.5;
/** Monthly odds that bold owners bond a works in a boom to pay themselves a dividend, how bold they must be, and the least it is done for, against the capital. */
const BLEED_ODDS = 0.07;
const BLEED_BOLD = 0.5;
const BLEED_LEAST = 0.1;
/** Monthly odds that a company buys another owner's works, in ordinary times and in a boom, what the works must return, and the most works in one. */
const ABSORB_ODDS = 0.015;
const ABSORB_BOOM = 0.05;
const ABSORB_AT = 0.1;
const MOST_WORKS = 3;
/** The part of a treasury he will spend on plant. */
const SPENDS = 0.75;
/** What he sells of a company in a month, while the price is good, until he holds what he means to keep. */
const SELL_PACE = 0.02;
const SELL_AT = 0.97;
/** Months of accounts the public wants before it buys, and what it pays against a share's worth off the Exchange. */
const RECORD = 6;
const PRIVATE_BID = 0.92;
/** The most boats in a line of theirs, and how able the man is who orders them. */
const MOST_BOATS = 5;
const ORDERS_SKILL = 0.6;
/** The least a share is sold for when he puts more money into a company in trouble. */
const RESCUE_LEAST = 10;

// The month comes first: a hash hardly changes when only its last letters do.
const roll = (state: RailGameState, id: string, what: string): number => hash(`${monthIndex(state.year, state.month)}|${state.seed}|baron-industry|${what}|${id}`);
const rested = (state: RailGameState, id: string, months: number): boolean => monthIndex(state.year, state.month) - (state.baronVentures?.[id] ?? -Infinity) >= months;
const townName = (state: RailGameState, id: string): string => worldOf(state).network.cities.get(id)?.name ?? id;
const aWorks = (state: RailGameState, kind: WorksKind, plant?: string[]): string => {
  const label = worksName(worksLabel(kind, state.year, state.scenarioId, plant));
  return kind === 'wharves' ? label : `${/^[aeiou]/i.test(label) ? 'an' : 'a'} ${label}`;
};
/** The end of a sentence, where a town may have brought its own stop: Washington, D.C. */
const ended = (text: string): string => (text.endsWith('.') ? text : `${text}.`);

function ventured(state: RailGameState, id: string): void {
  (state.baronVentures ??= {})[id] = monthIndex(state.year, state.month);
}

/** The towns a baron's roads serve, his partner's with them, and any where he has a footing besides. */
export function reachOf(state: RailGameState, b: Baron, want: Interests): Set<string> {
  const { network } = worldOf(state);
  const roads = new Set([...controlledBy(state, b.id), ...(want.partner ? controlledBy(state, want.partner) : [])]);
  const out = new Set((want.seats ?? []).filter((c) => network.cities.has(c)));
  if (roads.size) for (const c of onMapCities(network.scenario.cities)) if (railroadsAt(network, c.id).some((r) => roads.has(r.id))) out.add(c.id);
  return out;
}

// ---- A works of his own ----

/** A works a baron might put his money in: a new one, or one that is for sale. */
export interface Venture {
  kind: WorksKind;
  city: string;
  cost: number;
  /** A year's earnings against the cost. */
  roi: number;
  plant: string[];
  buys?: RivalWorks;
}

/** The works a baron would think of now, the best first. */
export function venturesFor(state: RailGameState, b: Baron, ctx?: PlanContext): Venture[] {
  const want = interestsOf(b);
  if (!want?.trades.length) return [];
  const world = worldOf(state);
  const { network } = world;
  const look = ctx ?? theirContext(state, world);
  const reach = reachOf(state, b, want);
  const out: Venture[] = [];
  if (roomForWorks(state)) for (const city of reach) for (const kind of want.trades) {
    if (!kindOpen(kind, state.scenarioId, state.year) || siteProblemFor(state, network, kind, city, false)) continue;
    if (worksOf(state).some((w) => w.kind === kind && w.city === city) || rivalWorksOf(state).some((w) => w.kind === kind && w.city === city)) continue;
    const plant = ownersPlant(kind, state.scenarioId, `${city}|${kind}`, state.year, state.month);
    const cost = foundingCostAt(state, network, kind, city, plant);
    out.push({ kind, city, cost, roi: theirYear(look, kind, city, cost, plant) / cost, plant });
  }
  // One for sale by its creditors is worth a look wherever it is. One in private hands must be on his own roads.
  for (const r of rivalWorksOf(state)) {
    if (r.co !== undefined || r.building > 0 || !want.trades.includes(r.kind) || !(r.sale || reach.has(r.city))) continue;
    const cost = buyOutPrice(r);
    out.push({ kind: r.kind, city: r.city, cost, roi: (12 * r.earn) / Math.max(1, cost), plant: r.plant ?? [], buys: r });
  }
  const worth = (v: Venture) => v.roi * (1 - TASTE * want.trades.indexOf(v.kind));
  return out.filter((v) => v.roi >= HURDLE).sort((x, y) => worth(y) - worth(x) || (x.city < y.city ? -1 : 1));
}

/** How a baron would pay for something: the shares he takes, the ones the public takes, and the bonds. */
export interface Backing {
  capital: number;
  stake: number;
  bonds: number;
  /** His own money. */
  his: number;
}

/** How a baron would raise this much, or null where his part is more than he will put in one venture. */
export function backingFor(state: RailGameState, b: Baron, want: Interests, need: number, lend: number, roi: number): Backing | null {
  const bonds = Math.floor((lend * want.borrows) / 1000) * 1000;
  const capital = need - bonds;
  const stake = Math.max(LEAST_STAKE, 1 - outsideDemand({ creditCrunch: state.creditCrunch, notoriety: 0 }, roi));
  const his = Math.round(capital * stake);
  return his <= purseOf(state, b.id) ? { capital, stake, bonds, his } : null;
}

/** Whether any company in the game goes by this name. */
const named = (state: RailGameState, name: string) => shareFirms(state).some((f) => f.name === name);

/** Start a company of a baron's: his money and the public's in its treasury, and he in the chair. Mutates the state. */
function baronCompany(state: RailGameState, b: Baron, name: string, back: Backing): IndustryCo {
  const co = newCompany(state, name, back.capital, 0, 'half');
  delete co.cost;
  delete co.officerPay;
  co.owner = b.name;
  co.baron = b.id;
  co.block = Math.min(co.shares, Math.max(1, Math.round(co.shares * back.stake)));
  co.treasury = back.capital;
  payBaron(state, b.id, -Math.round((back.capital * co.block) / co.shares));
  (state.otherCos ??= []).push(co);
  return co;
}

/** Sell bonds on a works of a baron's, as deep as the houses will go and no deeper than he asks. Mutates the state; returns what the treasury got. */
function sellBonds(state: RailGameState, co: IndustryCo, r: RivalWorks, amount: number, bold: number): number {
  const w = asWorks(r);
  const sum = Math.floor(Math.min(amount, worksBondRoom(w)) / 1000) * 1000;
  if (sum < 1000) return 0;
  const offer = worksBondOffer(state, w, sum, 0);
  if (typeof offer === 'string') return 0;
  const id = state.nextWorks ?? 1;
  state.nextWorks = id + 1;
  (r.bonds ??= []).push({ id, amount: sum, rate: offer.rate, due: monthIndex(state.year, state.month) + WORKS_BOND_YEARS[bold >= SHORT_BOLD ? 0 : 1] * 12, issued: [state.year, state.month] });
  co.treasury += offer.proceeds;
  logCompany(co, state, `Sells ${coin(sum)} of bonds on ${r.name} at ${(offer.rate * 100).toFixed(1)}%.`);
  return offer.proceeds;
}

/** A baron puts up a works or buys one, for a new company. Mutates the state; returns false if he finds nothing he likes and can pay for. */
export function startVenture(state: RailGameState, b: Baron, want: Interests, news: RailNews[]): boolean {
  for (const v of venturesFor(state, b)) {
    const back = backingFor(state, b, want, Math.round(v.cost * (1 + PURSE)), state.creditCrunch > 0 ? 0 : v.cost * 0.4, v.roi);
    if (!back) continue;
    const town = townName(state, v.city);
    const usual = nameFor(v.kind, town);
    const co = baronCompany(state, b, named(state, usual) ? nameFor(v.kind, familyName(b.name)) : usual, back);
    let r = v.buys;
    const sold = r && sellerOf(r);
    if (r) {
      delete r.sale;
      delete r.tried;
      Object.assign(r, { co: co.id, owner: b.name, invested: v.cost, founded: [state.year, state.month], books: [] });
    } else {
      const id = state.nextRivalWorks ?? 1;
      state.nextRivalWorks = id + 1;
      const [lo, hi] = WORKS_SPECS[v.kind].luck ?? [1, 1];
      r = {
        id, kind: v.kind, city: v.city, name: `${town} ${worksLabel(v.kind, state.year, state.scenarioId, v.plant)}`.slice(0, 48), owner: b.name, co: co.id, size: 0, building: WORKS_SPECS[v.kind].months,
        yield: Math.round((lo + (hi - lo) * roll(state, b.id, 'luck')) * 100) / 100, invested: v.cost, founded: [state.year, state.month], earn: 0, plant: v.plant, books: [],
      };
      (state.rivalWorks ??= []).push(r);
    }
    co.treasury -= v.cost;
    sellBonds(state, co, r, back.bonds, want.borrows);
    logCompany(co, state, sold ? `${b.name} buys ${r.name} from ${sold} for ${coin(v.cost)}.` : `${b.name} founds it, with ${coin(back.capital)} of capital.`);
    news.push({
      kind: 'report', tab: 'industry',
      text: sold ? `${b.name} buys ${r.name} from ${sold} for ${coin(v.cost)}, and makes ${firmName(co)} of it.` : ended(`${b.name} founds ${firmName(co)}, with ${coin(back.capital)} of capital, and puts up ${aWorks(state, v.kind, v.plant)} at ${town}`),
    });
    ventured(state, b.id);
    return true;
  }
  return false;
}

// ---- Another man's company ----

/** Whether two barons are partners, or one is the other's heir. They do not buy each other out. */
function allied(state: RailGameState, a: Baron, other: string): boolean {
  const them = worldOf(state).scenario.barons.find((x) => x.id === other);
  return a.heir === other || them?.heir === a.id || interestsOf(a)?.partner === other || (!!them && interestsOf(them)?.partner === a.id);
}

/** What a year's earnings on a firm's block come to, against its price. */
export function blockReturn(state: RailGameState, e: FirmEntry): number {
  const { shares, total } = blockPrice(state, e);
  return (firmEarnings(e.f) * shares) / Math.max(1, e.f.shares ?? 1) / Math.max(1, total);
}

/** The companies a baron would take from the men who run them now, the best bargain first. */
export function prizesFor(state: RailGameState, b: Baron, want: Interests): FirmEntry[] {
  const reach = reachOf(state, b, want);
  return firmEntries(state).filter((e) => {
    const { f, yours } = e;
    if (yours || isLine(f) || !f.block || f.baron === b.id || f.books.length < RECORD) return false;
    // You would only vote him out again.
    if ((f.mine ?? 0) >= f.block) return false;
    if (f.baron && !f.forced && allied(state, b, f.baron)) return false;
    if (f.baron && !f.forced && f.got !== undefined && monthIndex(state.year, state.month) - f.got < KEEPS_MONTHS) return false;
    const works = rivalWorksOf(state).filter((r) => r.co === f.id);
    if (!works.some((r) => reach.has(r.city) || want.trades.includes(r.kind))) return false;
    return blockPrice(state, e).total <= purseOf(state, b.id) && blockReturn(state, e) >= TAKE_HURDLE;
  }).sort((x, y) => blockReturn(state, y) - blockReturn(state, x));
}

/** A baron buys out the men who run a company, and takes the chair. Mutates the state; returns false if there is none he wants. */
export function takeCompany(state: RailGameState, b: Baron, want: Interests, news: RailNews[]): boolean {
  const e = prizesFor(state, b, want)[0];
  if (!e) return false;
  const { f } = e;
  const { total } = blockPrice(state, e);
  const from = f.baron ? f.owner! : `the ${f.owner ?? 'owners'}`;
  payBaron(state, b.id, -total);
  if (f.baron) payBaron(state, f.baron, total);
  newOwner(state, f, b.name, b.id);
  logCompany(f as IndustryCo, state, `${b.name} buys out ${from} for ${coin(total)}, and takes the chair.`);
  news.push({ kind: 'control', tab: 'industry', text: `${b.name} buys out ${from} at ${firmName(f)} for ${coin(total)}, and takes the chair.` });
  ventured(state, b.id);
  return true;
}

// ---- Ships ----

/** The ports a new line would call at, added one at a time while each makes it pay better. */
function portsFor(state: RailGameState, world: World, want: NonNullable<Interests['line']>): { calls: string[]; net: number } {
  const { network } = world;
  const cost = vesselCost(state, want.cls);
  const fleet = [{ id: 1, cls: want.cls, name: '', built: monthIndex(state.year, state.month), cost }];
  const net = (calls: string[]) => estimateLineYear(state, network, { kind: want.kind, home: want.home, calls, rates: 'usual', pace: 'usual', pay: 'fair', care: 'ordinary', insured: true, treasury: 0, fleet }).net;
  const all = callable(state, network, want.kind, want.home);
  let calls: string[] = [];
  let best = -Infinity;
  while (calls.length < KIND_SPECS[want.kind].maxCalls) {
    let add: string | undefined;
    for (const c of all) {
      if (calls.includes(c)) continue;
      const n = net([...calls, c]);
      if (n > best) { best = n; add = c; }
    }
    if (!add) break;
    calls = [...calls, add];
  }
  return { calls, net: best };
}

/** A baron puts boats on the water from a port his road reaches. Mutates the state; returns false if he does not. */
export function startLine(state: RailGameState, b: Baron, want: Interests, news: RailNews[]): boolean {
  const { line } = want;
  const world = worldOf(state);
  if (!line || linesRunBy(state, b.id).length || otherLinesOf(state).filter((l) => l.baron).length >= MOST_LINES) return false;
  if (state.year < (line.from ?? 0) || state.creditCrunch > 0 || !vesselOpen(line.cls, state.year) || !reachOf(state, b, want).has(line.home)) return false;
  const { calls, net } = portsFor(state, world, line);
  const cost = vesselCost(state, line.cls);
  if (!calls.length || net / cost < HURDLE) return false;
  const back = backingFor(state, b, want, Math.round(cost * 1.1), cost * LINE_BOND_SHARE, net / cost);
  if (!back) return false;
  const l = newLine(state, world.network, { kind: line.kind, home: line.home, calls, capital: back.capital, ...(named(state, line.name) ? {} : { name: line.name }) });
  l.owner = b.name;
  l.baron = b.id;
  l.block = Math.min(l.shares!, Math.max(1, Math.round(l.shares! * back.stake)));
  payBaron(state, b.id, -Math.round((l.capital * l.block) / l.shares!));
  (state.otherLines ??= []).push(l);
  if (back.bonds > 0) borrowOnFleet(state, l, back.bonds, lineBondRate(state, l));
  orderFor(state, l, line.cls, world.network);
  const to = calls[0]!.startsWith('abroad:') ? townAbroad(calls[0]!) : townName(state, calls[0]!);
  news.push({ kind: 'report', tab: 'industry', text: ended(`${b.name} goes into ships. The ${l.name}, with ${coin(back.capital)} of capital, orders its first ${VESSELS[line.cls].label.toLowerCase()} for the run from ${townName(state, line.home)} to ${to}`) });
  ventured(state, b.id);
  return true;
}

const townAbroad = (id: string) => id.replace(/^abroad:/, '').split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ');

/**
 * A line that has lost its last boat, to wear or to the sea, buys another
 * where that would pay. Otherwise it is wound up, and what is left goes to its
 * shareholders. Mutates the state; returns whether the line goes on.
 */
function replaceLast(state: RailGameState, b: Baron, l: ShippingLine, news: RailNews[]): boolean {
  if (l.fleet.length) return true;
  const { network } = worldOf(state);
  const cls = interestsOf(b)?.line?.cls;
  if (cls && l.kind === VESSELS[cls].kind && vesselOpen(cls, state.year)) {
    const cost = vesselCost(state, cls);
    const { net } = estimateLineYear(state, network, { ...l, bonds: [], fleet: [{ id: 1, cls, name: '', built: monthIndex(state.year, state.month), cost }] });
    if (l.treasury >= cost && net / cost >= HURDLE) {
      orderFor(state, l, cls, network);
      return true;
    }
  }
  const left = Math.max(0, l.treasury - lineDebt(l));
  const part = (n: number | undefined) => Math.round((left * (n ?? 0)) / Math.max(1, l.shares ?? 1));
  payBaron(state, b.id, part(l.block));
  state.cash += part(l.mine);
  state.otherLines = otherLinesOf(state).filter((x) => x !== l);
  settleShort(state, firmKey('line', l.id), `the ${l.name}`, news);
  news.push({ kind: 'report', tab: 'industry', text: `${b.name}'s ${l.name} has no boat left that will run, and another would not pay. It is wound up.${l.mine ? ` ${coin(part(l.mine))} comes to you for your shares.` : ''}` });
  return false;
}

/** The boats a baron's line orders, twice a year, when the ones it has run full. Mutates the state. */
function growLine(state: RailGameState, l: ShippingLine): void {
  if (!reviewDue(l, state.year, state.month) || l.fleet.length >= MOST_BOATS) return;
  const { network } = worldOf(state);
  const order = fleetOrder(state, network, l, { skill: ORDERS_SKILL });
  if (!order) return;
  if (order.borrow > 0) borrowOnFleet(state, l, order.borrow, lineBondRate(state, l));
  orderFor(state, l, order.cls, network);
}

/** The boats Drew has had on the Hudson for thirty years when a game opens. Mutates the state. */
export function seedLines(state: RailGameState): void {
  if (!hasCompanies(state.scenarioId) || state.sandbox || state.otherLines) return;
  const world = worldOf(state);
  const b = world.scenario.barons.find((x) => x.id === 'drew');
  const want = b && interestsOf(b)?.line;
  if (!b || !want || !baronActive(state, b)) return;
  const now = monthIndex(state.year, state.month);
  const l = newLine(state, world.network, { kind: want.kind, home: want.home, calls: ['albany', 'troy'].filter((c) => world.network.cities.has(c)), capital: vesselCost(state, want.cls) * 2, name: want.name });
  delete l.log;
  l.founded = [1835, 1];
  l.fleet = [{ id: 1, cls: want.cls, name: 'St. John', built: now - 18, cost: vesselCost(state, want.cls) }];
  l.nextVessel = 2;
  l.treasury = Math.round(l.capital * 0.25);
  l.owner = b.name;
  l.baron = b.id;
  l.block = Math.round(l.shares! * 0.55);
  for (let back = 12; back >= 1; back--) {
    const at = now - back;
    const month = (at % 12) + 1;
    const p = planLine(state, world.network, l, month);
    l.books.push({
      year: Math.floor(at / 12), month, tons: Math.round(p.tons), passengers: Math.round(p.passengers), freightRevenue: Math.round(p.freightRevenue), passengerRevenue: Math.round(p.passengerRevenue), revenue: Math.round(p.revenue),
      crew: Math.round(p.crew), fuel: Math.round(p.fuel), portDues: Math.round(p.portDues), repairs: Math.round(p.repairs), insurance: Math.round(p.insurance), agents: Math.round(p.agents), interest: 0, net: Math.round(p.net), load: Math.round(p.load * 100) / 100,
    });
  }
  state.otherLines = [l];
}

// ---- What he has already ----

/** More money for a company near its creditors' patience, from a man who stands by what he owns. Mutates the state. */
function rescue(state: RailGameState, b: Baron, co: IndustryCo, news: RailNews[]): void {
  if (co.treasury >= -companyCredit(state, co) * 0.5) return;
  const earns = firmEarnings(co);
  const need = Math.round(-co.treasury + Math.max(0, -earns) / 2);
  // Good money after bad: he does it while the works could still pay, and only so often.
  const again = co.log?.some((l) => l.text.includes('puts in') && monthIndex(state.year, state.month) - monthIndex(l.year, l.month) < 24);
  if (again || need > purseOf(state, b.id) || earns < -co.capital * 0.15) return;
  const price = Math.max(RESCUE_LEAST, firmWorth(state, co) / Math.max(1, co.shares));
  const n = Math.max(1, Math.round(need / price));
  payBaron(state, b.id, -need);
  co.treasury += need;
  co.capital += need;
  co.shares += n;
  co.block = (co.block ?? 0) + n;
  logCompany(co, state, `${b.name} puts in ${coin(need)} to pay its notes, for ${n.toLocaleString('en-US')} new shares.`);
  if (co.mine) news.push({ kind: 'finance', tab: 'industry', text: `${b.name} puts ${coin(need)} into ${firmName(co)} to pay its notes, for ${n.toLocaleString('en-US')} new shares. Yours are a smaller part of it now.` });
}

/** Sell new shares of a company for its treasury, the baron who runs it taking his part where his purse runs to it. Mutates the state; returns what came in. */
function sellShares(state: RailGameState, co: IndustryCo, sum: number): number {
  const worth = co.quote ? co.quote.price : (firmWorth(state, co) / Math.max(1, co.shares)) * PRIVATE_BID;
  if (worth < RESCUE_LEAST || sum > worth * co.shares * GROWS_BY) return 0;
  const n = Math.max(1, Math.ceil(sum / worth));
  const his = Math.round((n * (co.block ?? 0)) / co.shares);
  if (co.baron && his * worth > purseOf(state, co.baron)) return 0;
  const got = Math.round(n * worth);
  if (co.baron) payBaron(state, co.baron, -Math.round(his * worth));
  co.block = (co.block ?? 0) + his;
  co.shares += n;
  co.treasury += got;
  co.capital += got;
  logCompany(co, state, `Sells ${n.toLocaleString('en-US')} new shares at ${coin(worth, 2)}, for ${coin(got)}.`);
  return got;
}

/**
 * A company that pays well grows: out of its treasury first, then on bonds as
 * deep as its owners like to go, and then on new shares. In good years they
 * all do it at once, which is how a boom ends. Mutates the state.
 */
function enlarge(state: RailGameState, co: IndustryCo, borrows: number, news: RailNews[]): void {
  if (state.creditCrunch > 0 || state.economy < SLACK || roll(state, `${co.id}`, 'enlarge') >= (state.economy > BOOM ? BOOM_ODDS : ENLARGE_ODDS)) return;
  const { network } = worldOf(state);
  const pays = (r: RivalWorks) => (12 * r.earn) / Math.max(1, r.invested);
  const r = rivalWorksOf(state).filter((x) => x.co === co.id && x.building <= 0 && !x.expanding && x.size < LARGEST && pays(x) >= ENLARGE_AT).sort((x, y) => pays(y) - pays(x))[0];
  if (!r) return;
  const w = asWorks(r);
  const cost = expandCost(state, w, network);
  if (cost === null) return;
  // The bold borrow first and keep their cash. The careful do it the other way round.
  const cash = Math.max(0, co.treasury) * SPENDS * (1 - borrows / 2);
  const lend = Math.max(0, Math.min(worksBondRoom(w), r.invested * WORKS_BOND_LIMIT * borrows - worksDebt(w)));
  const lent = Math.min(lend, Math.max(0, cost - cash) / 0.97);
  const short = cost - cash - Math.floor(lent * 0.97);
  // Nobody buys shares to pay for plant that would not pay him.
  if (short > 0 && !sellShares(state, co, short + 2_000)) return;
  if (lent >= 1000) sellBonds(state, co, r, lent, borrows);
  if (co.treasury < cost) return;
  co.treasury -= cost;
  r.invested += cost;
  r.expanding = EXPAND_MONTHS;
  // The town never had the plant they add, so from now on its freight is new and its hands are counted beyond those who lived there.
  delete r.local;
  logCompany(co, state, `Enlarges ${r.name} for ${coin(cost)}.`);
  news.push({ kind: 'report', tab: 'industry', text: `${co.baron ? co.owner : firmName(co, true)} enlarges ${r.name}, and it will be a ${SIZES[r.size + 1]!.label.toLowerCase()} works.` });
}

/** The owners of a company that pays well bond its works in a boom and take the money out as a dividend. Mutates the state. */
function bleed(state: RailGameState, co: IndustryCo, bold: number, news: RailNews[]): void {
  if (bold < BLEED_BOLD || state.creditCrunch > 0 || state.economy <= BOOM || co.books.length < RECORD || roll(state, `${co.id}`, 'bleed') >= BLEED_ODDS) return;
  const room = (r: RivalWorks) => Math.min(worksBondRoom(asWorks(r)), r.invested * WORKS_BOND_LIMIT * bold - worksDebt(asWorks(r)));
  const r = rivalWorksOf(state).filter((x) => x.co === co.id && x.building <= 0 && x.earn > 0).sort((x, y) => room(y) - room(x))[0];
  if (!r || room(r) < co.capital * BLEED_LEAST) return;
  const got = Math.floor(sellBonds(state, co, r, room(r), bold) / 1000) * 1000;
  if (got <= 0) return;
  const { mine } = payDividend(state, 'company', co, got);
  logCompany(co, state, `Pays the ${coin(got)} out as a dividend.`);
  if (co.baron || mine > 0) news.push({ kind: mine > 0 ? 'dividend' : 'report', tab: 'industry', text: `${blockMen(co, true)} ${forMen(co, 'mortgages', 'mortgage')} ${r.name} and ${forMen(co, 'pays', 'pay')} the ${coin(got)} out as a dividend.${mine > 0 ? ` ${coin(mine)} of it comes to you.` : ''}` });
}

/** A company buys a works from the men who own it, on bonds and new shares where its treasury falls short. Mutates the state. */
function absorb(state: RailGameState, co: IndustryCo, bold: number, news: RailNews[]): void {
  if (state.creditCrunch > 0 || state.economy < SLACK || co.books.length < RECORD || roll(state, `${co.id}`, 'absorb') >= (state.economy > BOOM ? ABSORB_BOOM : ABSORB_ODDS)) return;
  const own = rivalWorksOf(state).filter((r) => r.co === co.id);
  if (own.length >= MOST_WORKS) return;
  const kinds = new Set(own.map((r) => r.kind));
  const [r] = rivalWorksOf(state)
    .filter((x) => x.co === undefined && !x.local && x.building <= 0 && kinds.has(x.kind) && (12 * x.earn) / Math.max(1, buyOutPrice(x)) >= ABSORB_AT)
    .sort((x, y) => y.earn / buyOutPrice(y) - x.earn / buyOutPrice(x));
  if (!r) return;
  const cost = buyOutPrice(r);
  const cash = Math.max(0, co.treasury) * SPENDS * (1 - bold / 2);
  const lend = cost * PLANT_MORTGAGE * bold;
  const short = cost - cash - Math.floor(lend * 0.97);
  if (short > 0 && !sellShares(state, co, short + 2_000)) return;
  const from = sellerOf(r);
  delete r.sale;
  delete r.tried;
  Object.assign(r, { co: co.id, owner: co.owner ?? r.owner, invested: cost, founded: [state.year, state.month], books: [] });
  co.treasury -= cost;
  if (lend >= 1000) sellBonds(state, co, r, lend, bold);
  logCompany(co, state, `Buys ${r.name} from ${from} for ${coin(cost)}.`);
  news.push({ kind: 'report', tab: 'industry', text: `${firmName(co, true)} buys ${r.name} from ${from} for ${coin(cost)}.` });
}

/** Kinds of works that go well in one company: the same kind, or links of one chain. */
const CHAINS: WorksKind[][] = [['colliery', 'mine', 'furnace', 'rollingmill'], ['farm', 'stockfarm', 'ranch', 'packing', 'flourmill', 'distillery'], ['oilwells', 'refinery'], ['sawmill', 'quarry']];
const fitTogether = (a: WorksKind[], b: WorksKind[]): boolean => a.some((k) => b.includes(k) || CHAINS.some((c) => c.includes(k) && b.some((x) => c.includes(x))));
/** Monthly odds a man who runs two companies that fit together joins them. */
const MERGE_ODDS = 0.03;

/**
 * A man who runs two companies that fit together joins the smaller into the
 * larger, as you may join yours: one board, one set of heads, and the holders
 * of the smaller paid in new shares for what theirs were worth. He stops at as
 * many works as one president can see to. Mutates the state.
 */
function joinOwn(state: RailGameState, b: Baron, mine: IndustryCo[], news: RailNews[]): boolean {
  if (mine.length < 2 || state.creditCrunch > 0 || roll(state, b.id, 'join') >= MERGE_ODDS) return false;
  const works = (co: IndustryCo) => rivalWorksOf(state).filter((r) => r.co === co.id);
  const kinds = (co: IndustryCo) => works(co).map((r) => r.kind);
  const pairs = mine.flatMap((x) => mine.filter((y) => y !== x && firmWorth(state, y) >= firmWorth(state, x)).map((y): [IndustryCo, IndustryCo] => [x, y]))
    .filter(([x, y]) => x.books.length >= RECORD && y.books.length >= RECORD && works(x).length + works(y).length <= MOST_WORKS && fitTogether(kinds(x), kinds(y)));
  const pair = pairs[0];
  if (!pair) return false;
  const [from, to] = pair;
  const issue = joinIssue(state, from, to);
  if (issue === null) return false;
  const had = from.mine ?? 0;
  const yours = Math.round(issue * (had / Math.max(1, from.shares)));
  joinFirms(state, from, to, issue, (to.block ?? 0) + Math.round(((from.block ?? 0) / Math.max(1, from.shares)) * issue));
  logCompany(to, state, `${from.name} joins it, for ${issue.toLocaleString('en-US')} new shares.`);
  news.push({ kind: had ? 'personal' : 'report', tab: 'industry', text: `${b.name} joins ${firmName(from)} into ${firmName(to)}.${had ? ` Your ${had.toLocaleString('en-US')} shares become ${yours.toLocaleString('en-US')} of ${firmName(to)}.` : ''}` });
  return true;
}

/** While the price is good he lets the public have some of his shares, until he holds what he means to keep. Mutates the state. */
function sellDown(state: RailGameState, b: Baron, want: Interests, f: Firm): void {
  const shares = f.shares ?? 0;
  const block = f.block ?? 0;
  const keep = Math.ceil(shares * Math.max(want.keeps, f.quote ? 0 : LEAST_STAKE));
  if (block <= keep || f.books.length < RECORD || state.creditCrunch > 0 || (f.mine ?? 0) >= keep) return;
  const n = Math.min(block - keep, Math.max(1, Math.round(shares * SELL_PACE)));
  if (f.quote) {
    if (f.quote.price < f.quote.fair * SELL_AT) return;
    payBaron(state, b.id, Math.round(sellProceeds(stockOf(f), n)));
    printFirm(f, n, 'sell', true);
  } else {
    const worth = firmWorth(state, f);
    if (worth <= 0 || firmEarnings(f) <= 0) return;
    payBaron(state, b.id, Math.round((worth / shares) * PRIVATE_BID * n));
  }
  f.block = block - n;
}

/** Trustees who have waited long enough let the capitalists of the nearest city have a man's shares. Mutates the state. */
function windUp(state: RailGameState): void {
  const now = monthIndex(state.year, state.month);
  for (const f of shareFirms(state)) if (f.forced !== undefined && now >= f.forced) newOwner(state, f, syndicate(state, f));
}

/** The barons' month outside the railroads. Mutates the state. */
export function baronIndustryMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasCompanies(state.scenarioId)) return;
  windUp(state);
  for (const co of otherCosOf(state)) if (!co.baron) {
    const bold = boldness(state, co);
    enlarge(state, co, bold, news);
    absorb(state, co, bold, news);
    bleed(state, co, bold, news);
  }
  const men = worldOf(state).scenario.barons.filter((b) => baronActive(state, b));
  // A different man goes first each month, so nobody always has the pick of the works.
  const first = men.length ? monthIndex(state.year, state.month) % men.length : 0;
  for (const b of [...men.slice(first), ...men.slice(0, first)]) {
    const want = interestsOf(b);
    // One who came into a company with his roads or his inheritance still looks after it.
    const mine = companiesRunBy(state, b.id);
    for (const co of mine) {
      const bold = boldness(state, co, b);
      co.payout = want?.milks || co.treasury > co.capital * plenty(bold) ? 'all' : 'half';
      if (want?.stands) rescue(state, b, co, news);
      enlarge(state, co, bold, news);
      bleed(state, co, bold, news);
      if (want) sellDown(state, b, want, co);
    }
    joinOwn(state, b, companiesRunBy(state, b.id), news);
    for (const l of linesRunBy(state, b.id)) {
      if (!replaceLast(state, b, l, news)) continue;
      if (want) sellDown(state, b, want, l);
      growLine(state, l);
    }
    if (!want || roll(state, b.id, 'look') >= LOOK_ODDS * (state.economy < 0.92 ? 0.5 : 1)) continue;
    if (mayGrab(state, b) && rested(state, b.id, TAKE_REST) && roll(state, b.id, 'take') < TAKE_ODDS && takeCompany(state, b, want, news)) continue;
    if (!rested(state, b.id, FOUND_REST)) continue;
    if (want.line && startLine(state, b, want, news)) continue;
    if (mine.length < want.most) startVenture(state, b, want, news);
  }
}
