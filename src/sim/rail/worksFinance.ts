import { corpBondDiscount, staffed } from './corpOfficers';
import { COAL_YEAR, costBreakdown } from './costs';
import { inNation, nationOf } from './era';
import { disaffection, MAX_DISAFFECTION, SELF_DEALING_LOYALTY, SELF_DEALING_LOYALTY_A_POINT, SELF_DEALING_NOTORIETY, SELF_DEALING_NOTORIETY_A_POINT } from './directorLoans';
import {
  capacityOf, CONTRACT_GOODS_OF, contractMarket, SURPLUS_RESALE, earningsBeforeInterest, liveContracts, monthIndex, planContext, roadLink, worksDebt, worksLabel, worksOf,
  type ContractGood, type Works, type WorksKind,
} from './industry';
import { coin } from './money';
import { canManage, worldOf, type RailGameState, type RailNews } from './railGame';
import { companyOf, fundsFor, spendFor } from './worksCompany';

// The money side of a works run like a railroad: mortgage bonds on its plant,
// and contracts to supply the railroads with what they burn and wear out.
//
// A works sells bonds through a banking house as a road does. The house looks
// at what it earns against the coupons it already pays; a works with no record
// yet can mortgage its plant for part of what it cost, at a stiffer rate. What
// the bonds bring comes to you, or to its company's treasury where it has one; the coupons come out of the works each month
// before you see a cent, and the principal falls due at the end of the term.
//
// A colliery can sell a railroad coal for its engines, a rolling mill its
// rails, a sawmill its ties and a quarry its ballast. The contract fixes the
// tons a year and the price for a term of years, so whoever guessed the market
// wrong pays for it. A road you do not run takes no more than the going price.
// A road you do run takes whatever you ask; asking much over the market is
// self-dealing, and its shareholders and the papers notice.

/** The terms a works' bonds may run, in years. */
export const WORKS_BOND_YEARS = [5, 10, 20] as const;
/** The most bonds a works may have out, against what it cost. */
export const WORKS_BOND_LIMIT = 0.6;
/** What a works with no record may mortgage its plant for, against what it cost, and the rate. */
export const PLANT_MORTGAGE = 0.4;
export const PLANT_MORTGAGE_RATE = 0.09;
/** What the house keeps for selling the bonds. */
export const WORKS_BOND_COMMISSION = 0.025;
/** What it costs to call bonds in before they fall due, on their face. */
export const CALL_PREMIUM = 0.02;
/** Months of books a house wants to see before it lends on earnings. */
const RECORD_MONTHS = 6;

export interface WorksBondOffer {
  rate: number;
  /** What comes to you after the house's commission. */
  proceeds: number;
  security: 'earnings' | 'plant';
}

const money = (n: number) => `${coin(Math.abs(n))}`;
const perTon = (n: number) => `${coin(n, 2)}`;
const cents = (n: number) => Math.round(n * 100) / 100;
const pct = (x: number) => `${(Math.round(x * 10000) / 100).toString()}%`;

/** The most more a works may borrow on bonds. */
export function worksBondRoom(w: Works): number {
  return Math.max(0, Math.floor((w.invested * WORKS_BOND_LIMIT - worksDebt(w)) / 1000) * 1000);
}

