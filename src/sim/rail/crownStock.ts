import { BOARD, CROWN, controllerName, PLAYER, publicShares } from './control';
import { isGermany } from './era';
import { germanNow, germanyOf, historyOn } from './germany';
import { coin } from './money';
import { effectiveMood } from './politics';
import { PAR, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { hasLaw, milesInState } from './stateBills';

// The Crown as a shareholder. Prussia took a part of the stock of the roads
// it wanted built and promised the other shareholders three and a half per
// cent, whatever the trains earned. The promise made a weak line easy to
// finance, and it had a price. The Crown votes its shares, holds the road to
// the tariff, and when it has made good the interest three years running it
// may take over the management and run the road itself, for the shareholders'
// account. From 1853 a tax on the private roads' profits bought more of their
// shares every year, until the liberals had the money moved to the budget.

/** What Prussia guaranteed, a year on the face of the shares. */
export const GUARANTEE_RATE = 0.035;
/** The part of a road's stock the Crown takes when it gives its guarantee. */
export const CROWN_PART = 1 / 7;
/** Above this yearly return on the shares, a guaranteed road pays the Crown back a third of the rest. */
export const SHARE_BACK_ABOVE = 0.05;
export const SHARE_BACK = 1 / 3;
/** Years running the Crown makes good the interest before it takes the management. */
export const PATIENCE_YEARS = 3;
/** Years from the grant before the Crown begins to count. */
export const NEW_LINE_YEARS = 3;
/** The most of a road the Crown's fund buys in a year. */
const BUY_MOST = 0.04;
/** Paid over the market for the Crown's shares: when the King needs money, and when he does not. */
export const SELLING_PREMIUM = 0.05;
export const KEEPING_PREMIUM = 0.3;
/** How friendly Berlin must be to grant a guarantee, give back a road, or part with its shares. */
export const GRANT_MOOD = 0.1;
export const RETURN_MOOD = 0.2;
export const PART_MOOD = 0.45;

export interface Guarantee {
  /** What the Crown has paid out on it and not had back. */
  advanced: number;
  /** Years running it has had to pay. */
  calls: number;
  /** Paid out in the year now running. */
  year: number;
  since: number;
}

/** Roads that opened the game, or were founded in it, with the Crown in their stock: its part, and whether it guarantees the rest. */
export const CROWN_OPENING: Readonly<Record<string, { part: number; guarantee: boolean }>> = {
  'cologne-minden': { part: 1 / 7, guarantee: true },
  'lower-silesian': { part: 1 / 7, guarantee: true },
  'upper-silesian': { part: 1 / 7, guarantee: true },
  'bergisch-markisch': { part: 1 / 4, guarantee: false },
  thuringian: { part: 1 / 4, guarantee: true },
  'stargard-posen': { part: 1 / 7, guarantee: true },
  'aachen-dusseldorf': { part: 1 / 7, guarantee: true },
};

/** The roads whose management von der Heydt took over, and when. */
export const CROWN_MANAGED: readonly { railroad: string; at: readonly [number, number]; text: string }[] = [
  { railroad: 'lower-silesian', at: [1850, 1], text: 'The Lower Silesian-Märkisch has not earned its interest for three years, and the state has paid it. Now von der Heydt sends in a royal directorate to run the trains. The shareholders object that he paid the money in order to be able to say so.' },
  { railroad: 'aachen-dusseldorf', at: [1850, 2], text: 'The Aachen-Düsseldorf cannot find the money to finish its line, and hands the management of it to a royal directorate at Aachen.' },
  { railroad: 'bergisch-markisch', at: [1850, 9], text: 'The Bergisch-Märkisch asked Berlin for one more loan. Berlin has given it, on condition that the King\'s officials run the railroad. A royal directorate opens its office in Elberfeld, von der Heydt\'s own town.' },
  { railroad: 'stargard-posen', at: [1851, 7], text: 'The Stargard-Posen passes under the management of the Eastern Railway\'s royal directorate. It never earned what the state had promised for it.' },
  { railroad: 'upper-silesian', at: [1857, 1], text: 'Von der Heydt has the richest railroad in the east. The Upper Silesian gives its management to a royal directorate at Breslau, and the first thing the directorate does is cut the rate on coal.' },
  { railroad: 'wilhelmsbahn', at: [1857, 7], text: 'The Wilhelm Railway went into debt building branches to coal that was not there. A royal directorate takes it over at Ratibor.' },
  { railroad: 'halle-sorau', at: [1877, 1], text: 'The shareholders of the Halle-Sorau have had enough of founders. They hand the running of the road to the state from New Year\'s Day, and a royal directorate moves into Dr. Strousberg\'s old offices.' },
  { railroad: 'berlin-dresden', at: [1877, 10], text: 'The Berlin-Dresden needs a loan, and Prussia gives it one in return for the management. Dresden finds a Prussian directorate in charge of a line that ends in Saxony, and goes to law about it.' },
];

/** The governments' own share of a Prussian road's miles, 0 to 1. */
export function prussianShare(state: RailGameState, id: string): number {
  const all = (worldOf(state).network.railroads.get(id)?.segments ?? []).reduce((n, s) => n + s.miles, 0);
  return all > 0 ? milesInState(state, id, 'Prussia') / all : 0;
}

/** Shares the Crown of Prussia holds in a private road. */
export const crownShares = (state: Pick<RailGameState, 'companies'>, id: string): number => (state.companies[id]?.crown ? 0 : state.companies[id]?.stakes[CROWN] ?? 0);

/** Put the Crown's block into a road's books as it opens the game or is founded. Mutates the state. */
export function seatCrown(state: RailGameState, id: string): void {
  const c = state.companies[id];
  const opening = CROWN_OPENING[id];
  if (!c || c.crown || !opening) return;
  c.stakes[CROWN] = Math.round(c.shares * opening.part);
  if (opening.guarantee) guarantee(state, id);
}

function guarantee(state: RailGameState, id: string): void {
  state.companies[id]!.guaranteed = GUARANTEE_RATE;
  germanyOf(state).guarantees[id] = { advanced: 0, calls: 0, year: 0, since: state.year };
}

/** What a guaranteed share must be paid for a half-year, in thalers, once the road runs trains. */
export function guaranteedHalf(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c?.guaranteed || c.crown || c.receivership > 0 || !worldOf(state).network.railroads.get(id)?.segments.length) return 0;
  return (PAR * c.guaranteed) / 2 / (c.split ?? 1);
}

