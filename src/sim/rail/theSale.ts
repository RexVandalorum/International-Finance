import { PLAYER } from './control';
import { takeForCrown } from './crown';
import { isGermany } from './era';
import { hash } from './executives';
import { BILL_CHAMBER } from './germanBills';
import { germanNow, germanyOf, historyOn } from './germany';
import { PRUSSIAN_ELECTIONS } from './germanPolitics';
import { influence } from './lobbying';
import { coin } from './money';
import { opinionIn } from './opinion';
import { houseOf } from './parties';
import { effectiveMood } from './politics';
import { parOf, takeUpWork, worldOf, type RailGameState, type RailNews } from './railGame';
import { milesInState, stateBills, type StateBill } from './stateBills';
import { yourLines } from './trunks';

// The state buys the railroads. Bismarck could not have them for the Empire,
// so from 1879 Albert von Maybach buys them for Prussia. He writes to a
// company's shareholders and offers them so much a year for good, in four per
// cent consols, for every hundred marks of their shares. Two thirds of the
// votes must take it, and the chamber must find the money. So there are two
// ways to stop him: hold more than a third of a road and refuse, or beat the
// bill in the chamber, which nobody did. A road that refuses is worked
// against. The state's own lines carry its through traffic round it.

/** What a road is offered, and what its shareholders have said. */
export interface SaleOffer {
  /** Price, as a part of par. */
  pct: number;
  /** You have asked for more, and were heard or not. */
  asked?: 'won' | 'lost';
  answer?: 'take' | 'refuse';
}

export interface Sale {
  /** Private miles in Prussia when the first letters went out. */
  miles: number;
  /** The next group of roads the ministry means to write to, by its place in WAVES. */
  wave: number;
  /** Bills beaten in the chamber. */
  beaten: number;
  /** Month before which no more letters go out, after a beaten bill. */
  until?: number;
  /** Letters out now, by road. */
  offers: Record<string, SaleOffer>;
  /** Month the bill for them goes before the chamber, and whether it has. */
  bill?: number;
  laid?: boolean;
  /** Roads that have refused: the price they were last offered, and when. */
  refused: Record<string, { pct: number; at: number }>;
  /** Roads the state has bought. */
  sold: { id: string; pct: number; year: number; mine: boolean }[];
}

interface Wave { letters: readonly [number, number]; bill: readonly [number, number]; roads: readonly string[] }

/** The groups Maybach bought in, by the months of the acts. */
export const WAVES: readonly Wave[] = [
  { letters: [1879, 6], bill: [1879, 10], roads: ['berlin-stettin', 'magdeburg-halberstadt', 'hanover-altenbeken', 'cologne-minden'] },
  { letters: [1880, 1], bill: [1880, 2], roads: ['rhenish', 'berlin-potsdam', 'magdeburg-leipzig'] },
  { letters: [1881, 10], bill: [1882, 1], roads: ['bergisch-markisch', 'thuringian', 'berlin-gorlitz', 'markisch-posen', 'berlin-anhalt'] },
  { letters: [1883, 10], bill: [1884, 1], roads: ['upper-silesian', 'right-oder', 'breslau-freiburg', 'altona-kiel', 'berlin-hamburg'] },
  { letters: [1886, 10], bill: [1887, 1], roads: ['berlin-dresden'] },
];
/** Roads in no list wait for the last group. */
const waveOf = (id: string) => {
  const i = WAVES.findIndex((w) => w.roads.includes(id));
  return i < 0 ? WAVES.length - 1 : i;
};

