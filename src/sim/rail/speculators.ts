import { JAPANESE_FIRST, JAPANESE_FLOATS, JAPANESE_LAST } from './japaneseWords';
import { closeSpecBond, specBondDoing, specBondValue, type SpecBond } from './bondMarket';
import { fileClaim } from './claims';
import { inNation, nationOf, isJapan, isWorldMap, worldExchange, worldPaper } from './era';
import { officerName } from './officerNames';
import { defaulted, exchangeOf, instrumentsOf, listed } from './exchange';
import { coin } from './money';
import { figureOf, inventedBio, NEW_YORK, talkLine, TEMPER_LIST, TEMPERS, type Temper, type TemperSpec } from './plungerCharacter';
import { closelyHeld, fairPrice, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { heldOf, setPrice, targetOf, type SchemeMarket } from './schemes';
import { roll } from './street';
import { onMapCities } from './edgeTowns';

// The plungers. Men who live on the Exchange and want nothing from a railroad
// but its price: they never buy enough of one to sit on its board. Some trade
// square: the value man buys what is cheap, the trend man runs with the market
// and makes every swing bigger, the bear sells short what has run too far, and
// the floor trader takes an eighth here and an eighth there. Others are in it
// for the swindle: pools, bear raids, painted tape, corners, and companies that
// own nothing but a printing press. They come in with the booms and are carried
// out in the panics, and the papers are full of them either way.

export type SpecStyle = 'value' | 'trend' | 'bear' | 'floor' | 'pool' | 'raider' | 'painter' | 'cornerer' | 'promoter';

export interface StyleSpec {
  label: string;
  honest: boolean;
  blurb: string;
}

export const STYLES: Record<SpecStyle, StyleSpec> = {
  value: { label: 'Value buyer', honest: true, blurb: 'Buys what sells below its worth and waits.' },
  trend: { label: 'Trend follower', honest: true, blurb: 'Buys what is rising and sells what is falling, and makes every swing a little bigger.' },
  bear: { label: 'Bear', honest: true, blurb: 'Sells short what has run too far. Caught in a rising market, he must buy at any price.' },
  floor: { label: 'Floor trader', honest: true, blurb: 'In and out by the hour for an eighth, and never long of anything overnight.' },
  pool: { label: 'Pool operator', honest: false, blurb: 'Gets up pools to run a stock up and sell it to the public, and may ask you in.' },
  raider: { label: 'Bear raider', honest: false, blurb: 'Sells a stock short and hires men to hammer it and spread stories.' },
  painter: { label: 'Tape painter', honest: false, blurb: 'Trades with himself so a stock looks busy, then sells to whoever believes the tape.' },
  cornerer: { label: 'Cornerer', honest: false, blurb: 'Buys up the floating supply and makes the shorts pay his price. Sell enough into him and the corner breaks.' },
  promoter: { label: 'Promoter', honest: false, blurb: 'Floats companies that own nothing but a prospectus. The shares rise until they do not.' },
};

/** What a scammer passes for until he is found out. */
export const COVER_LABEL = 'A plunger';

export interface SpecPosition {
  market: SchemeMarket;
  asset: string;
  /** Shares or lots: more than nothing long, less than nothing short. */
  qty: number;
  /** The average price he dealt at. */
  cost: number;
}

export type SpecOpKind = 'pool' | 'raid' | 'wash' | 'corner';

export interface SpecOp {
  kind: SpecOpKind;
  market: SchemeMarket;
  asset: string;
  left: number;
  push: number;
  started: number;
  /** A pool that has asked you in. */
  invite?: boolean;
  /** What you put into his pool. */
  yourStake?: number;
  /** A corner: what you held, less what you were short, when it began. */
  snap?: number;
}

export interface Speculator {
  id: number;
  name: string;
  style: SpecStyle;
  cash: number;
  /** What he came to the Street with. */
  start: number;
  positions: SpecPosition[];
  op?: SpecOp;
  /** Months before he starts another operation. */
  rest?: number;
  /** Found out: the papers have his name and his game. */
  exposed?: boolean;
  /** A man of the period: a short account of him. */
  note?: string;
  /** When history says he fails. */
  fails?: [number, number];
  /** What he is dealing in railroad bonds (bondMarket.ts). */
  bond?: SpecBond;
  /** How he plays his game (plungerCharacter.ts). */
  temper?: Temper;
  /** Where an invented man comes from, and what he is like. */
  bio?: string;
  /** Which of the strangers' photographs is his: the UI keeps two men from wearing one face. */
  face?: number;
  /** You have cost him money, and a vengeful man goes after what you hold. */
  grudge?: boolean;
  /** He has used his one escape from a squeeze. */
  dodged?: boolean;
}

/** A company floated on nothing. */
export interface BogusCompany {
  id: number;
  spec: number;
  promoter: string;
  name: string;
  price: number;
  /** What a share was offered at. */
  offered: number;
  /** Months before it is found out. */
  left: number;
  /** Shares you hold. */
  held: number;
  /** What you paid for them. */
  cost: number;
}

/** The most plungers on the Street at once, in a boom. */
export const MAX_SPECULATORS = 7;
/** The most of a railroad's shares one will hold: never enough to run it. */
export const RAIL_CAP = 0.1;
/** How far against him a bear's short may run before he must buy in. */
export const BEAR_PAIN = 0.3;
/** Below this share of what he came with, a plunger fails. */
export const FAIL_AT = 0.2;
/** The least you may put into a pool or a flotation. */
export const MIN_JOIN = 5_000;

const money = (x: number) => `${coin(Math.abs(x))}`;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

const FIRST_US = ['Silas', 'Ezra', 'Hiram', 'Josiah', 'Elisha', 'Gideon', 'Obadiah', 'Lucius', 'Cyrus', 'Thaddeus', 'Amos', 'Asa', 'Jared', 'Zenas', 'Horace', 'Erastus', 'Ichabod', 'Orrin'];
const LAST_US = ['Pettibone', 'Kittredge', 'Bolt', 'Cutter', 'Treadwell', 'Sharpe', 'Penrose', 'Fairweather', 'Whitlock', 'Crane', 'Brigham', 'Pike', 'Hollister', 'Van Brunt', 'Stebbins', 'Coddington', 'Marvin', 'Ludlow'];
const FIRST_UK = ['Mr. Bartholomew', 'Captain Rupert', 'Mr. Josiah', 'Mr. Ambrose', 'Mr. Septimus', 'Mr. Hezekiah', 'Mr. Lionel', 'Mr. Silas', 'Mr. Barnaby', 'Captain Horace', 'Mr. Augustus', 'Mr. Tobias'];
const LAST_UK = ['Quince', 'Ashby', 'Gedge', 'Pelham', 'Clegg', 'Pratt', 'Dashwood', 'Mudge', 'Tull', 'Vane', 'Rudd', 'Pinchbeck'];

const FIRST_DE = ['Adalbert', 'Baron Egon', 'Leopold', 'Traugott', 'Gottlieb', 'Rittmeister Kuno', 'Emil', 'Ferdinand', 'Hieronymus', 'Balthasar', 'Theodor', 'Ignaz', 'Counselor Anton', 'Wolfgang', 'Eduard', 'Ottokar'];
const LAST_DE = ['Stelzer', 'Rautenberg', 'Kniephof', 'Zumbusch', 'Perleberg', 'Dornbach', 'Quast', 'Schimmelfeld', 'Wackernagel', 'Lindenau', 'Pfannenstiel', 'Ackerknecht', 'Vossberg', 'Kleinschmidt', 'Hagelstange', 'Rohrbeck'];

const HONEST: SpecStyle[] = ['value', 'trend', 'bear', 'floor'];
const CROOKED: SpecStyle[] = ['pool', 'raider', 'painter', 'cornerer', 'promoter'];

const monthIndex = (s: { year: number; month: number }) => s.year * 12 + s.month;

/** His temper: chosen when he came, or for a man from an older game, by his name or his number. */
export function temperOf(s: Speculator): Temper {
  return s.temper ?? figureOf(s.name)?.temper ?? TEMPER_LIST[s.id % TEMPER_LIST.length]!;
}

const temperSpec = (s: Speculator): TemperSpec => TEMPERS[temperOf(s)];

/** A short account of him: history's, or the one he came with. */
export function bioOf(state: RailGameState, s: Speculator): string {
  return s.note ?? s.bio ?? inventedBio(temperOf(s), ((s.id * 2654435761) >>> 0) / 2 ** 32, nationOf(state.scenarioId));
}

/** Whether you can see a crooked man for what he is: he has been found out, or your clerk on the wires knows. */
export function knownFor(state: RailGameState, s: Speculator): boolean {
  return STYLES[s.style].honest || !!s.exposed || state.agents?.wire === 'clerk' || state.agents?.wire === 'insider';
}

/** What he passes for. */
export function styleLabel(state: RailGameState, s: Speculator): string {
  return knownFor(state, s) ? STYLES[s.style].label : COVER_LABEL;
}

/** The things they deal in: shares of roads the public holds, other stocks, and commodities. */
function field(state: RailGameState): { market: SchemeMarket; asset: string }[] {
  const out: { market: SchemeMarket; asset: string }[] = [];
  const roads = worldOf(state).network.railroads;
  for (const [id, c] of Object.entries(state.companies)) {
    if (roads.has(id) && c.shares > 0 && c.price > 0 && !closelyHeld(state, id)) out.push({ market: 'rail', asset: id });
  }
  for (const i of instrumentsOf(state)) {
    if ((i.kind === 'stock' || i.kind === 'commodity') && listed(state, i) && !defaulted(state, i)) out.push({ market: 'exchange', asset: i.id });
  }
  return out;
}

function history(state: RailGameState, market: SchemeMarket, asset: string): number[] {
  return market === 'rail' ? state.companies[asset]?.priceHistory ?? [] : exchangeOf(state).history[asset] ?? [];
}

/** What a careful man thinks it is worth. */
function worth(state: RailGameState, market: SchemeMarket, asset: string): number {
  if (market === 'rail') return fairPrice(state.companies[asset]!, state.market);
  const h = history(state, market, asset).slice(-12);
  return h.length ? h.reduce((a, b) => a + b, 0) / h.length : targetOf(state, market, asset)?.price ?? 0;
}

/** How far it has moved over three months. */
function momentum(state: RailGameState, market: SchemeMarket, asset: string): number {
  const h = history(state, market, asset);
  if (h.length < 4) return 0;
  return h[h.length - 1]! / h[h.length - 4]! - 1;
}

/** Move a price by the weight of money dealt: at most four per cent a month for one man. */
function shove(state: RailGameState, market: SchemeMarket, asset: string, value: number, cap = 0.04): void {
  const t = targetOf(state, market, asset);
  if (!t || t.onePct <= 0) return;
  const pct = clamp((0.5 * 0.01 * value) / t.onePct, -cap, cap);
  setPrice(state, market, asset, t.price * (1 + pct));
}

function priceOf(state: RailGameState, market: SchemeMarket, asset: string): number {
  return targetOf(state, market, asset)?.price ?? 0;
}

function nameOf(state: RailGameState, market: SchemeMarket, asset: string): string {
  return targetOf(state, market, asset)?.name ?? asset;
}

/** What he is worth at today's prices. */
export function specEquity(state: RailGameState, s: Speculator): number {
  let e = s.cash + specBondValue(state, s);
  for (const p of s.positions) {
    const t = targetOf(state, p.market, p.asset);
    if (t) e += p.qty * t.price * t.size;
  }
  return e;
}

/** Deal for him: buy (more than nothing) or sell (less), moving the price. Mutates the state. */
function deal(state: RailGameState, s: Speculator, market: SchemeMarket, asset: string, qty: number): void {
  const t = targetOf(state, market, asset);
  if (!t || qty === 0) return;
  const value = qty * t.price * t.size;
  s.cash -= value;
  const k = s.positions.findIndex((p) => p.market === market && p.asset === asset);
  const p = k >= 0 ? s.positions[k]! : { market, asset, qty: 0, cost: t.price };
  const next = p.qty + qty;
  // Adding to a position averages its price; cutting it leaves the price alone.
  if (Math.sign(qty) === Math.sign(p.qty) || p.qty === 0) p.cost = (p.cost * Math.abs(p.qty) + t.price * Math.abs(qty)) / Math.abs(next);
  else if (Math.sign(next) !== Math.sign(p.qty) && next !== 0) p.cost = t.price;
  p.qty = next;
  if (k < 0 && next !== 0) s.positions.push(p);
  if (next === 0 && k >= 0) s.positions.splice(k, 1);
  shove(state, market, asset, value);
}

function close(state: RailGameState, s: Speculator, p: SpecPosition, cap = 0.04): void {
  const t = targetOf(state, p.market, p.asset);
  if (!t) {
    s.positions = s.positions.filter((x) => x !== p);
    return;
  }
  const value = -p.qty * t.price * t.size;
  s.cash -= value;
  s.positions = s.positions.filter((x) => x !== p);
  shove(state, p.market, p.asset, value, cap);
}

/** How much he may buy for this money, held under a tenth of any road. */
function sizeFor(state: RailGameState, s: Speculator, market: SchemeMarket, asset: string, money: number): number {
  const t = targetOf(state, market, asset);
  if (!t || t.price <= 0) return 0;
  let n = Math.floor(money / (t.price * t.size));
  if (market === 'rail') {
    const c = state.companies[asset]!;
    const have = s.positions.find((p) => p.market === market && p.asset === asset)?.qty ?? 0;
    n = Math.min(n, Math.floor(c.shares * RAIL_CAP) - Math.abs(have));
  }
  return Math.max(0, n);
}

const youIn = (state: RailGameState, market: SchemeMarket, asset: string) =>
  heldOf(state, market, asset) > 0 ? ' You hold it.' : (market === 'rail' ? !!state.railShorts?.[asset] : !!exchangeOf(state).short?.[asset]) ? ' You are short of it.' : '';

/** What you hold, less what you are short, in shares or lots. */
function exposure(state: RailGameState, market: SchemeMarket, asset: string): number {
  const short = market === 'rail' ? state.railShorts?.[asset]?.shares ?? 0 : exchangeOf(state).short?.[asset]?.lots ?? 0;
  return heldOf(state, market, asset) - short;
}

// ---- Arrivals and departures ----

/** How many plungers the Street carries in this market. */
export function streetRoom(state: RailGameState): number {
  return Math.min(MAX_SPECULATORS, 4 + (state.market > 1.05 ? 1 : 0) + (state.market > 1.15 ? 2 : 0) - (state.market < 0.85 ? 1 : 0) - (state.market < 0.75 ? 1 : 0));
}

function newcomer(state: RailGameState, salt: string): Speculator | null {
  const present = new Set((state.speculators ?? []).map((s) => s.name));
  const gone = new Set(state.specGone ?? []);
  const barons = new Set(worldOf(state).scenario.barons.map((b) => b.name));
  const id = state.nextSpeculator ?? 1;
  const free = (n: string) => !present.has(n) && !gone.has(n) && !barons.has(n);
  const away = state.specAway ?? {};
  const now = monthIndex(state);
  const real = nationOf(state.scenarioId) !== 'us' || isWorldMap(state.scenarioId) ? [] : NEW_YORK.filter((f) => f.from <= state.year && state.year < f.to && free(f.name) && !((away[f.name] ?? 0) > now) && !(f.fails && monthIndex({ year: f.fails[0], month: f.fails[1] }) <= now));
  if (real.length > 0 && roll(state, `${salt}-real`) < 0.6) {
    const f = real[Math.floor(roll(state, `${salt}-who`) * real.length)]!;
    state.nextSpeculator = id + 1;
    const back = f.name in away;
    if (back) delete away[f.name];
    return { id, name: f.name, style: f.style, temper: f.temper, cash: f.cash, start: f.cash, positions: [], note: f.note, ...(f.fails ? { fails: f.fails } : {}), ...(back ? { back: true } : {}) } as Speculator;
  }
  const [first, last] = inNation(state.scenarioId, [FIRST_US, LAST_US], [FIRST_UK, LAST_UK], [FIRST_DE, LAST_DE], [JAPANESE_FIRST, JAPANESE_LAST]) as [string[], string[]];
  let name = '';
  for (let k = 0; k < 12 && !name; k++) {
    // On the maps of the wider world, men of the country, by the same pools as its officers.
    if (isWorldMap(state.scenarioId)) {
      const n = officerName(state.scenarioId, `plunger|${salt}|${k}`, 0, state.year);
      if (free(n)) name = n;
      continue;
    }
    const words = [first[Math.floor(roll(state, `${salt}-first-${k}`) * first.length)]!, last[Math.floor(roll(state, `${salt}-last-${k}`) * last.length)]!];
    const n = (isJapan(state.scenarioId) ? words.reverse() : words).join(' ');
    if (free(n)) name = n;
  }
  if (!name) return null;
  const crooked = roll(state, `${salt}-crook`) < (state.market > 1.05 ? 0.55 : 0.35);
  const list = crooked ? CROOKED : HONEST;
  const style = list[Math.floor(roll(state, `${salt}-style`) * list.length)]!;
  const temper = TEMPER_LIST[Math.floor(roll(state, `${salt}-temper`) * TEMPER_LIST.length)]!;
  const cash = Math.round((60_000 + 340_000 * roll(state, `${salt}-cash`)) / 1000) * 1000 * inNation(state.scenarioId, 1, 0.2, 0.5, 0.35);
  const bio = inventedBio(temper, roll(state, `${salt}-bio`), nationOf(state.scenarioId));
  const face = Math.floor(roll(state, `${salt}-face`) * 1000);
  state.nextSpeculator = id + 1;
  return { id, name, style, temper, bio, face, cash, start: cash, positions: [], rest: 2 };
}

function arrive(state: RailGameState, news: RailNews[], quiet: boolean, salt: string): void {
  const s = newcomer(state, salt) as (Speculator & { back?: boolean }) | null;
  if (!s) return;
  const back = s.back;
  delete s.back;
  (state.speculators ??= []).push(s);
  if (quiet) return;
  if (back) {
    news.push({ kind: 'market', text: figureOf(s.name)?.backText ?? `${s.name} is back on the Street, his debts paid.` });
    return;
  }
  if (s.note) {
    news.push({ kind: 'market', text: `A new name on the Street is ${s.name}, with ${money(s.start)} to work with. ${s.note}` });
    return;
  }
  const what = knownFor(state, s) ? ` ${STYLES[s.style].blurb}` : '';
  news.push({ kind: 'market', text: `A new name on the Street is ${s.name}, with ${money(s.start)} to work with. ${bioOf(state, s)}${what}` });
}

/** He leaves the Street. A man of history carried out before his time may come back, his debts paid, unless this is the end of him. */
function depart(state: RailGameState, s: Speculator, text: string, news: RailNews[], final = false): void {
  for (const p of [...s.positions]) close(state, s, p, 0.08);
  closeSpecBond(state, s, 0.08);
  state.speculators = (state.speculators ?? []).filter((x) => x.id !== s.id);
  const back = figureOf(s.name)?.comeback;
  if (!final && back && s.note) (state.specAway ??= {})[s.name] = monthIndex(state) + back;
  else (state.specGone ??= []).push(s.name);
  if (s.op?.yourStake) {
    const back = Math.round(s.op.yourStake * 0.4);
    payOut(state, s, s.op, back);
    news.push({ kind: 'market', text: `${text} Of the ${money(s.op.yourStake)} you put in his pool, his assignees pay you ${money(back)}.` });
    fileClaim(state, { kind: 'speculator', against: String(s.id), name: s.name, amount: s.op.yourStake - back, cause: 'the rest of your stake in his pool' });
    return;
  }
  news.push({ kind: 'market', text });
}

// ---- The honest trade ----

function honestMonth(state: RailGameState, s: Speculator, news: RailNews[]): void {
  const salt = `spec-${s.id}`;
  if (s.style === 'floor') {
    s.cash = Math.max(0, s.cash * (1 + (roll(state, `${salt}-floor`) - 0.47) * 0.04));
    return;
  }
  const t = temperSpec(s);
  // Out of what has done its work, or has gone further against him than his temper will stand.
  for (const p of [...s.positions]) {
    const price = priceOf(state, p.market, p.asset);
    if (!price) continue;
    const gain = p.qty > 0 ? price / p.cost - 1 : 1 - price / p.cost;
    const m = momentum(state, p.market, p.asset);
    const turn = 0.03 * t.stop;
    const done =
      s.style === 'value' ? price >= worth(state, p.market, p.asset) * (1 + 0.05 * t.profit) || gain < -0.3 * t.stop
      : s.style === 'trend' ? gain > 0.25 * t.profit || (p.qty > 0 ? m < -turn : m > turn)
      : gain > 0.12 * t.profit || (t.stop < 1 && gain < -0.4 * t.stop);
    if (done) {
      close(state, s, p);
      return;
    }
  }
  if (s.positions.length >= 3 || s.cash < s.start * 0.1) return;
  // Into something new.
  const all = field(state).filter((f) => !s.positions.some((p) => p.market === f.market && p.asset === f.asset));
  if (all.length === 0) return;
  const budget = s.cash * Math.min(0.5, 0.25 * t.budget);
  // A vengeful bear with a grudge sells what you hold, if it is at all high.
  const spite = s.grudge && s.style === 'bear' && temperOf(s) === 'vengeful';
  let pick: { market: SchemeMarket; asset: string; side: 1 | -1; score: number } | null = null;
  for (const f of all) {
    const price = priceOf(state, f.market, f.asset);
    const w = worth(state, f.market, f.asset);
    if (!price || !w) continue;
    let side: 1 | -1 = 1;
    let score = 0;
    if (s.style === 'value') score = 1 - price / w - 0.15;
    else if (s.style === 'bear') {
      side = -1;
      score = spite && heldOf(state, f.market, f.asset) > 0 ? price / w - 1.02 + 0.3 : price / w - 1.25;
    } else {
      const m = momentum(state, f.market, f.asset);
      side = m >= 0 ? 1 : -1;
      score = Math.abs(m) - 0.08;
    }
    if (score > 0 && (!pick || score > pick.score)) pick = { ...f, side, score };
  }
  if (!pick) return;
  const n = sizeFor(state, s, pick.market, pick.asset, budget);
  if (n <= 0) return;
  deal(state, s, pick.market, pick.asset, pick.side * n);
  if (s.style === 'bear' && budget > 50_000) {
    const why = spite && heldOf(state, pick.market, pick.asset) > 0 ? 'He has not forgotten what you cost him.' : temperOf(s) === 'silent' ? 'He does not say why.' : 'He says it has run too far.';
    news.push({ kind: 'market', text: `${s.name} is selling ${nameOf(state, pick.market, pick.asset)} short. ${why}${youIn(state, pick.market, pick.asset)}` });
  }
}

/** A bear caught in a rising market must buy at any price, and the price jumps. Mutates the state. */
function squeezeBears(state: RailGameState, s: Speculator, news: RailNews[]): void {
  for (const p of [...s.positions]) {
    if (p.qty >= 0) continue;
    const price = priceOf(state, p.market, p.asset);
    if (!price || price < p.cost * (1 + BEAR_PAIN)) continue;
    const fig = figureOf(s.name);
    if (fig?.converts && s.note && !s.dodged) {
      // His old trick: he buys the company's convertible bonds, turns them into shares, and delivers. The squeeze breaks.
      s.dodged = true;
      s.cash -= p.qty * -p.cost * 1.05 * (targetOf(state, p.market, p.asset)?.size ?? 1);
      s.positions = s.positions.filter((x) => x !== p);
      setPrice(state, p.market, p.asset, price * 0.9);
      news.push({ kind: 'market', text: `The shorts in ${nameOf(state, p.market, p.asset)} were to be squeezed, but ${s.name} has bought its convertible bonds, turned them into shares, and delivers every one. The price falls back 10%.${youIn(state, p.market, p.asset)}` });
      continue;
    }
    const before = price;
    close(state, s, p, 0.15);
    const after = priceOf(state, p.market, p.asset);
    news.push({ kind: 'market', text: `${s.name} is caught short of ${nameOf(state, p.market, p.asset)} in a rising market and must buy at any price. ${after / before >= 1.005 ? `It jumps ${Math.round((after / before - 1) * 100)}%.` : 'He has moved it hardly at all.'}${youIn(state, p.market, p.asset)}` });
  }
}

// ---- The crooked trade ----

const OP_MONTHS: Record<SpecOpKind, number> = { pool: 4, raid: 3, wash: 3, corner: 3 };

function pickTarget(state: RailGameState, salt: string, prefer?: (f: { market: SchemeMarket; asset: string }) => boolean, odds = 0.4): { market: SchemeMarket; asset: string } | null {
  const all = field(state);
  const mine = prefer ? all.filter(prefer) : [];
  const pool = mine.length > 0 && roll(state, `${salt}-you`) < odds ? mine : all;
  return pool.length ? pool[Math.floor(roll(state, `${salt}-what`) * pool.length)]! : null;
}

function startCrooked(state: RailGameState, s: Speculator, news: RailNews[]): void {
  const salt = `spec-${s.id}-op`;
  if (s.style === 'promoter') {
    float(state, s, news);
    return;
  }
  const spite = !!s.grudge && temperOf(s) === 'vengeful';
  // A man with a rival on the Street turns on his rival's pool, selling it short and hard.
  const rivalName = figureOf(s.name)?.rival;
  const rival = rivalName ? state.speculators?.find((x) => x.name === rivalName && x.op?.kind === 'pool') : undefined;
  const kind: SpecOpKind = rival || (spite && s.style === 'pool') ? 'raid' : s.style === 'pool' ? 'pool' : s.style === 'raider' ? 'raid' : s.style === 'painter' ? 'wash' : 'corner';
  const f = rival ? { market: rival.op!.market, asset: rival.op!.asset } : pickTarget(state, salt, (x) => (kind === 'raid' ? heldOf(state, x.market, x.asset) > 0 : kind === 'corner' ? exposure(state, x.market, x.asset) < 0 : false), spite ? 0.85 : 0.4);
  if (!f) return;
  const t = targetOf(state, f.market, f.asset)!;
  const size = roll(state, `${salt}-size`);
  const push = kind === 'raid' ? -(0.03 + 0.03 * size) : kind === 'corner' ? 0.05 + 0.04 * size : kind === 'pool' ? 0.025 + 0.025 * size : 0.02 + 0.015 * size;
  const op: SpecOp = { kind, market: f.market, asset: f.asset, left: OP_MONTHS[kind], push, started: t.price };
  // Each takes a position to profit by: long for a pool, the tape or a corner, short for a raid.
  const n = sizeFor(state, s, f.market, f.asset, s.cash * Math.min(0.9, (kind === 'corner' ? 0.6 : 0.35) * temperSpec(s).budget));
  if (n > 0) deal(state, s, f.market, f.asset, kind === 'raid' ? -n : n);
  if (kind === 'corner') op.snap = exposure(state, f.market, f.asset);
  if (kind === 'pool' && !s.grudge && state.cash >= MIN_JOIN * 2 && roll(state, `${salt}-ask`) < 0.6) op.invite = true;
  s.op = op;
  const who = knownFor(state, s) ? s.name : 'Somebody';
  const you = youIn(state, f.market, f.asset);
  if (rival) {
    news.push({ kind: 'market', text: `${s.name} turns on ${rival.name}'s pool in ${t.name}, selling it short and hard. The Street settles in to watch.${you}` });
    return;
  }
  news.push({
    kind: 'market',
    text: kind === 'pool'
      ? `${who} is getting up a pool in ${t.name}.${op.invite ? ` ${who === s.name ? `${s.name}'s man` : 'A broker'} calls to ask if you would care to come in. Join it from the Street.` : ''}${you}`
      : kind === 'raid'
        ? `${who} is hammering ${t.name} with heavy selling, and stories about its affairs in the evening papers.${you}`
        : kind === 'wash'
          ? `${t.name} is busy on the tape, sale after sale, and the public is beginning to notice.${you}`
          : `${who} is buying every ${t.unit === 'lots' ? 'lot' : 'share'} of ${t.name} offered. The shorts are uneasy. Sell enough into him and the corner breaks.${you}`,
  });
}

/** The pool's name, as your record of dealings prints it. */
function poolName(state: RailGameState, s: Speculator, op: SpecOp): string {
  return `${s.name}'s pool in ${nameOf(state, op.market, op.asset)}`;
}

/** Pay you what your stake in a pool comes to, and keep it in your record of dealings. Mutates the state. */
function payOut(state: RailGameState, s: Speculator, op: SpecOp, back: number): void {
  state.cash += back;
  recordDeal(state, { side: 'sell', id: `pool-${s.id}`, qty: 0, amount: back, pool: poolName(state, s, op) });
}

/** What you have in the plungers' pools, at what you put in: money out of your cash but still yours until the pool pays out. */
export function poolStakes(state: RailGameState): number {
  return (state.speculators ?? []).reduce((sum, s) => sum + (s.op?.yourStake ?? 0), 0);
}

/** The pool sells out, and pays out its partners. Mutates the state. */
function endPool(state: RailGameState, s: Speculator, op: SpecOp, news: RailNews[], why: string, betray: boolean): void {
  const t = targetOf(state, op.market, op.asset);
  const rise = t ? t.price / op.started - 1 : 0;
  const p = s.positions.find((x) => x.market === op.market && x.asset === op.asset);
  if (p) close(state, s, p, 0.12);
  if (!op.yourStake) return;
  const back = Math.round(op.yourStake * Math.max(0.5, 1 + 0.9 * rise) * (betray ? 0.6 : 1));
  payOut(state, s, op, back);
  news.push({ kind: 'market', text: `${why} Your share of ${s.name}'s pool in ${t?.name ?? 'it'} comes to ${money(back)} on the ${money(op.yourStake)} you put in, ${back >= op.yourStake ? 'a profit' : 'a loss'} of ${money(back - op.yourStake)}.` });
  if (betray && back < op.yourStake) fileClaim(state, { kind: 'speculator', against: String(s.id), name: s.name, amount: op.yourStake - back, cause: 'for selling his pool out from under you' });
}

function crookedMonth(state: RailGameState, s: Speculator, news: RailNews[]): void {
  const op = s.op;
  // A promoter has one flotation out at a time; its fate is settled with the others'.
  const floating = s.style === 'promoter' && (state.bogus ?? []).some((b) => b.spec === s.id);
  if (!op) {
    if ((s.rest ?? 0) > 0) s.rest = s.rest! - 1;
    else if (!floating && roll(state, `spec-${s.id}-start`) < 0.25 * temperSpec(s).ops) startCrooked(state, s, news);
    return;
  }
  const t = targetOf(state, op.market, op.asset);
  if (!t) {
    // What he was working is gone from the board, merged or wound up: the pool breaks up and hands back your stake.
    if (op.yourStake) {
      payOut(state, s, op, op.yourStake);
      news.push({ kind: 'market', text: `There is nothing left to run, and ${s.name}'s pool breaks up. He hands back the ${money(op.yourStake)} you put in.` });
    }
    delete s.op;
    return;
  }
  const salt = `spec-${s.id}-${op.kind}-${op.left}`;
  // Found out: the price gives back half its move and he goes under cover.
  if (roll(state, `${salt}-out`) < 0.05 * temperSpec(s).exposed) {
    s.exposed = true;
    setPrice(state, op.market, op.asset, t.price - (t.price - op.started) / 2);
    s.cash *= 0.6;
    const what = op.kind === 'pool' ? 'pool' : op.kind === 'raid' ? 'bear raid' : op.kind === 'wash' ? 'painted tape' : 'corner';
    news.push({ kind: 'scandal', text: `${worldPaper(state.scenarioId) ?? inNation(state.scenarioId, 'The Herald', 'The Times', 'The Vossische Zeitung', 'The Tokyo Nichinichi')} names ${s.name} as the man behind the ${what} in ${t.name}. The price gives back half its move.${youIn(state, op.market, op.asset)}` });
    if (op.kind === 'pool') endPool(state, s, op, news, 'The pool breaks up in the scandal.', true);
    else for (const p of s.positions.filter((x) => x.market === op.market && x.asset === op.asset)) close(state, s, p);
    delete s.op;
    s.rest = 8;
    return;
  }
  // A corner breaks if the market sells him more than he can carry.
  if (op.kind === 'corner') {
    const sold = Math.max(0, (op.snap ?? 0) - exposure(state, op.market, op.asset)) * t.price * t.size;
    if (sold > s.cash * 0.4 + 20_000) {
      if (heldOf(state, op.market, op.asset) < (op.snap ?? 0)) s.grudge = true;
      breakCorner(state, s, op, news, `Sold more ${t.name} than he can pay for, much of it by you, ${s.name}'s corner breaks.`);
      return;
    }
  }
  setPrice(state, op.market, op.asset, t.price * (1 + op.push));
  op.left -= 1;
  if (op.left > 0) return;
  delete s.op;
  s.rest = 4 + Math.floor(roll(state, `${salt}-rest`) * 6);
  if (op.kind === 'pool') {
    const betray = roll(state, `${salt}-betray`) < Math.min(0.8, 0.3 * temperSpec(s).betray);
    endPool(state, s, op, news, betray ? `${s.name} sells out ahead of his partners, you among them.` : `${s.name}'s pool has run its time.`, betray);
    if (!op.yourStake) news.push({ kind: 'market', text: `The pool in ${t.name} sells out, and the price sags as it goes.` });
    return;
  }
  if (op.kind === 'corner') {
    if (roll(state, `${salt}-hold`) < 0.5) {
      setPrice(state, op.market, op.asset, priceOf(state, op.market, op.asset) * 1.2);
      const p = s.positions.find((x) => x.market === op.market && x.asset === op.asset);
      if (p) close(state, s, p, 0);
      s.cash *= 1.15;
      news.push({ kind: 'market', text: `${s.name} has ${t.name} cornered. The shorts settle at his price, 20% over the market.${youIn(state, op.market, op.asset)}` });
    } else breakCorner(state, s, op, news, `Fresh supply comes in from every quarter, and ${s.name}'s corner in ${t.name} breaks.`);
    return;
  }
  // A raid buys in; painted tape sells to the believers. Either way the price gives some back.
  for (const p of s.positions.filter((x) => x.market === op.market && x.asset === op.asset)) close(state, s, p, 0.06);
  news.push({ kind: 'market', text: op.kind === 'raid' ? `The selling in ${t.name} stops, as the bears have bought in.` : `The tape in ${t.name} goes quiet, and those who bought on it find few buyers.` });
}

function breakCorner(state: RailGameState, s: Speculator, op: SpecOp, news: RailNews[], text: string): void {
  setPrice(state, op.market, op.asset, priceOf(state, op.market, op.asset) * 0.75);
  const p = s.positions.find((x) => x.market === op.market && x.asset === op.asset);
  if (p) close(state, s, p, 0);
  s.cash *= 0.7;
  delete s.op;
  s.rest = 10;
  news.push({ kind: 'market', text: `${text} The price falls 25% in an afternoon.${youIn(state, op.market, op.asset)}` });
}

// ---- Flotations ----

const FLOAT_US = ['Air Line Railroad', 'Silver Mining Company', 'Canal and Banking Company', 'Petroleum Company', 'Land and Improvement Company', 'Coal and Iron Company'];
const FLOAT_UK = ['Direct Railway', 'Atmospheric Railway', 'Grand Junction Railway', 'Copper Mining Company', 'Harbor and Dock Company', 'Extension Railway'];
const FLOAT_DE = ['Direct Railway', 'Silver Mining Union', 'Commission and Credit Bank', 'Coal and Smelting Company', 'Beet Sugar Company', 'Connecting Railway'];

function float(state: RailGameState, s: Speculator, news: RailNews[]): void {
  const salt = `spec-${s.id}-float`;
  const cities = onMapCities(worldOf(state).network.cities.values());
  if (!cities.length) return;
  const city = cities[Math.floor(roll(state, `${salt}-city`) * cities.length)]!;
  const kinds = inNation(state.scenarioId, FLOAT_US, FLOAT_UK, FLOAT_DE, JAPANESE_FLOATS);
  const name = `${city.name} ${kinds[Math.floor(roll(state, `${salt}-kind`) * kinds.length)]!}`;
  const id = state.nextSpeculator ?? 1;
  state.nextSpeculator = id + 1;
  const offered = inNation(state.scenarioId, 50, 10, 50, 50);
  (state.bogus ??= []).push({ id, spec: s.id, promoter: s.name, name, price: offered, offered, left: 3 + Math.floor(roll(state, `${salt}-long`) * 5), held: 0, cost: 0 });
  news.push({ kind: 'market', text: `${s.name} brings out the ${name}, at ${coin(offered)} a share, with a prospectus of great promise and a board of names. Subscribe from the Street.` });
}

function bogusMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.bogus?.length) return;
  const keep: BogusCompany[] = [];
  for (const b of state.bogus) {
    const s = state.speculators?.find((x) => x.id === b.spec);
    b.left -= 1;
    const found = b.left <= 0 || !s || roll(state, `bogus-${b.id}-out`) < 0.04;
    if (!found) {
      b.price = Math.round(b.price * (1.06 + 0.06 * roll(state, `bogus-${b.id}-rise`)) * 8) / 8;
      keep.push(b);
      continue;
    }
    const was = b.price;
    b.price = Math.max(0.125, Math.round(b.offered * 0.03 * 8) / 8);
    if (s) {
      s.exposed = true;
      s.cash *= 1.3;
      s.rest = 10;
    }
    const lost = b.held > 0 ? ` You hold ${b.held.toLocaleString('en-US')} shares, now worth ${money(b.held * b.price)}.` : '';
    news.push({ ...(b.held > 0 ? { pop: 'fraud' as const } : {}), kind: 'scandal', text: `The ${b.name} is a sham, with no line surveyed, no mine sunk, and the promoter's board never met. The shares fall from ${coin(was, 2)} to ${coin(b.price, 2)}.${lost}` });
    if (b.held > 0) {
      if (s) fileClaim(state, { kind: 'speculator', against: String(s.id), name: s.name, amount: b.cost - b.held * b.price, cause: `for selling you shares in the ${b.name}, a sham` });
      state.cash += b.held * b.price;
      b.held = 0;
    }
  }
  state.bogus = keep;
}