/** What a house would offer for a works' bonds, or why it will not take them. Your name counts against you, and other men's works go without it. */
export function worksBondOffer(state: RailGameState, w: Works, amount: number, notoriety = state.notoriety): WorksBondOffer | string {
  if (state.finished) return 'The game is over.';
  if (!(amount >= 1000)) return `Name a sum of at least ${money(1000)}.`;
  if (amount > worksBondRoom(w) + 0.5) return worksBondRoom(w) > 0 ? `The houses will take no more than ${money(worksBondRoom(w))} more on a works that cost ${money(w.invested)}.` : 'The works is mortgaged as deep as any house will go.';
  const premium = (notoriety / 100) * 0.03 + inNation(state.scenarioId, 0, -0.015, -0.0125, 0.02) + (state.economy < 0.95 ? 0.01 : 0) - corpBondDiscount(staffed(state, w));
  const tighten = state.creditCrunch > 0 ? 1.5 : 1;
  const existing = (w.bonds ?? []).reduce((s, b) => s + b.amount * b.rate, 0);
  const earnings = earningsBeforeInterest(w);
  if (w.building <= 0 && w.books.length >= RECORD_MONTHS && earnings > 0) {
    for (const [rate, cover] of [[0.06, 2.5], [0.07, 1.8], [0.08, 1.3]] as const) {
      const r = Math.round((rate + premium) * 10000) / 10000;
      if (earnings / (existing + amount * r) >= cover * tighten) return { rate: r, proceeds: Math.round(amount * (1 - WORKS_BOND_COMMISSION)), security: 'earnings' };
    }
  }
  if (state.creditCrunch > 0) return 'Since the panic no house will take industrial bonds that the earnings do not cover twice over.';
  if (worksDebt(w) + amount <= w.invested * PLANT_MORTGAGE) {
    const r = Math.round((PLANT_MORTGAGE_RATE + premium) * 10000) / 10000;
    return { rate: r, proceeds: Math.round(amount * (1 - WORKS_BOND_COMMISSION)), security: 'plant' };
  }
  return w.books.length < RECORD_MONTHS
    ? `With no record of earnings yet, the houses lend only on the plant, up to ${money(Math.max(0, w.invested * PLANT_MORTGAGE - worksDebt(w)))} more.`
    : 'The works does not earn enough to cover the coupons, so no house will take more.';
}

/** Sell bonds on a works. Mutates the state; returns false if no house will take them. */
export function issueWorksBonds(state: RailGameState, id: number, amount: number, years: number, news: RailNews[]): boolean {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w || !(WORKS_BOND_YEARS as readonly number[]).includes(years)) return false;
  const offer = worksBondOffer(state, w, amount);
  if (typeof offer === 'string') return false;
  const bondId = (state.nextWorks ?? 1);
  state.nextWorks = bondId + 1;
  (w.bonds ??= []).push({ id: bondId, amount, rate: offer.rate, due: monthIndex(state.year, state.month) + years * 12, issued: [state.year, state.month] });
  spendFor(state, w, -offer.proceeds);
  news.push({ kind: 'finance', tab: 'industry', text: `${w.name} sells ${money(amount)} of ${offer.security === 'plant' ? 'first-mortgage bonds on its plant' : 'bonds'} at ${pct(offer.rate)}, due in ${years} years. ${money(offer.proceeds)} ${companyOf(state, w) ? 'goes to its treasury' : 'comes to you'} after the house's commission.` });
  return true;
}

export function retireProblem(state: RailGameState, id: number, bond: number): string | null {
  const w = worksOf(state).find((x) => x.id === id);
  const b = w?.bonds?.find((x) => x.id === bond);
  if (!w || !b) return 'No such bonds.';
  const cost = Math.round(b.amount * (1 + CALL_PREMIUM));
  if (cost > fundsFor(state, w)) return `Calling them in takes ${money(cost)}, with the premium${companyOf(state, w) ? ', and the treasury has not so much' : ''}.`;
  return null;
}

/** Call in a works' bonds before they fall due, at a small premium. */
export function retireWorksBonds(state: RailGameState, id: number, bond: number): boolean {
  if (retireProblem(state, id, bond)) return false;
  const w = worksOf(state).find((x) => x.id === id)!;
  const b = w.bonds!.find((x) => x.id === bond)!;
  spendFor(state, w, Math.round(b.amount * (1 + CALL_PREMIUM)));
  w.bonds = w.bonds!.filter((x) => x.id !== bond);
  return true;
}

// ---- Supply contracts with the railroads ----

/** What each kind of works can sell a railroad, and what the road's books call it. */
export const CONTRACT_GOODS: Partial<Record<WorksKind, { good: ContractGood; label: string }>> = {
  colliery: { good: CONTRACT_GOODS_OF.colliery!, label: 'coal for the engines' },
  rollingmill: { good: CONTRACT_GOODS_OF.rollingmill!, label: 'rails' },
  sawmill: { good: CONTRACT_GOODS_OF.sawmill!, label: 'ties and bridge timber' },
  quarry: { good: CONTRACT_GOODS_OF.quarry!, label: 'ballast and bridge stone' },
};