const no = ([y, m]: readonly [number, number]) => y * 12 + m - 1;
/** Months between the bill's first reading and the vote. */
export const SALE_VOTE_MONTHS = 2;
/** A consol pays this, so a rent is worth so much of par. */
export const CONSOL = 0.04;
/** What Maybach pays for each part of the rent: the last year counts for more than the last five. */
const LAST_YEAR = 0.73;
const HAGGLE = 0.85;
/** The least and the most he offers, against the market. */
const LEAST_OVER = 1.05;
const MOST_OVER = 1.45;
/** Track below this condition is marked down by his auditors. */
const SOUND = 0.7;
const MARKDOWN = 0.6;
/** What a better answer is worth, what a worse one costs, and what a refusal takes off the next letter. */
export const MORE = 0.08;
export const LESS = 0.04;
export const REFUSED_CUT = 0.08;
/** A road that has refused is not written to again so soon. */
const REST_MONTHS = 18;
/** More than this part of the shares stops a sale. */
export const BLOCK = 1 / 3;
/** The law of 1838 lets the state take a road this many years after its concession, and from 1887 it does. */
export const LAW_YEARS = 30;
const LAW_FROM = no([1887, 1]);
/** The most traffic a road that has refused can lose, were every other mile in Prussia the state's. */
export const SQUEEZE = 0.1;
/** How far the price of a road with a letter out goes toward the offer in a month. */
const TOWARD = 0.4;
/** How much of a push on a bill counts when the Chancellor has staked himself on it. */
const STAKED = 0.5;

/** Each party's stand on the purchase, from the votes of 1879 and after. */
const STANDS: Record<string, number> = { dKO: 0.9, dFK: 0.9, dNL: 0.45, dZE: -0.7, dFP: -0.9, dLU: -0.6, dFR: -0.9, dFV: -0.6, dVP: -0.9, dPV: -0.9, dSD: 0.3, dPO: -0.3, dDA: -0.3, dUN: 0.1 };

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const listed = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and the ${xs.at(-1)}` : xs[0] ?? '');

/** Whether the ministry could want this road: a private one with most of its track in Prussia, or one it bought in life, as it did the Thuringian. */
export function saleRoad(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  if (!c || c.crown || !rr || rr.foreign || !rr.segments.length) return false;
  return WAVES.some((w) => w.roads.includes(id)) || milesInState(state, id, BILL_CHAMBER) * 2 >= rr.segments.reduce((n, s) => n + s.miles, 0);
}

/** Private and state miles in Prussia. */
export function prussianMiles(state: RailGameState): { priv: number; crown: number } {
  let priv = 0;
  let crown = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.crown) crown += milesInState(state, id, BILL_CHAMBER);
    else if (saleRoad(state, id)) priv += milesInState(state, id, BILL_CHAMBER);
  }
  return { priv: Math.round(priv), crown: Math.round(crown) };
}

/** How the chamber's parties stand on the purchase, from -1 to 1 by seats. */
export function purchaseLean(state: RailGameState): number {
  const h = houseOf(state, BILL_CHAMBER);
  if (!h) return 0;
  const all = Object.values(h.seats).reduce((a, n) => a + n, 0) || 1;
  return Object.entries(h.seats).reduce((a, [k, n]) => a + n * (STANDS[k] ?? 0), 0) / all;
}

/** The part of a road's shares that is yours to vote, your construction company's among them. */
export function yourPart(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return c?.shares ? ((state.holdings[id] ?? 0) + (state.shell?.stock?.[id] ?? 0)) / c.shares : 0;
}
export const blocks = (state: RailGameState, id: string) => yourPart(state, id) > BLOCK;

/** What Maybach would offer for a road now, as a part of par. */
export function offerFor(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  const par = parOf(c);
  const market = c.price / par;
  const halves = c.accounts.slice(-10).map((a) => a.dividend / par);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, n) => a + n, 0) / xs.length : 0);
  const rent = 2 * (LAST_YEAR * mean(halves.slice(-2)) + (1 - LAST_YEAR) * mean(halves));
  const worn = c.condition < SOUND ? 1 - (SOUND - c.condition) * MARKDOWN : 1;
  const pct = Math.min(MOST_OVER * market, Math.max(LEAST_OVER * market, (rent / CONSOL) * HAGGLE)) * worn;
  const last = state.germany?.sale?.refused[id];
  if (!last) return Math.max(0.05, Math.round(pct * 100) / 100);
  // The law of 1838 gives the owners twenty-five times what the road paid in an average year of the last five.
  const law = lawful(state, id) ? (2 * mean(halves)) / CONSOL : 0;
  return Math.max(0.05, Math.round(Math.min(Math.max(pct, law), last.pct * (1 - REFUSED_CUT)) * 100) / 100);
}

/** The offer in thalers a share. */
export const offerPrice = (state: RailGameState, id: string): number => {
  const o = state.germany?.sale?.offers[id];
  const c = state.companies[id];
  return o && c ? o.pct * parOf(c) : 0;
};

/** Whether the state may take a road over its shareholders' heads. */
export function lawful(state: RailGameState, id: string): boolean {
  const rr = worldOf(state).network.railroads.get(id);
  return germanNow(state) >= LAW_FROM && !!rr && state.year - rr.chartered >= LAW_YEARS;
}

export type SaleAnswer = 'take' | 'refuse' | 'more';

/** Odds Maybach gives a little more when you ask. */
export function moreOdds(state: RailGameState): number {
  return Math.max(0.1, Math.min(0.85, 0.45 + effectiveMood(state, BILL_CHAMBER) * 0.25 + Math.min(0.15, influence(state, BILL_CHAMBER) * 0.1) - state.notoriety / 300));
}

export function saleProblem(state: RailGameState, id: string, answer: SaleAnswer): string | null {
  const s = state.germany?.sale;
  const o = s?.offers[id];
  if (!o || state.finished) return 'There is no letter to answer.';
  if (!blocks(state, id)) return 'You need more than a third of the shares. The other shareholders will sell.';
  if (answer === 'more') return o.asked ? 'You have asked already.' : s!.laid ? 'The terms are before the chamber.' : null;
  return o.answer === answer ? 'You have said so already.' : null;
}

/** Answer Maybach's letter. The caller checks saleProblem. Mutates the state. */
export function answerSale(state: RailGameState, id: string, answer: SaleAnswer, news: RailNews[]): void {
  const o = state.germany!.sale!.offers[id]!;
  const short = shortOf(state, id);
  if (answer !== 'more') {
    o.answer = answer;
    news.push({ kind: 'control', railroad: id, text: answer === 'take' ? `The ${short} takes the minister's terms. The chamber has still to vote the money.` : `The ${short} will not sell. The minister writes back that he is sorry to hear it, and that he will have to see what the state's own lines can do.` });
    return;
  }
  const won = hash(`${state.seed}|sale|${id}|${germanNow(state)}`) < moreOdds(state);
  o.asked = won ? 'won' : 'lost';
  o.pct = Math.round(o.pct * (won ? 1 + MORE : 1 - LESS) * 100) / 100;
  news.push({ kind: 'control', railroad: id, text: won ? `Maybach finds a little more for the ${short}. He offers ${Math.round(o.pct * 100)} for each hundred of its shares, and says it is his last word.` : `Maybach has had the ${short}'s books read again, and finds he was generous. The offer is ${Math.round(o.pct * 100)} for each hundred of its shares now.` });
}

