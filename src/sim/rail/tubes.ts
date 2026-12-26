import { PLAYER } from './control';
import { calendarNow, datedBooks, historyOn, monthAt, onPaper } from './datedHistory';
import { isInterest } from './era';
import { interestOf } from './interest';
import { terminiAt } from './london';
import { coin } from './money';
import type { Network } from './network';
import { buildPrice } from './prices';
import { openingRate, PAR, PAYOUT, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { BRITISH_CALENDAR } from './scenarios/britishCalendar';
import { inLondon, isElectric, londonTraffic, type LondonPower } from './underground';

// London goes electric. The first tubes are worked by electricity because a
// steam engine would kill everybody in them, and once people have ridden in
// one they do not care to go down among the smoke. The old companies must
// change or empty. The money for it is American. Mr. Yerkes, who made and
// lost a name in the streetcars of Chicago, buys up three sets of Acts that
// nobody had the money to use, unless you buy them first. Then the motor
// omnibus comes, and takes back a good part of what they had won.

export interface TubeBooks {
  /** Companies that have done away with steam under London. */
  electric?: string[];
  works?: Record<string, { cost: number; spent: number; due: number }>;
  /** The three Acts, when you bought them. */
  acts?: 'yours';
  /** The company that owns the London General Omnibus Company. */
  buses?: string;
}

const UNDERGROUND = 'underground-electric';
export const TUBE_ACTS = ['Baker Street and Waterloo', 'Brompton and Piccadilly Circus', 'Charing Cross, Euston and Hampstead'] as const;
/** What the Acts went for in life: £100,000 for the Hampstead's in September 1900, and £360,000 for the Baker Street's in March 1902. */
export const ACTS_PRICE = 560_000;
export const ACTS_FROM = monthAt(1900, 9);
export const FLOATED = monthAt(1902, 4);
/** Your part of the company when it is floated, and its shares. */
export const YOUR_PART = 0.3;

/** When the old companies did it in life. */
const CONVERTED: readonly { road: string; at: number; text: string }[] = [
  { road: 'metropolitan', at: monthAt(1905, 7), text: 'The Metropolitan is electric. Forty years of smoke have been washed off the tiles at Baker Street, and it turns out that they were white.' },
  { road: 'district', at: monthAt(1905, 8), text: 'Mr. Yerkes has taken the last steam engine off the District\'s circle. The new trains are American, with sliding doors that close by themselves. The doors have had to be stopped from doing it.' },
];
/** The question is put to you once the Twopenny Tube is open. */
export const ELECTRIC_ASKED = monthAt(1900, 9);
/** From this year it can be done at all. */
const ELECTRIC_FROM = 1893;
export const ELECTRIC_MONTHS = 24;
const ELECTRIC_MILE = 90_000;
const POWER_HOUSE = 300_000;
const ELECTRIC_BORROWED = 0.7;
const ELECTRIC_RATE = 0.045;

/** The omnibuses: from when the General would sell, what it wants, and what it leaves in a year. */
export const BUSES_FROM = monthAt(1911, 7);
const BUSES_SOLD = monthAt(1912, 2);
export const BUSES_PRICE = 2_600_000;
export const BUSES_LEAVE = 240_000;
/** The part of London's riders a company needs before the General will talk to it. */
export const BUSES_SHARE = 0.25;

const books = (state: RailGameState): TubeBooks => (interestOf(state).tubes ??= {});
export const tubesOf = (state: Pick<RailGameState, 'interest'>): TubeBooks => state.interest?.tubes ?? {};
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const yours = (state: RailGameState, id: string) => state.companies[id]?.controller === PLAYER;
const heirOf = (state: RailGameState, id: string) => { let road = id; for (let i = 0; i < 10 && state.merged?.[road]; i++) road = state.merged[road]!; return road; };

/** Who has electricity and who has the omnibuses, for the reckoning of who rides where. */
export function londonPower(state: Pick<RailGameState, 'interest'>): LondonPower {
  const g = tubesOf(state);
  return { ...(g.electric?.length ? { electric: g.electric } : {}), ...(g.buses ? { buses: g.buses } : {}) };
}

// --- Steam and electricity --------------------------------------------------

/** The miles under London that a company still works by steam. */
export function steamMiles(state: RailGameState, network: Network, road: string): number {
  const power = londonPower(state);
  return (network.railroads.get(road)?.segments ?? []).filter((s) => inLondon(s) && !isElectric(road, s, power)).reduce((n, s) => n + s.miles, 0);
}

export function electricCost(state: RailGameState, road: string): number {
  const miles = steamMiles(state, worldOf(state).network, road);
  return miles ? Math.round(((miles * ELECTRIC_MILE + POWER_HOUSE) * buildPrice(state)) / 10_000) * 10_000 : 0;
}

/** What electricity would add to a road's fares in a year, at today's trade. */
export function electricGain(state: RailGameState, road: string): number {
  const { network } = worldOf(state);
  const power = londonPower(state);
  const sum = (p: LondonPower) => Object.values(londonTraffic(network, state.year, terminiAt(state), p).fares[road] ?? {}).reduce((n, x) => n + x, 0);
  const now = sum(power);
  return sum({ ...power, electric: [...(power.electric ?? []), road] }) - now;
}

export function electricProblem(state: RailGameState, road: string, borrow = false): string | null {
  const c = state.companies[road];
  if (!isInterest(state.scenarioId) || state.finished || !c || c.controller !== PLAYER) return 'You do not run this company.';
  if (tubesOf(state).works?.[road]) return 'The men are at it now.';
  if (!electricCost(state, road)) return 'It has no steam under London.';
  if (calendarNow(state) / 12 < ELECTRIC_FROM) return 'Nobody has a motor that could pull the trains.';
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  const cost = electricCost(state, road);
  if (borrow) return c.bonds + cost * ELECTRIC_BORROWED > c.shares * PAR * 2 ? 'Nobody will lend it any more.' : null;
  const first = Math.ceil(cost / ELECTRIC_MONTHS) * 3;
  return c.treasury < first ? `There must be ${coin(first)} in the treasury to begin.` : null;
}

/** Do away with steam, out of the treasury or for the most part on debentures. The caller checks electricProblem. Mutates the state. */
export function electrify(state: RailGameState, road: string, borrow: boolean, news: RailNews[]): void {
  const g = books(state);
  const cost = electricCost(state, road);
  const c = state.companies[road]!;
  if (borrow) {
    const face = Math.round((cost * ELECTRIC_BORROWED) / 1000) * 1000;
    c.bonds += face;
    c.bondInterest += face * ELECTRIC_RATE;
    c.treasury += face;
  }
  g.works = { ...g.works, [road]: { cost, spent: 0, due: calendarNow(state) + ELECTRIC_MONTHS } };
  news.push({ kind: 'building', railroad: road, text: `Your ${shortOf(state, road)} will do away with steam under London, for ${coin(cost)}. The question of which kind of electricity went to a judge, who had to be shown one of each.` });
}

function electricMonth(state: RailGameState, g: TubeBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  if (now / 12 < ELECTRIC_FROM) return;
  const done = interestOf(state).done;
  if (historyOn(state)) for (const x of CONVERTED) {
    const k = `electric-${x.road}`;
    if (now < x.at || done.includes(k)) continue;
    done.push(k);
    const road = heirOf(state, x.road);
    const c = state.companies[road];
    if (!c || c.controller === PLAYER || g.electric?.includes(road)) continue;
    const cost = electricCost(state, road);
    if (!cost) continue;
    c.bonds += cost;
    c.bondInterest += cost * ELECTRIC_RATE;
    c.invested += cost;
    g.electric = [...(g.electric ?? []), road];
    news.push({ kind: 'building', railroad: road, text: x.text });
  }
  for (const [id, w] of Object.entries(g.works ?? {})) {
    const c = state.companies[id];
    if (!c) { delete g.works![id]; continue; }
    if (c.receivership > 0) { w.due += 1; continue; }
    const bill = Math.min(w.cost - w.spent, Math.ceil((w.cost - w.spent) / Math.max(1, w.due - now)));
    if (c.treasury < bill) {
      w.due += 1;
      if (yours(state, id)) news.push({ kind: 'building', railroad: id, text: `The electricians have gone home from the ${shortOf(state, id)} until somebody finds ${coin(bill)}.` });
      continue;
    }
    c.treasury -= bill;
    c.invested += bill;
    w.spent += bill;
    if (w.spent < w.cost) continue;
    delete g.works![id];
    g.electric = [...(g.electric ?? []), id];
    if (yours(state, id)) news.push({ pop: 'opened', kind: 'building', railroad: id, text: `The last steam engine has come out of your ${shortOf(state, id)}'s tunnels, and the first electric train has gone in. The passengers can see one another for the first time. Several have remarked on it.` });
  }
  if (g.works && !Object.keys(g.works).length) delete g.works;
  if (g.electric) g.electric = g.electric.filter((id) => state.companies[id]);
  if (g.electric && !g.electric.length) delete g.electric;
  if (now < ELECTRIC_ASKED || !historyOn(state)) return;
  for (const id of Object.keys(state.companies)) {
    const k = `electric-asked-${id}`;
    if (!yours(state, id) || done.includes(k) || g.works?.[id] || !electricCost(state, id)) continue;
    done.push(k);
    news.push({ pop: 'electric', kind: 'building', railroad: id, text: `The Central London is carrying a hundred thousand people a day at twopence, in clean carriages, with a light to read by. Your ${shortOf(state, id)} still has steam engines in its tunnels. The chemist at Gower Street is doing well out of a mixture for passengers who have come up unable to breathe.` });
  }
}

// --- Three Acts and Mr. Yerkes ----------------------------------------------

/** Whether the three Acts are for sale. */
export function actsOpen(state: RailGameState): boolean {
  const now = calendarNow(state);
  return isInterest(state.scenarioId) && historyOn(state) && !state.finished && now >= ACTS_FROM && now < FLOATED && !tubesOf(state).acts && !interestOf(state).done.includes(UNDERGROUND);
}

export function actsProblem(state: RailGameState): string | null {
  if (!actsOpen(state)) return 'They are not for sale.';
  return state.cash < ACTS_PRICE ? 'You do not have the cash.' : null;
}

/** Buy the Acts before Mr. Yerkes does. The caller checks actsProblem. Mutates the state. */
export function buyActs(state: RailGameState, news: RailNews[]): void {
  state.cash -= ACTS_PRICE;
  books(state).acts = 'yours';
  news.push({ kind: 'building', text: `You have the Acts of three tubes for ${coin(ACTS_PRICE)}. Mr. Yerkes of Chicago had come over to see about them, and has been driven up to Hampstead Heath to look at the view he will not be digging under. Messrs. Speyer will bring out a company for you in the spring of 1902.` });
}

/** The company that would have been Mr. Yerkes's, with you at the head of it. Mutates the state. */
export function floatYours(state: RailGameState, news: RailNews[]): void {
  const done = interestOf(state).done;
  if (tubesOf(state).acts !== 'yours' || calendarNow(state) < FLOATED || done.includes(UNDERGROUND)) return;
  done.push(UNDERGROUND);
  if (state.companies[UNDERGROUND]) return;
  const f = BRITISH_CALENDAR.foundings.find((x) => x.id === UNDERGROUND)!;
  const shares = Math.round(f.stock / PAR);
  const each = PAR * BRITISH_CALENDAR.paidDown;
  const mine = Math.min(Math.round(shares * YOUR_PART), Math.max(0, Math.floor(state.cash / each)));
  const name = state.player?.name ?? 'You';
  state.founded.push({ id: f.id, name: f.name, short: f.short, gauge: 'standard', chartered: state.year, control: `${name} and Speyer Brothers`, stock: f.stock, bonds: 0, insiders: YOUR_PART, condition: 1, segments: [], blurb: 'Three tubes that had their Acts and no money, until you bought them, with a power station at Chelsea big enough for all of them.' });
  state.companies[f.id] = {
    shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [], rateIndex: openingRate(state), topFlows: [], controller: PLAYER, stakes: {},
    condition: 1, maintenance: 'normal', payout: PAYOUT, meetingMonth: ((state.month + 5) % 12) + 1, challenge: false, canvassed: false, treasury: Math.round(f.stock * BRITISH_CALENDAR.paidDown),
    bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0,
  };
  onPaper(state, f.id, f.stock);
  if (mine > 0) {
    state.cash -= mine * each;
    state.holdings[f.id] = mine;
    recordDeal(state, { side: 'buy', id: f.id, qty: mine, amount: mine * each });
  }
  news.push({ pop: 'tubes', kind: 'building', railroad: f.id, text: `The Underground Electric Railways Company of London is out, with five millions of capital and you in the chair. You have ${mine.toLocaleString('en-US')} of its shares, with ${coin(each)} paid on each and the rest to be called for as you dig. The Acts are for lines from Baker Street to the Elephant, from South Kensington to Finsbury Park, and from Charing Cross to Golders Green and Highgate. Where you dig is up to you.` });
}

function actsMonth(state: RailGameState, news: RailNews[]): void {
  const done = interestOf(state).done;
  if (!actsOpen(state) || done.includes('tube-acts')) return;
  done.push('tube-acts');
  if (state.cash < ACTS_PRICE / 2) return;
  news.push({ pop: 'tubes', kind: 'building', text: `Three companies have Acts to dig tubes under London, and not one of them has a shilling. The ${TUBE_ACTS[2]} would take ${coin(100_000)} for its Act, and be glad of it. The ${TUBE_ACTS[0]} has begun to dig, and the promoter who was paying for it has just failed. All three could be had for ${coin(ACTS_PRICE)}. A Mr. Yerkes, lately of Chicago, is staying at the Hotel Cecil and has asked to be shown a map.` });
}

// --- The omnibuses ----------------------------------------------------------

/** A company's part of all the journeys under London. */
export function londonShare(state: RailGameState, road: string): number {
  const t = londonTraffic(worldOf(state).network, state.year, terminiAt(state), londonPower(state));
  const all = Object.values(t.riders).reduce((n, x) => n + x, 0);
  return all > 0 ? (t.riders[road] ?? 0) / all : 0;
}

export function busesProblem(state: RailGameState, road: string): string | null {
  const c = state.companies[road];
  if (!isInterest(state.scenarioId) || state.finished || !c || c.controller !== PLAYER) return 'You do not run this company.';
  if (tubesOf(state).buses) return 'The General belongs to somebody already.';
  if (calendarNow(state) < BUSES_FROM) return 'The General will not talk about it.';
  if (londonShare(state, road) < BUSES_SHARE) return `The General will talk to nobody with less than ${Math.round(BUSES_SHARE * 100)}% of London's riders.`;
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  return c.treasury < BUSES_PRICE ? 'There is not enough in the treasury.' : null;
}

/** Buy the omnibuses. The caller checks busesProblem. Mutates the state. */
export function buyBuses(state: RailGameState, road: string, news: RailNews[]): void {
  const c = state.companies[road]!;
  c.treasury -= BUSES_PRICE;
  c.invested += BUSES_PRICE;
  books(state).buses = road;
  news.push({ kind: 'building', railroad: road, text: `Your ${shortOf(state, road)} has bought the London General Omnibus Company, and two thousand red motor buses with it, for ${coin(BUSES_PRICE)}. They will be sent to meet the trains now and not to race them. The shareholders have worked out that it is the buses that make the money.` });
}

function busesMonth(state: RailGameState, g: TubeBooks, news: RailNews[]): void {
  if (g.buses) {
    g.buses = heirOf(state, g.buses);
    if (!state.companies[g.buses]) delete g.buses;
  }
  const done = interestOf(state).done;
  const now = calendarNow(state);
  if (!historyOn(state) || now < BUSES_FROM) return;
  if (!done.includes('buses-asked')) {
    done.push('buses-asked');
    const road = Object.keys(state.companies).filter((id) => yours(state, id)).sort((a, b) => londonShare(state, b) - londonShare(state, a))[0];
    if (road && !g.buses && londonShare(state, road) >= BUSES_SHARE) news.push({ pop: 'buses', kind: 'building', railroad: road, text: `There is not a horse left in the London General Omnibus Company. It has two thousand motor buses, it has beaten every rival in the street, and this year it will pay eighteen percent. They stop where they like and cost a penny, and a good many of the people on them used to be on your ${shortOf(state, road)}. Its directors would sell, for ${coin(BUSES_PRICE)}.` });
  }
  if (now < BUSES_SOLD || done.includes('buses-sold')) return;
  done.push('buses-sold');
  const c = state.companies[UNDERGROUND];
  if (g.buses || !c || c.controller === PLAYER || c.receivership > 0) return;
  c.bonds += BUSES_PRICE;
  c.bondInterest += BUSES_PRICE * ELECTRIC_RATE;
  c.invested += BUSES_PRICE;
  g.buses = UNDERGROUND;
  news.push({ kind: 'building', railroad: UNDERGROUND, text: 'The Underground has bought the London General Omnibus Company, buses and all. Mr. Stanley, its manager, is thirty-seven, and has understood that a tube cannot beat a bus but can be fed by one. The one pays eighteen percent and the other pays nothing, and they are to share.' });
}

/** What Mr. Yerkes borrowed on his notes, over and above the shares, and when the power house was done. It was seven millions in life, with the District's part. */
const NOTES = 4_000_000;
const NOTES_RATE = 0.05;
const CHELSEA_LIT = monthAt(1905, 2);

/** The tubes are paid for with shares. The power house and the trains are paid for with notes, and that is why the shares get nothing. A good deal of it went in commissions, so it is not counted as money laid out. */
function notesMonth(state: RailGameState, news: RailNews[]): void {
  const done = interestOf(state).done;
  if (calendarNow(state) < CHELSEA_LIT || done.includes('underground-notes')) return;
  const c = state.companies[UNDERGROUND];
  if (!c) return;
  done.push('underground-notes');
  if (c.controller === PLAYER || c.receivership > 0) return;
  c.bonds += NOTES;
  c.bondInterest += NOTES * NOTES_RATE;
  news.push({ kind: 'building', railroad: UNDERGROUND, text: 'The power house at Chelsea is lit, the largest in the world, with four chimneys that can be seen from Richmond. It was paid for with five percent notes, secured upon the profits of the Underground. There are to be some when the tubes are open.' });
}

/** What the omnibuses leave the company that has them in a year. */
export const busDues = (state: Pick<RailGameState, 'interest'>): Record<string, number> => {
  const road = tubesOf(state).buses;
  return road ? { [road]: BUSES_LEAVE } : {};
};

/** A month of London's electric years. Mutates the state. */
export function tubesMonth(state: RailGameState, news: RailNews[]): void {
  if (calendarNow(state) / 12 < ELECTRIC_FROM || !datedBooks(state)) return;
  const g = books(state);
  electricMonth(state, g, news);
  busesMonth(state, g, news);
  if (!historyOn(state)) return;
  actsMonth(state, news);
  notesMonth(state, news);
}