/** What a works can sell a road in this game and year, or null. */
export function contractGood(state: Pick<RailGameState, 'year' | 'scenarioId'>, kind: WorksKind): { good: ContractGood; label: string } | null {
  const g = CONTRACT_GOODS[kind];
  if (!g) return null;
  // American roads burned wood until the war; a colliery has nothing to sell them for the engines before that.
  if (g.good === 'fuel' && nationOf(state.scenarioId) === 'us' && state.year < COAL_YEAR) return null;
  if (g.good === 'ties' && nationOf(state.scenarioId) !== 'us') return { good: g.good, label: 'sleepers and bridge timber' };
  return g;
}

/** The terms in years a contract may run. */
export const CONTRACT_YEARS = [1, 2, 3, 5, 10] as const;
/** The fewest tons a year worth writing a contract for. */
export const CONTRACT_MIN_TONS = 100;
/** The prices you may ask, against the going price: no lower than this, no higher than that. */
export const CONTRACT_FLOOR = 0.5;
export const CONTRACT_TOP = 2;
/** Over this against the going price, a contract with a road you run is self-dealing. */
export const FAIR_CONTRACT = 1.1;

/** Tons a year of a good a road uses, by its last year of books, at the works' price for it. */
export function roadNeeds(state: RailGameState, railroad: string, kind: WorksKind): number {
  return roadUse(state, railroad, kind, 12) * 12;
}

/** Tons a month of a good a road used over its last months of books, at the works' price for it. */
export function roadUse(state: RailGameState, railroad: string, kind: WorksKind, months: number): number {
  const g = contractGood(state, kind);
  const c = state.companies[railroad];
  if (!g || !c || !c.results.length) return 0;
  const b = costBreakdown(state, railroad, months);
  const line = b.departments.flatMap((d) => d.lines).find((l) => l.id === g.good);
  if (!line || line.amount <= 0) return 0;
  const monthly = line.amount / Math.max(1, b.months);
  const price = contractMarket(planContext(state, worldOf(state)), kind);
  return price > 0 ? monthly / price : 0;
}

/** Tons a year already under contract to a road for this good, from all your works. */
export function contractedTo(state: RailGameState, railroad: string, good: ContractGood): number {
  const now = monthIndex(state.year, state.month);
  return worksOf(state).flatMap((w) => liveContracts(w, now)).filter((c) => c.railroad === railroad && c.good === good).reduce((s, c) => s + c.tons, 0);
}

/** Tons a year a works can still promise, at full work on its present hands and plant. */
export function worksSpare(state: RailGameState, w: Works): number {
  return Math.max(0, fullOutput(w) - promised(state, w));
}

/** Tons a year a works makes at full work on its present hands and plant. */
function fullOutput(w: Works): number {
  return capacityOf({ ...w, building: 0, strike: 0, output: w.output === 'shut' || w.output === 'half' ? 'full' : w.output }) * 12;
}

/** Tons a year a works has promised the roads. */
function promised(state: Pick<RailGameState, 'year' | 'month'>, w: Works): number {
  return liveContracts(w, monthIndex(state.year, state.month)).reduce((s, c) => s + c.tons, 0);
}

export interface ContractTermsInput {
  railroad: string;
  /** Tons a year. */
  tons: number;
  /** Dollars a ton. */
  price: number;
  years: number;
}

export interface ContractQuote {
  good: ContractGood;
  label: string;
  tons: number;
  /** Dollars a ton asked, and the going price. */
  price: number;
  market: number;
  /** Tons a year the road uses that are not under contract yet. */
  need: number;
  /** Tons a year the road would take beyond what it uses, and what it loses on them a year. */
  surplus: number;
  surplusLoss: number;
  /** Tons a year the works could not make on its present levers, after what it has promised already. */
  shortfall: number;
  /** Whether you run the road. */
  yours: boolean;
  /** Self-dealing: notoriety and the shareholders' loyalty it would cost. */
  notoriety: number;
  loyalty: number;
}