/** What is left of a road's traffic once the state sends its own round it. */
export function saleService(state: RailGameState, id: string): number {
  const s = state.germany?.sale;
  if (!s?.refused[id] || s.until !== undefined || state.companies[id]?.crown) return 1;
  const { priv, crown } = prussianMiles(state);
  return 1 - (SQUEEZE * crown) / Math.max(1, priv + crown);
}

/** Where the bill starts: the parties, the Chancellor's word, and what the house and the public think of railroad men. */
export function saleSupport(state: RailGameState): number {
  const s = state.germany?.sale;
  const start = purchaseLean(state) + 0.15 + 0.06 * (s?.beaten ?? 0) - effectiveMood(state, BILL_CHAMBER) * 0.2 - opinionIn(state, BILL_CHAMBER) * 0.1;
  return Math.max(-0.4, Math.min(0.8, start));
}

function writeLetters(state: RailGameState, s: Sale, news: RailNews[]): void {
  const now = germanNow(state);
  const last = WAVES.reduce((k, w, i) => (no(w.letters) <= now ? i : k), -1);
  if (last < s.wave && s.until === undefined) return;
  const back = s.until !== undefined;
  delete s.until;
  s.wave = last + 1;
  const roads = Object.keys(state.companies).filter((id) => saleRoad(state, id) && (s.refused[id] ? now - s.refused[id]!.at >= REST_MONTHS : waveOf(id) <= last));
  if (!roads.length) return;
  s.offers = Object.fromEntries(roads.map((id) => [id, { pct: offerFor(state, id) }]));
  s.bill = Math.max(now + 1, back ? now + 2 : no(WAVES[last]!.bill));
  delete s.laid;
  const others = roads.filter((id) => state.companies[id]!.controller !== PLAYER && !blocks(state, id));
  if (others.length) {
    const best = [...others].sort((a, b) => s.offers[b]!.pct - s.offers[a]!.pct)[0]!;
    news.push({ kind: 'politics', text: `${back ? 'The new chamber has a majority Maybach likes better, and he writes again' : s.wave === 1 ? 'Albert von Maybach, the minister of public works, writes' : 'Maybach writes again'} to the shareholders of the ${listed(others.map((id) => shortOf(state, id)))}. The state will take over their railroads and give them consols for their shares, ${others.length > 1 ? `as much as ${Math.round(s.offers[best]!.pct * 100)} for each hundred of the ${shortOf(state, best)}` : `${Math.round(s.offers[best]!.pct * 100)} for each hundred`}.` });
  }
  for (const id of roads) {
    const mine = state.companies[id]!.controller === PLAYER;
    if (!mine && !blocks(state, id)) continue;
    const pct = s.offers[id]!.pct;
    news.push({
      pop: 'stateOffer', kind: 'control', railroad: id,
      text: `Maybach writes to the shareholders of the ${shortOf(state, id)}. The state will take over the railroad and its debts, and pay ${coin(Math.round(pct * CONSOL * 100 * 100) / 100, 2)} a year for good on each ℳ300 share, in four percent consols. That is ${Math.round(pct * 100)} for each hundred, and the Exchange says ${Math.round((state.companies[id]!.price / parOf(state.companies[id]!)) * 100)}.${blocks(state, id) ? '' : ' You do not hold a third of the shares, and the other shareholders are for it.'}${lawful(state, id) ? ' If they will not, the law of 1838 lets the state take a railroad thirty years old.' : ''}`,
    });
  }
}