export function bogusProblem(state: RailGameState, id: number, shares: number, side: 'buy' | 'sell'): string | null {
  const b = state.bogus?.find((x) => x.id === id);
  if (!b) return 'That company is gone.';
  if (state.finished) return 'The game is over.';
  if (!Number.isInteger(shares) || shares <= 0) return 'Name a number of shares.';
  if (side === 'sell') return shares > b.held ? `You hold only ${b.held.toLocaleString('en-US')}.` : null;
  if (shares * b.price > state.cash) return 'You have not got the cash.';
  return null;
}

/** Subscribe for, or sell, shares in a flotation. Mutates the state; the caller checks bogusProblem first. */
export function tradeBogus(state: RailGameState, id: number, shares: number, side: 'buy' | 'sell', news: RailNews[]): void {
  const b = state.bogus!.find((x) => x.id === id)!;
  if (side === 'buy') {
    state.cash -= shares * b.price;
    b.cost += shares * b.price;
    b.held += shares;
    news.push({ kind: 'market', text: `You take ${shares.toLocaleString('en-US')} shares of the ${b.name} at ${coin(b.price, 2)}.` });
    return;
  }
  // Few buyers for the thing but the promoter's friends: they pay a little under the quote.
  const at = b.price * 0.95;
  const part = shares / b.held;
  state.cash += shares * at;
  b.cost -= b.cost * part;
  b.held -= shares;
  news.push({ kind: 'market', text: `You sell ${shares.toLocaleString('en-US')} shares of the ${b.name} at ${coin(at, 2)}.` });
}