/** The Crown makes a poor half-year's dividend up to what it promised. Returns the dividend paid. Mutates the state. */
export function makeGood(state: RailGameState, id: string, dividend: number): number {
  const floor = guaranteedHalf(state, id);
  if (dividend >= floor) return dividend;
  const g = germanyOf(state).guarantees[id];
  if (!g) return dividend;
  const paid = Math.round((floor - dividend) * state.companies[id]!.shares);
  state.companies[id]!.treasury += paid;
  g.advanced += paid;
  g.year += paid;
  return floor;
}

/** The Crown's side at a meeting of a road you run: with you if Berlin likes you, against you if it does not. */
export function crownBacks(state: RailGameState): boolean {
  return effectiveMood(state, 'Prussia') >= 0;
}

/** When you stand against a sitting management, how friendly Berlin must be before the Crown votes for you. */
const CROWN_SWING = 0.25;

export function crownPrefersYou(state: RailGameState): boolean {
  return effectiveMood(state, 'Prussia') >= CROWN_SWING;
}

/**
 * The railroad tax of May 30, 1853, on a year's profit: a fortieth of it up
 * to four per cent on the shares, a twentieth of the next per cent, a tenth
 * of the next, and a fifth of everything over six.
 */
export function railroadTax(profit: number, capital: number): number {
  if (profit <= 0 || capital <= 0) return 0;
  const slice = (from: number, to: number) => Math.max(0, Math.min(profit, capital * to) - capital * from);
  return Math.round(slice(0, 0.04) / 40 + slice(0.04, 0.05) / 20 + slice(0.05, 0.06) / 10 + Math.max(0, profit - capital * 0.06) / 5);
}