/** The highest price, against the going price, a road you do not run will sign at. */
export function contractCeiling(state: RailGameState, w: Works, railroad: string, years: number): number {
  const onLine = roadLink(worldOf(state).network, w.city, railroad)?.to === w.city;
  return 1 + (onLine ? 0.05 : 0) - (years >= 10 ? 0.05 : 0);
}

/** What a works may offer a road: the going price, what the road still needs, what the works can spare and all it makes a year at full work. */
export function contractRoom(state: RailGameState, w: Works, railroad: string): { market: number; need: number; spare: number; output: number } | null {
  const g = contractGood(state, w.kind);
  if (!g) return null;
  const need = Math.max(0, roadNeeds(state, railroad, w.kind) - contractedTo(state, railroad, g.good));
  return { market: contractMarket(planContext(state, worldOf(state)), w.kind, w), need, spare: worksSpare(state, w), output: fullOutput(w) };
}

/** The price a ton the Contracts form offers first: the going price, in whole cents, which every road will sign at. */
export const offerPrice = (market: number): number => cents(market);

/** What a contract on these terms would be, or why it cannot be signed. */
export function contractQuote(state: RailGameState, id: number, t: ContractTermsInput): ContractQuote | string {
  if (state.finished) return 'The game is over.';
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return 'No such works.';
  const g = contractGood(state, w.kind);
  if (!g) return `A ${worksLabel(w.kind, state.year, state.scenarioId, w.plant).toLowerCase()} makes nothing the railroads buy by contract${CONTRACT_GOODS[w.kind]?.good === 'fuel' ? ' yet, as the engines here still burn wood' : ''}.`;
  if (w.building > 0) return 'It is not open yet.';
  if (!(CONTRACT_YEARS as readonly number[]).includes(t.years)) return 'Choose the term.';
  if (!Number.isFinite(t.tons) || !Number.isFinite(t.price) || t.price <= 0) return 'Name the tons and the price.';
  const tons = Math.round(t.tons);
  if (tons < CONTRACT_MIN_TONS) return `No road writes a contract for less than ${CONTRACT_MIN_TONS} tons a year.`;
  const c = state.companies[t.railroad];
  const world = worldOf(state);
  const rr = world.network.railroads.get(t.railroad);
  if (!c || !rr) return 'No such railroad.';
  if (!c.results.length) return `The ${rr.short} runs no trains yet.`;
  if (c.receivership > 0) return `The ${rr.short} is in a receiver's hands, and he signs no contracts.`;
  if (!roadLink(world.network, w.city, t.railroad)) return `No railroad connects ${w.name} with the ${rr.short}.`;
  if ((w.contracts ?? []).some((k) => k.railroad === t.railroad && k.until > monthIndex(state.year, state.month))) return `${w.name} already has a contract with the ${rr.short}.`;
  const room = contractRoom(state, w, t.railroad)!;
  const { market } = room;
  const price = Math.round(t.price * 100) / 100;
  const ratio = market > 0 ? price / market : Infinity;
  // Prices are named in whole cents, so each limit is the going price times its share, to the nearest cent:
  // the going price itself, rounded, is always within a 100% limit.
  const over = (share: number) => price > cents(market * share) + 1e-9;
  if (price < cents(market * CONTRACT_FLOOR) - 1e-9) return `Under ${money(market * CONTRACT_FLOOR)} a ton, half the going price, the works would be giving it away.`;
  if (over(CONTRACT_TOP)) return `No board would put its name to ${perTon(price)} a ton, against a going price of ${perTon(market)}.`;
  // Any works will promise only what it could make at full work; the purchasing agent checks.
  const spare = Math.floor(room.spare);
  if (tons > spare) return spare < CONTRACT_MIN_TONS ? `${w.name} has no tons to spare, as its output is promised already. Enlarge it first.` : `${w.name} can make at most ${spare.toLocaleString('en-US')} more tons a year at full work.`;
  const yours = canManage(state, t.railroad);
  const need = Math.floor(room.need);
  if (!yours) {
    if (need < CONTRACT_MIN_TONS) return `The ${rr.short} already has all the ${g.label} it needs under contract.`;
    if (tons > need) return `The ${rr.short}'s purchasing agent will take no more than ${need.toLocaleString('en-US')} tons a year, all it uses that is not under contract already.`;
    const ceiling = contractCeiling(state, w, t.railroad, t.years);
    if (over(ceiling)) return `The ${rr.short}'s purchasing agent will pay no more than ${perTon(market * ceiling)} a ton, ${Math.round(ceiling * 100)}% of the going price${t.years >= 10 ? ', for so long a term' : ''}.`;
  }
  const surplus = Math.max(0, tons - need);
  // What it makes on its present levers, which may be less than at full work.
  const onHand = Math.max(0, (w.output === 'shut' ? 0 : capacityOf({ ...w, strike: 0 })) * 12 - promised(state, w));
  const points = yours && over(FAIR_CONTRACT) ? ((ratio - FAIR_CONTRACT) * 100) / 5 : 0;
  return {
    good: g.good, label: g.label, tons, price, market, need, surplus,
    surplusLoss: surplus * (price - market * SURPLUS_RESALE),
    shortfall: Math.max(0, tons - onHand),
    yours,
    notoriety: points > 0 ? Math.round(SELF_DEALING_NOTORIETY + SELF_DEALING_NOTORIETY_A_POINT * points) : 0,
    loyalty: points > 0 ? SELF_DEALING_LOYALTY + SELF_DEALING_LOYALTY_A_POINT * points : 0,
  };
}