// ---- Joining a pool ----

export function joinProblem(state: RailGameState, specId: number, stake: number): string | null {
  const s = state.speculators?.find((x) => x.id === specId);
  if (!s?.op || s.op.kind !== 'pool' || !s.op.invite) return 'There is no pool asking you in.';
  if (s.op.yourStake) return 'You are already in it.';
  if (!Number.isFinite(stake) || stake < MIN_JOIN) return `Put in at least ${money(MIN_JOIN)}.`;
  if (stake > state.cash) return 'You have not got that much cash.';
  return null;
}

/** Put money into a plunger's pool. Mutates the state; the caller checks joinProblem first. */
export function joinPool(state: RailGameState, specId: number, stake: number, news: RailNews[]): void {
  const s = state.speculators!.find((x) => x.id === specId)!;
  const op = s.op!;
  state.cash -= stake;
  op.yourStake = stake;
  recordDeal(state, { side: 'buy', id: `pool-${s.id}`, qty: 0, amount: stake, pool: poolName(state, s, op) });
  op.push = Math.min(0.08, op.push + (0.5 * 0.01 * stake) / Math.max(1, targetOf(state, op.market, op.asset)?.onePct ?? 1));
  news.push({ kind: 'market', text: `You put ${money(stake)} into ${s.name}'s pool in ${nameOf(state, op.market, op.asset)}. He says it will be over in ${op.left} months.` });
}