const lastYear = (state: RailGameState, id: string) => state.companies[id]!.results.slice(-12).reduce((n, r) => n + r.net, 0);
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const capitalOf = (state: RailGameState, id: string) => (state.companies[id]!.shares * PAR) / (state.companies[id]!.split ?? 1);

/** January: the year's guarantees are reckoned, the tax falls due, and the Crown's fund goes to the Exchange. Mutates the state. */
function yearly(state: RailGameState, news: RailNews[]): void {
  const g = germanyOf(state);
  for (const [id, x] of Object.entries(g.guarantees)) {
    const c = state.companies[id];
    if (!c || c.crown) {
      delete g.guarantees[id];
      continue;
    }
    const mine = c.controller === PLAYER;
    if (x.year > 0) {
      // The first years of a new line are not held against it.
      if (state.year - x.since > NEW_LINE_YEARS) x.calls += 1;
      if (mine) news.push({ kind: 'politics', railroad: id, text: `The Crown paid ${coin(x.year)} last year to keep the ${shortOf(state, id)}'s dividend at three and a half per cent. ${x.calls === 0 ? 'It does not count the first years of a new line.' : x.calls >= PATIENCE_YEARS ? 'That is the third year running.' : x.calls === PATIENCE_YEARS - 1 ? 'That is two years running. After a third, the ministry may put its own men in to run the road.' : 'Three such years running, and the ministry may put its own men in to run the road.'}` });
      // With history kept, the other roads go under management on their own dates.
      if (x.calls >= PATIENCE_YEARS && !c.managed && (mine || !historyOn(state))) manage(state, id, news);
    } else {
      x.calls = 0;
      const over = lastYear(state, id) - capitalOf(state, id) * SHARE_BACK_ABOVE;
      if (over > 0) {
        // A road without the guarantee owes only what the Crown laid out while it ran the trains.
        const back = Math.min(Math.round(over * SHARE_BACK), c.guaranteed ? Infinity : x.advanced);
        c.treasury -= back;
        x.advanced = Math.max(0, x.advanced - back);
        if (mine && back > 0) news.push({ kind: 'politics', railroad: id, text: `The ${shortOf(state, id)} earned more than five per cent on its shares, and pays the Crown a third of the rest, ${coin(back)}.` });
      }
    }
    x.year = 0;
  }
  if (!hasLaw(state, 'Prussia', 'railTax')) return;
  g.taxed = {};
  let raised = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.crown || c.receivership > 0) continue;
    const tax = Math.round(railroadTax(lastYear(state, id), capitalOf(state, id)) * prussianShare(state, id));
    if (tax <= 0) continue;
    c.treasury -= tax;
    g.taxed[id] = tax;
    raised += tax;
    if (c.controller === PLAYER) news.push({ kind: 'politics', railroad: id, text: `The ${shortOf(state, id)} pays ${coin(tax)} in railroad tax on last year's profit.` });
  }
  if (raised <= 0) return;
  if (hasLaw(state, 'Prussia', 'taxToBudget')) {
    g.fund = 0;
    return;
  }
  g.fund += raised;
  buyShares(state, news, raised);
}

/** The Crown's fund buys the taxed roads' shares, each in the measure of what it paid. Mutates the state. */
function buyShares(state: RailGameState, news: RailNews[], raised: number): void {
  const g = germanyOf(state);
  const paid = Object.values(g.taxed).reduce((a, b) => a + b, 0);
  const pot = g.fund;
  let all = 0;
  let most: { id: string; n: number } | undefined;
  for (const [id, tax] of Object.entries(g.taxed)) {
    const c = state.companies[id]!;
    const n = Math.floor(Math.min((pot * tax) / paid / Math.max(1, c.price), c.shares * BUY_MOST, publicShares(state, id) * 0.5));
    if (n < 1) continue;
    const cost = Math.round(n * c.price);
    c.stakes[CROWN] = (c.stakes[CROWN] ?? 0) + n;
    g.fund -= cost;
    all += n;
    if (!most || n > most.n) most = { id, n };
    // A buyer who comes back every January keeps a price up.
    c.price = Math.round(c.price * (1 + Math.min(0.03, n / c.shares)) * 8) / 8;
    if (c.controller === PLAYER) news.push({ kind: 'control', railroad: id, text: `The Crown spends the railroad tax on ${n.toLocaleString('en-US')} shares of the ${shortOf(state, id)}, and now holds ${Math.round((c.stakes[CROWN]! / c.shares) * 100)}% of your road.` });
  }
  if (all > 0) news.push({ kind: 'politics', text: `Prussia's railroads pay ${coin(raised)} in tax for last year, and the Crown buys ${all.toLocaleString('en-US')} of their own shares with it, most of them in the ${shortOf(state, most!.id)}.` });
}