/** The bill goes before the chamber. Mutates the state. */
function layBill(state: RailGameState, s: Sale, news: RailNews[]): void {
  s.laid = true;
  const sb = stateBills(state);
  // The ministry's bill goes to the head of the day's business, and what was there waits.
  const before = sb.open.filter((b) => b.body === BILL_CHAMBER);
  sb.open = sb.open.filter((b) => b.body !== BILL_CHAMBER);
  if (before.length) (sb.queue ??= []).unshift(...before);
  const roads = Object.keys(s.offers).filter((id) => saleRoad(state, id));
  const b: StateBill = { id: 'purchase', body: BILL_CHAMBER, monthsLeft: SALE_VOTE_MONTHS, support: saleSupport(state), staked: STAKED, roads };
  sb.open.push(b);
  news.push({ kind: 'politics', text: `Maybach lays the purchase bill before the Prussian chamber, ${roads.length > 1 ? `${roads.length} railroads in one act` : `for the ${shortOf(state, roads[0]!)}`}. The Conservatives are for it, the Center and Progress against, and Bismarck lets it be known that he will remember who voted how. The vote is in ${SALE_VOTE_MONTHS} months.` });
}

/** The chamber has voted the money. Roads whose shareholders have agreed go to the state, and so do those the law can reach. Mutates the state. */
export function salePassed(state: RailGameState, b: StateBill, news: RailNews[]): void {
  const s = state.germany?.sale;
  if (!s) return;
  const now = germanNow(state);
  const gone: string[] = [];
  const held: string[] = [];
  const terms: [string, SaleOffer][] = Object.entries(s.offers).filter(([id]) => saleRoad(state, id));
  for (const [id, o] of terms) {
    const forced = lawful(state, id);
    const c = state.companies[id]!;
    const mine = c.controller === PLAYER;
    const yours = blocks(state, id);
    if (yours && o.answer !== 'take' && !forced) {
      s.refused[id] = { pct: o.pct, at: now };
      held.push(id);
      continue;
    }
    const short = shortOf(state, id);
    const pct = Math.round(o.pct * (b.amended ? 1.03 : 1) * 100) / 100;
    s.sold.push({ id, pct, year: state.year, mine: mine || yours });
    delete s.refused[id];
    takeOver(state, id, pct * parOf(c), news, mine || yours ? `${forced && o.answer !== 'take' ? `The state takes the ${short} under the law of 1838` : `The ${short} goes to the Prussian state`}, at ${Math.round(pct * 100)} for each hundred of its shares. Your banker sells the consols for you the same day.` : '');
    if (!mine && !yours) gone.push(short);
  }
  news.push({ kind: 'politics', text: `The purchase bill passes the Prussian chamber.${gone.length ? ` The state takes over the ${listed(gone)}, and royal directorates move into the head offices.` : ''}${held.length ? ` The ${listed(held.map((id) => shortOf(state, id)))} stay${held.length > 1 ? '' : 's'} out, and the state's lines begin to send their traffic another way.` : ''}` });
  s.offers = {};
  delete s.bill;
  delete s.laid;
}

/** One road changes hands. Its work in hand goes with it. Mutates the state. */
function takeOver(state: RailGameState, id: string, price: number, news: RailNews[], text: string): void {
  const g = germanyOf(state);
  delete g.subscribed[id];
  delete g.guarantees[id];
  delete g.taxed[id];
  const quiet = !text;
  const mine = (state.holdings[id] ?? 0) > 0;
  const from = news.length;
  takeForCrown(state, id, BILL_CHAMBER, price, news, text);
  // The act has one notice for all the roads it took. A road you held none of needs no other.
  if (quiet && !mine) news.splice(from);
  for (const p of state.projects) if (p.railroad === id) takeUpWork(p, state.companies[id]!.controller);
}

/** The chamber has thrown the bill out. Mutates the state. */
export function saleBeaten(state: RailGameState, news: RailNews[], lords = false): void {
  const s = state.germany?.sale;
  if (!s) return;
  s.beaten += 1;
  s.offers = {};
  delete s.bill;
  delete s.laid;
  const now = germanNow(state);
  const next = PRUSSIAN_ELECTIONS.find((e) => no([e.year, e.month]) > now);
  s.until = next ? no([next.year, next.month]) + 1 : now + 36;
  news.push({ pop: 'billBeaten', kind: 'politics', text: `${lords ? 'The Prussian chamber passes the purchase bill, and the house of lords throws it out, with your speech against it in every paper' : 'The Prussian chamber throws out the purchase bill'}. ${s.beaten > 1 ? 'Bismarck has now been beaten more than once over railroads, and says that he can wait' : 'Bismarck goes to his estates and lets it be known that he is ill'}. The offers lapse, and ${next ? `nothing more can be done before the voters choose a new chamber in ${next.year}` : 'the matter rests'}. The railroads are private railroads still.` });
}

/** What the fight has come to. The private railroads last if more than half of their miles of 1879 are private still. */
export function saleVerdict(state: RailGameState): { now: number; then: number; lasts: boolean } | null {
  const s = state.germany?.sale;
  if (!s) return null;
  const { priv } = prussianMiles(state);
  return { now: priv, then: s.miles, lasts: priv * 2 > s.miles };
}

/** The month the question is settled, one way or the other: no letters go out after it. */
export const SETTLED = no([1889, 12]);

/** The matter rests. Letters still out lapse, and where the private railroads have lasted the state's lines give up working round them. Mutates the state. */
function rest(state: RailGameState, s: Sale): void {
  s.offers = {};
  delete s.bill;
  delete s.laid;
  delete s.until;
  if (Object.keys(s.refused).length && saleVerdict(state)!.lasts) s.refused = {};
}

/** The purchase, by the month. Mutates the state. */
export function saleMonth(state: RailGameState, news: RailNews[]): void {
  if (!historyOn(state)) return;
  const now = germanNow(state);
  if (now < no(WAVES[0]!.letters)) return;
  const g = germanyOf(state);
  if (now > SETTLED) {
    if (g.sale) rest(state, g.sale);
    return;
  }
  const s = (g.sale ??= { miles: prussianMiles(state).priv, wave: 0, beaten: 0, offers: {}, refused: {}, sold: [] });
  if (s.bill === undefined && (s.until === undefined || now >= s.until)) writeLetters(state, s, news);
  else if (s.bill !== undefined && !s.laid && now >= s.bill) layBill(state, s, news);
  for (const [id, o] of Object.entries(s.offers)) {
    const c = state.companies[id];
    if (!c || c.crown) {
      delete s.offers[id];
      continue;
    }
    if (blocks(state, id) && o.answer !== 'take') continue;
    c.price = Math.max(2, Math.round((c.price + TOWARD * (o.pct * parOf(c) * 0.98 - c.price)) * 8) / 8);
  }
  if (now === SETTLED && !g.done.includes('sale-end')) {
    g.done.push('sale-end');
    const v = saleVerdict(state)!;
    news.push({
      kind: 'politics',
      text: v.lasts
        ? `The year ends with ${v.now.toLocaleString('en-US')} miles of private railroad in Prussia, of the ${v.then.toLocaleString('en-US')} there were ten years ago. Maybach has asked for his pension. The private railroads have lasted, and Germany will go into the new century with them. There is money looking for work, and more doors open to it than there were.`
        : `The year ends with ${v.now.toLocaleString('en-US')} miles of private railroad left in Prussia, of the ${v.then.toLocaleString('en-US')} there were ten years ago. The Prussian state is the greatest railroad company in the world, and the age of the railroad kings is over in Germany.`,
    });
  }
}

// The goals of Germany.

const RHINE = ['cologne', 'dusseldorf', 'duisburg', 'koblenz', 'mainz'];
const RUSSIA = ['eydtkuhnen', 'thorn', 'kattowitz'];

/** An unbroken line of your own from the Rhine to a town on the Russian border, or null. */
export function rhineToRussia(state: RailGameState): { from: string; to: string } | null {
  const { network } = worldOf(state);
  const mine = yourLines(state, network);
  for (const from of RHINE) {
    const seen = new Set([from]);
    const queue = [from];
    for (let here = queue.shift(); here; here = queue.shift()) {
      if (RUSSIA.includes(here)) return { from, to: here };
      for (const e of network.edges.get(here) ?? []) {
        if (!mine.has(e.railroad.id) || seen.has(e.to)) continue;
        seen.add(e.to);
        queue.push(e.to);
      }
    }
  }
  return null;
}

/** Germany's three goals beside the fortune, as they stand, for the Barons page and the summing up. */
export function germanGoals(state: RailGameState): { label: string; value: string; tip: string }[] {
  if (!isGermany(state.scenarioId) || !historyOn(state)) return [];
  const { network } = worldOf(state);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const way = rhineToRussia(state);
  const s = state.germany?.sale;
  const yours = s?.sold.filter((x) => x.mine).sort((a, b) => b.pct - a.pct)[0];
  const best = s?.sold.reduce((a, x) => Math.max(a, x.pct), 0) ?? 0;
  const at = (x: { id: string; pct: number }) => `${Math.round(x.pct * 100)} for the ${shortOf(state, x.id)}`;
  const v = saleVerdict(state);
  const runs = Object.keys(state.companies).some((id) => state.companies[id]!.controller === PLAYER && saleRoad(state, id));
  return [
    { label: 'From the Rhine to the Russian border', value: way ? `Yes, from ${name(way.from)} to ${name(way.to)}` : 'Not yet', tip: `Control an unbroken line of your own roads, and the roads they lease, from a town on the Rhine to ${RUSSIA.map(name).join(', ').replace(/, ([^,]*)$/, ' or $1')}.` },
    { label: 'The best price', value: yours ? (yours.pct >= best ? `Yes, ${at(yours)}` : `No, ${at(yours)}, and another road got ${Math.round(best * 100)}`) : 'You have sold nothing to the state', tip: 'Sell a road of yours to the Prussian state for more, against the par of its shares, than any other road gets.' },
    { label: 'Private railroads forever', value: !v ? 'Not yet tested' : v.lasts ? (runs ? `${state.finished ? 'Yes' : 'So far'}, with ${v.now.toLocaleString('en-US')} private miles, against ${v.then.toLocaleString('en-US')} in 1879` : 'They last, but you run none of them') : `No, ${v.now.toLocaleString('en-US')} of ${v.then.toLocaleString('en-US')} miles are left`, tip: 'Keep more than half of Prussia\'s private miles of 1879 out of the state\'s hands to the end of 1889, and run one of its private railroads yourself when the war comes in August 1914.' },
  ];
}