// ---- Your corner and theirs ----

/** What the plungers are short of it, in shares or lots: the corner squeezes them too. */
export function specShorts(state: RailGameState, market: SchemeMarket, asset: string): number {
  let n = 0;
  for (const s of state.speculators ?? []) for (const p of s.positions) if (p.market === market && p.asset === asset && p.qty < 0) n -= p.qty;
  return n;
}

/** Your corner holds: every plunger short of it settles at your price, and may be ruined. Mutates the state. */
export function squeezedByYou(state: RailGameState, market: SchemeMarket, asset: string, at: number, news: RailNews[]): void {
  const t = targetOf(state, market, asset);
  if (!t) return;
  for (const s of [...(state.speculators ?? [])]) {
    const p = s.positions.find((x) => x.market === market && x.asset === asset && x.qty < 0);
    if (!p) continue;
    s.cash += p.qty * at * t.size;
    s.positions = s.positions.filter((x) => x !== p);
    s.grudge = true;
    if (specEquity(state, s) < s.start * FAIL_AT) depart(state, s, `${s.name} was short of ${t.name} when you cornered it, and it has ruined him.`, news);
    else news.push({ kind: 'market', text: `${s.name} was short of ${t.name} and must settle with you. ${temperOf(s) === 'vengeful' ? 'He will remember it, and he means to be paid back.' : 'He takes it like a sportsman.'}` });
  }
}