/** The King's men take over the running of a road for its shareholders' account. Mutates the state. */
export function manage(state: RailGameState, id: string, news: RailNews[], text?: string): void {
  const c = state.companies[id]!;
  if (c.managed || c.crown) return;
  const mine = c.controller === PLAYER;
  const was = c.controller;
  c.managed = 'Prussia';
  c.controller = CROWN;
  c.challenge = false;
  c.canvassed = false;
  c.maintenance = 'normal';
  // The old directors sit on as the shareholders' committee, with a vote and nothing to vote on.
  if (was !== BOARD && was !== PLAYER && was !== CROWN && !(BOARD in c.stakes)) c.stakes[BOARD] = 0;
  for (const [k, r] of Object.entries(state.raids)) if (r.target === id) delete state.raids[k];
  germanyOf(state).coal[id] ??= germanNow(state);
  news.push({
    kind: 'control', railroad: id, ...(mine ? { pop: 'crownRuns' as const } : {}),
    text: text ?? `The Crown has made good the ${shortOf(state, id)}'s interest three years running, and takes over the management from ${mine ? 'you' : controllerName(worldOf(state).scenario, was)}. A royal directorate runs the trains. The shareholders keep their shares and their dividend.`,
  });
}

/** The state stands behind a road while its own men run it, and writes down what it lays out. Mutates the state. */
function carryManaged(state: RailGameState): void {
  const g = germanyOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.managed || c.receivership > 0 || c.treasury >= 0) continue;
    const x = (g.guarantees[id] ??= { advanced: 0, calls: 0, year: 0, since: state.year });
    x.advanced += -c.treasury;
    c.treasury = 0;
    c.distress = false;
  }
}

// What you can ask of the Crown.

export type CrownAsk = 'guarantee' | 'shares' | 'management';

/** What the Crown asks a share for its block: a little over the market when it needs money, a good deal more when it does not. */
export function crownPrice(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  return Math.round(Math.max(c.price * (1 + (crownSelling(state) ? SELLING_PREMIUM : KEEPING_PREMIUM)), crownSelling(state) ? 0 : PAR / (c.split ?? 1)) * 8) / 8;
}

/** Whether the King is raising money on his railroad shares, as he was from the summer of 1865 until the war. */
export const crownSelling = (state: RailGameState): boolean => historyOn(state) && germanNow(state) >= 1865 * 12 + 6 && germanNow(state) <= 1866 * 12 + 5;

/** New shares the Crown takes for its guarantee, at par. */
export function guaranteeShares(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  return Math.max(0, Math.round((c.shares * CROWN_PART - (c.stakes[CROWN] ?? 0)) / (1 - CROWN_PART)));
}