/** Sign a supply contract. Mutates the state; returns false if it cannot be signed. */
export function signContract(state: RailGameState, id: number, t: ContractTermsInput, news: RailNews[]): boolean {
  const q = contractQuote(state, id, t);
  if (typeof q === 'string') return false;
  const w = worksOf(state).find((x) => x.id === id)!;
  const short = worldOf(state).network.railroads.get(t.railroad)?.short ?? t.railroad;
  const cid = (state.nextWorks ?? 1);
  state.nextWorks = cid + 1;
  (w.contracts ??= []).push({ id: cid, railroad: t.railroad, good: q.good, tons: q.tons, price: q.price, until: monthIndex(state.year, state.month) + t.years * 12, signed: [state.year, state.month] });
  news.push({ kind: 'personal', tab: 'industry', railroad: t.railroad, text: `${w.name} contracts to supply the ${short} with ${q.tons.toLocaleString('en-US')} tons of ${q.label} a year for ${t.years} year${t.years === 1 ? '' : 's'}, at ${coin(q.price, 2)} a ton.` });
  if (q.notoriety > 0) {
    const c = state.companies[t.railroad]!;
    state.notoriety = Math.min(100, state.notoriety + q.notoriety);
    c.disaffection = Math.min(MAX_DISAFFECTION, disaffection(c) + q.loyalty);
    news.push({ pop: 'exposed', kind: 'scandal', railroad: t.railroad, text: `The Herald asks why the ${short} buys its ${q.label} from its own president's works at ${Math.round((q.price / q.market) * 100)}% of the going price. The shareholders will remember it at the next meeting.` });
  }
  return true;
}

/** An amendment's terms against the contract it replaces: the quote on the new terms, and the damages owed the road for tons it gives up. */
export interface AmendQuote extends ContractQuote {
  /** Damages to the road for tons cut from the old terms: a quarter of what they would still have paid. */
  damages: number;
}

/** What amending a live contract to these terms would be, or why it cannot be done. The old terms are set aside while the new ones are priced. */
export function amendQuote(state: RailGameState, id: number, contract: number, t: Omit<ContractTermsInput, 'railroad'>): AmendQuote | string {
  const w = worksOf(state).find((x) => x.id === id);
  const old = w?.contracts?.find((x) => x.id === contract);
  if (!w || !old || old.until <= monthIndex(state.year, state.month)) return 'No such contract.';
  const view: RailGameState = { ...state, industries: worksOf(state).map((x) => (x === w ? { ...w, contracts: w.contracts!.filter((k) => k !== old) } : x)) };
  const q = contractQuote(view, id, { ...t, railroad: old.railroad });
  if (typeof q === 'string') return q;
  if (q.tons === old.tons && Math.abs(q.price - old.price) < 0.005 && monthIndex(state.year, state.month) + t.years * 12 <= old.until) return 'These are the terms it has already.';
  const left = Math.max(0, old.until - monthIndex(state.year, state.month));
  const cut = Math.max(0, old.tons - q.tons);
  const damages = q.yours ? 0 : Math.round(((cut * left) / 12) * old.price * 0.25);
  // Raising your own road's price is self-dealing; keeping a price it already pays is not news again.
  const raised = q.price > old.price + 0.005;
  return { ...q, notoriety: raised ? q.notoriety : 0, loyalty: raised ? q.loyalty : 0, damages };
}