// ---- The talk of the Street ----

/** Now and then the papers print a word from one of them, by his temper and his history. Mutates the news. */
function gossip(state: RailGameState, news: RailNews[]): void {
  const list = state.speculators ?? [];
  if (!list.length || roll(state, 'spec-gossip') >= 0.18) return;
  const weight = (s: Speculator) => temperSpec(s).talk * (figureOf(s.name) && s.note ? 1.5 : 1);
  const total = list.reduce((a, s) => a + weight(s), 0);
  let r = roll(state, 'spec-gossip-who') * total;
  const s = list.find((x) => (r -= weight(x)) < 0) ?? list[list.length - 1]!;
  const draw = roll(state, 'spec-gossip-line');
  const fig = s.note ? figureOf(s.name) : undefined;
  const text = fig && !(s.grudge && temperOf(s) === 'vengeful')
    ? fig.sayings[Math.floor(draw * fig.sayings.length)]!
    : talkLine(temperOf(s), draw, s.name, nationOf(state.scenarioId), !!s.grudge && temperOf(s) === 'vengeful');
  news.push({ kind: 'market', text });
}

// ---- The month ----

/** A month on the Street for the plungers: they come and go, trade, scheme and fail. Mutates the state. */
export function speculatorsMonth(state: RailGameState, news: RailNews[]): void {
  if (state.speculators === undefined) {
    state.speculators = [];
    for (let k = 0; k < 3; k++) arrive(state, news, true, `spec-seed-${k}`);
  }
  for (const s of [...state.speculators]) {
    if (!state.speculators.includes(s)) continue;
    if (s.fails && monthIndex({ year: s.fails[0], month: s.fails[1] }) <= monthIndex(state)) {
      depart(state, s, figureOf(s.name)?.failText ?? `${s.name} fails. ${s.style === 'bear' ? 'Caught short in a rising market and then long in the panic, he' : 'Bought to the hilt on margin, he'} cannot meet his differences, and his brokers sell him out.`, news, true);
      continue;
    }
    // A man who lives high spends a little of his stake every month.
    const spend = temperSpec(s).spend;
    if (spend > 0) s.cash = Math.max(0, s.cash - s.cash * spend);
    squeezeBears(state, s, news);
    if (STYLES[s.style].honest) honestMonth(state, s, news);
    else crookedMonth(state, s, news);
    const eq = specEquity(state, s);
    if (eq < s.start * FAIL_AT) {
      depart(state, s, `${s.name} is carried out. His brokers sell him out, and the Street has one plunger fewer.`, news);
      continue;
    }
    if (eq > s.start * 2.5 && !s.op && roll(state, `spec-${s.id}-retire`) < 0.03) {
      depart(state, s, `${s.name} has made his pile and leaves ${worldExchange(state.scenarioId) ?? 'the Street'} for ${worldExchange(state.scenarioId) ? 'an estate in the country' : inNation(state.scenarioId, 'a house on the Hudson', 'an estate in the shires', 'a villa on the Rhine', 'a villa on the shore at Oiso')}.`, news, true);
      continue;
    }
    if (s.exposed && !s.op && roll(state, `spec-${s.id}-flee`) < 0.1) depart(state, s, `${s.name}, whose name the papers will not leave alone, sails for ${state.scenarioId === 'world-europe' ? 'New York' : worldExchange(state.scenarioId) ? 'London' : inNation(state.scenarioId, 'Europe', 'Boulogne', 'New York', 'Shanghai')}.`, news, true);
  }
  gossip(state, news);
  bogusMonth(state, news);
  // New men come in with a rising market, and fewer after a fall.
  const room = streetRoom(state) - state.speculators.length;
  if (room > 0 && roll(state, 'spec-arrive') < (state.market > 1.05 ? 0.5 : 0.3)) arrive(state, news, false, `spec-new-${monthIndex(state)}`);
  // In a panic the weakest are cleaned out.
  if (room < 0) {
    const weakest = [...state.speculators].sort((a, b) => specEquity(state, a) / a.start - specEquity(state, b) / b.start)[0];
    if (weakest && roll(state, 'spec-panic') < 0.2) depart(state, weakest, `${weakest.name} goes under in the falling market.`, news);
  }
}

/** One line on what a plunger is doing, as the Street sees it. */
export function specDoing(state: RailGameState, s: Speculator): string {
  const bits: string[] = [];
  if (s.op) {
    const n = nameOf(state, s.op.market, s.op.asset);
    if (knownFor(state, s)) bits.push(s.op.kind === 'pool' ? `running a pool in ${n}` : s.op.kind === 'raid' ? `raiding ${n}` : s.op.kind === 'wash' ? `painting the tape in ${n}` : `cornering ${n}`);
    else bits.push(`busy in ${n}`);
  }
  for (const b of state.bogus ?? []) if (b.spec === s.id) bits.push(`promoting the ${b.name}`);
  const bond = specBondDoing(state, s);
  if (bond) bits.push(bond);
  for (const p of s.positions) {
    if (s.op && p.market === s.op.market && p.asset === s.op.asset) continue;
    bits.push(`${p.qty > 0 ? 'long' : 'short'} of ${nameOf(state, p.market, p.asset)}`);
  }

  return bits.length ? bits.slice(0, 3).join(', ') : 'watching';
}