export function crownAskProblem(state: RailGameState, id: string, ask: CrownAsk): string | null {
  const c = state.companies[id];
  if (!isGermany(state.scenarioId) || !c || c.crown) return 'There is nothing to ask.';
  if (state.finished) return 'The game is over.';
  if (state.legal?.warrants.some((w) => w.state === 'Prussia')) return 'There is a warrant for your arrest in Prussia.';
  const mood = effectiveMood(state, 'Prussia');
  if (ask === 'guarantee') {
    if (c.controller !== PLAYER) return 'You do not run this road.';
    if (c.guaranteed) return 'The Crown guarantees it already.';
    if (c.receivership > 0) return 'The Crown will not back a road in a receiver\'s hands.';
    if (prussianShare(state, id) < 0.5 && worldOf(state).network.railroads.get(id)?.segments.length) return 'Most of the road lies outside Prussia.';
    if (hasLaw(state, 'Prussia', 'taxToBudget')) return 'The chamber gives no more guarantees. The money goes to the state\'s own lines.';
    if (mood < GRANT_MOOD) return 'Berlin is not friendly enough to you.';
    return null;
  }
  if (ask === 'shares') {
    const n = crownShares(state, id);
    if (n <= 0) return 'The Crown holds none of its shares.';
    if (c.managed) return 'The Crown will not sell a road that it runs.';
    if (!crownSelling(state) && mood < PART_MOOD) return 'The Crown is not selling, and you have not friends enough in Berlin to change its mind.';
    if (state.cash < n * crownPrice(state, id)) return 'You do not have the cash.';
    return null;
  }
  if (!c.managed) return 'The Crown does not run it.';
  if ((state.holdings[id] ?? 0) <= (c.shares - (c.stakes[CROWN] ?? 0)) / 2) return 'You need more than half the shares the Crown does not hold.';
  if (mood < RETURN_MOOD) return 'Berlin is not friendly enough to you.';
  if (state.cash < returnPrice(state, id)) return 'You do not have the cash.';
  return null;
}

/** What it takes to have a road's management back: all the Crown has paid out on it. */
export const returnPrice = (state: RailGameState, id: string): number => germanyOf(state).guarantees[id]?.advanced ?? 0;

/** Ask it, and get it. The caller checks crownAskProblem. Mutates the state. */
export function askCrown(state: RailGameState, id: string, ask: CrownAsk, news: RailNews[]): void {
  const c = state.companies[id]!;
  const g = germanyOf(state);
  const short = shortOf(state, id);
  if (ask === 'guarantee') {
    const n = guaranteeShares(state, id);
    const face = Math.round((n * PAR) / (c.split ?? 1));
    c.shares += n;
    c.stakes[CROWN] = (c.stakes[CROWN] ?? 0) + n;
    c.treasury += face;
    guarantee(state, id);
    news.push({ kind: 'politics', railroad: id, text: `The Crown guarantees three and a half per cent on every share of the ${short}${n > 0 ? `, and takes ${n.toLocaleString('en-US')} new shares at par, which puts ${coin(face)} in the treasury` : ''}. It will vote its shares, and hold the road to the tariff.` });
    return;
  }
  if (ask === 'shares') {
    const n = crownShares(state, id);
    const cost = Math.round(n * crownPrice(state, id));
    state.cash -= cost;
    state.holdings[id] = (state.holdings[id] ?? 0) + n;
    recordDeal(state, { side: 'buy', id, qty: n, amount: cost });
    delete c.stakes[CROWN];
    delete c.guaranteed;
    delete g.guarantees[id];
    news.push({ kind: 'control', railroad: id, text: `You buy the Crown out of the ${short}. Its ${n.toLocaleString('en-US')} shares cost you ${coin(cost)}, and its guarantee goes with them.` });
    return;
  }
  const cost = returnPrice(state, id);
  state.cash -= cost;
  delete c.managed;
  c.controller = PLAYER;
  const x = g.guarantees[id];
  if (x) Object.assign(x, { advanced: 0, calls: 0, year: 0 });
  news.push({ kind: 'control', railroad: id, text: `The royal directorate hands the ${short} back to its shareholders, and they give you the chair.${cost > 0 ? ` You have paid the Crown the ${coin(cost)} it laid out on the road.` : ''}` });
}

/** The Crown's month as a shareholder. Mutates the state. */
export function crownStockMonth(state: RailGameState, news: RailNews[]): void {
  const g = germanyOf(state);
  if (historyOn(state)) {
    for (const m of CROWN_MANAGED) {
      const k = `run-${m.railroad}`;
      if (g.done.includes(k) || m.at[0] * 12 + m.at[1] - 1 > germanNow(state)) continue;
      g.done.push(k);
      const c = state.companies[m.railroad];
      // A road of yours is left to you for as long as it earns its interest.
      if (c && !c.crown && c.controller !== PLAYER && c.receivership === 0) manage(state, m.railroad, news, m.text);
    }
  }
  carryManaged(state);
  if (state.month === 1) yearly(state, news);
}