/** Amend a live contract: new tons, price and a fresh term from this month. Mutates the state; returns false if it cannot be done. */
export function amendContract(state: RailGameState, id: number, contract: number, t: Omit<ContractTermsInput, 'railroad'>, news: RailNews[]): boolean {
  const q = amendQuote(state, id, contract, t);
  const w = worksOf(state).find((x) => x.id === id)!;
  if (typeof q === 'string' || q.damages > fundsFor(state, w)) return false;
  const c = w.contracts!.find((x) => x.id === contract)!;
  const short = worldOf(state).network.railroads.get(c.railroad)?.short ?? c.railroad;
  if (q.damages > 0) {
    spendFor(state, w, q.damages);
    const road = state.companies[c.railroad];
    if (road) road.treasury += q.damages;
  }
  Object.assign(c, { tons: q.tons, price: q.price, until: monthIndex(state.year, state.month) + t.years * 12, signed: [state.year, state.month] as [number, number] });
  news.push({ kind: 'personal', tab: 'industry', railroad: c.railroad, text: `${w.name} amends its contract with the ${short} for ${q.tons.toLocaleString('en-US')} tons of ${q.label} a year for ${t.years} year${t.years === 1 ? '' : 's'}, at ${coin(q.price, 2)} a ton${q.damages > 0 ? `, paying ${money(q.damages)} for the tons given up` : ''}.` });
  if (q.notoriety > 0) {
    const road = state.companies[c.railroad]!;
    state.notoriety = Math.min(100, state.notoriety + q.notoriety);
    road.disaffection = Math.min(MAX_DISAFFECTION, disaffection(road) + q.loyalty);
    news.push({ pop: 'exposed', kind: 'scandal', railroad: c.railroad, text: `The Herald asks why the ${short} now pays its own president's works ${Math.round((q.price / q.market) * 100)}% of the going price for its ${q.label}. The shareholders will remember it at the next meeting.` });
  }
  return true;
}

/** What breaking a contract costs: a quarter of the money still to be paid under it, to the road. */
export function breakCost(state: RailGameState, id: number, contract: number): number | null {
  const w = worksOf(state).find((x) => x.id === id);
  const c = w?.contracts?.find((x) => x.id === contract);
  if (!c) return null;
  const left = Math.max(0, c.until - monthIndex(state.year, state.month));
  return Math.round(((c.tons * left) / 12) * c.price * 0.25);
}

/** Break a supply contract, paying the road its damages. */
export function breakContract(state: RailGameState, id: number, contract: number, news: RailNews[]): boolean {
  const cost = breakCost(state, id, contract);
  const w = worksOf(state).find((x) => x.id === id)!;
  if (cost === null || cost > fundsFor(state, w)) return false;
  const c = w.contracts!.find((x) => x.id === contract)!;
  spendFor(state, w, cost);
  const road = state.companies[c.railroad];
  if (road) road.treasury += cost;
  w.contracts = w.contracts!.filter((x) => x.id !== contract);
  const short = worldOf(state).network.railroads.get(c.railroad)?.short ?? c.railroad;
  news.push({ kind: 'personal', tab: 'industry', railroad: c.railroad, text: `${w.name} breaks its contract with the ${short} and pays ${money(cost)} in damages.` });
  return true;
}

/** Whether the works cannot make what it has promised the roads this month, on its present levers. */
export function contractsAtRisk(state: RailGameState, w: Works): boolean {
  const now = monthIndex(state.year, state.month);
  const promised = liveContracts(w, now).reduce((s, c) => s + c.tons / 12, 0);
  return promised > 0 && (w.output === 'shut' || capacityOf(w) < promised - 0.5);
}
