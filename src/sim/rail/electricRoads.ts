import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isJapan } from './era';
import { suburbs } from './kantoQuake';
import { populationNow } from './growth';
import { coin } from './money';
import { citiesServed, routeMiles, type Network } from './network';
import type { RevenueSource } from './operations';
import { buildPrice, priced } from './prices';
import { HISTORIC_WIRES } from './scenarios/japaneseElectric';
import { noSteel, warSite } from './warControls';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Electric roads. A light car every few minutes that stops where people live
// is a different business from a train every hour. It lives on fares and not
// on freight, and on a great city at one end of it. The law says that nobody
// may build a railroad beside the state's, and an electric road is a streetcar
// under another law, so it may. It may use the wide gauge too.
//
// What makes one pay is what stands beside it. Mr. Kobayashi had a line from
// Osaka to some vegetable fields. He sold the fields as houses on ten years'
// credit, put a bath and an opera at the far end and a store at the near one,
// and carried everybody both ways. Any road with wires can do the same: a
// power house for the towns, houses, a resort, a ball ground, and a store in
// the terminus. The money is the road's, and what they bring is booked with
// its local business. From the earthquake of 1923 the people of Tokyo move out
// along these roads, and from 1925 a road may go in under the streets to fetch
// them.

export type SiteKind = 'power' | 'houses' | 'resort' | 'ground' | 'store' | 'subway';

export interface LineSite {
  id: number;
  kind: SiteKind;
  city: string;
  cost: number;
  /** Months until it opens. */
  building: number;
  opened?: number;
  /** A resort's theater, with a company of girls. */
  opera?: boolean;
  /** Months of the houses' installments still to come, and what they come to in all. */
  left?: number;
  price?: number;
  /** The price level it was built at. What it brings in rises with the rest. */
  level?: number;
  /** What it brought last month, and since it opened. */
  last: number;
  paid: number;
}

export interface ElectricRoad {
  /** Miles with wires over them, and what is paid toward the next. */
  wired: number;
  spent: number;
  /** The month the first cars ran. */
  live?: number;
  /** The wires wait for money. */
  short?: boolean;
  /** What the things along the line add to local receipts, against the fares without them. */
  lift?: number;
  sites?: LineSite[];
  next?: number;
}

/** Cars ran on wires between Tokyo and Nakano in August 1904. */
export const WIRES_FROM = monthAt(1904, 8);
/** From April 1905 the tables call the wide gauge by its feet: the Hanshin has opened. */
export const WIDE_FROM = monthAt(1905, 4);
/** Wires, substations and cars for a mile, at the prices of 1881, and the miles a gang does in a month. */
export const WIRE_MILE = 13_000;
const WIRE_PACE = 5;
/** What cars every few minutes do for a road's fares: a little anywhere, and a great deal out of a great city. */
const FARES_LEAST = 0.25;
const FARES_CITY = 0.9;
/** The people a city needs for all of that, and the miles of line it is spread over. */
const CITY = 800_000;
const CITY_MILES = 45;
const PASSENGERS = 0.25;
const FREIGHT = -0.12;
/** What it is worth to a wide road that its cars run through to the state's stations, once the state has the wide gauge too. */
export const THROUGH_CARS = 0.12;
/** Running cost saved with water power and no firemen. */
export const WIRES_SAVE = 0.08;
/** The most the things along the line may add. */
const LIFT_MOST = 5;
/** Months until people have the habit of a place. */
const HABIT = 24;

interface SiteSpec {
  label: string;
  /** For the news: "a hot spring at Takarazuka". */
  a: string;
  blurb: string;
  from: number;
  months: number;
  /** A year, on the cost: what it earns itself, and the fares it brings the cars. */
  earns: number;
  fares: number;
  /** How hard good and bad times hit it. */
  swing: number;
  /** One of them to a road. */
  one?: boolean;
}

export const SITES: Record<SiteKind, SiteSpec> = {
  power: { label: 'Light and power', a: 'a power house', blurb: 'The cars need current by day, and the towns want it by night. The company sells them what is over.', from: monthAt(1905, 1), months: 8, earns: 0.105, fares: 0, swing: 0.8 },
  houses: { label: 'Houses on the line', a: 'two hundred and fifty houses', blurb: 'Fields bought by the acre and sold as houses with gardens, on ten years\' installments. Whoever buys one rides to work and back for the rest of his life.', from: monthAt(1908, 1), months: 9, earns: 0, fares: 0.05, swing: 0.4 },
  resort: { label: 'Hot spring and park', a: 'a hot spring resort', blurb: 'A marble bath, a park and something to look at, at the far end of the line. It fills the cars on Sundays, when nobody goes to work.', from: monthAt(1908, 1), months: 8, earns: 0.045, fares: 0.09, swing: 1.4, one: true },
  ground: { label: 'Ball ground', a: 'a ball ground', blurb: 'The students play baseball, and thousands come to watch. They all go home at the same time, by the same line.', from: monthAt(1912, 6), months: 5, earns: 0.02, fares: 0.13, swing: 1, one: true },
  store: { label: 'Terminal store', a: 'a store in the terminus', blurb: 'Food, umbrellas and a lunch counter over the platforms, for the people who go through twice a day. Other stores send wagons to fetch their customers.', from: monthAt(1920, 1), months: 12, earns: 0.12, fares: 0.03, swing: 1.6, one: true },
  subway: { label: 'Line under the city', a: 'a line under the streets', blurb: 'The road stops at the edge of town, and the offices are in the middle. Two miles of tunnel, dug from above between the last streetcar at night and the first in the morning.', from: monthAt(1925, 9), months: 27, earns: 0.02, fares: 0.1, swing: 0.5, one: true },
};
export const SITE_KINDS = Object.keys(SITES) as SiteKind[];

/** Yen at the prices of 1881: a power house for the least of towns, and more for each person in it. */
const POWER = 75_000;
const POWER_EACH = 12;
const COST: Record<Exclude<SiteKind, 'power'>, number> = { houses: 1_000_000, resort: 1_000_000, ground: 400_000, store: 4_000_000, subway: 5_000_000 };
/** The largest town whose light a road can have: the great cities have companies of their own. */
export const POWER_MOST = 200_000;
/** A city that houses, parks and grounds can live on, and one that can keep a store. */
export const BIG_CITY = 150_000;
export const STORE_CITY = 500_000;
/** One with enough people in it to dig under. */
export const SUBWAY_CITY = 1_500_000;
/** People in the city for each estate, the most at one town, and the most of anything building at once. */
const ESTATE_EACH = 200_000;
const ESTATES_TOWN = 3;
export const SITES_AT_ONCE = 2;
/** What the houses sell for on their cost, in an ordinary year, and over how many months the money comes. */
export const HOUSES_SELL = 1.3;
export const HOUSES_MONTHS = 48;
/** The girls' opera: when, what it costs on the resort, and what it adds. */
export const OPERA_FROM = monthAt(1913, 7);
export const OPERA_COST = 225_000;
const OPERA_EARNS = 0.02;
const OPERA_FARES = 0.09;
const OPERA_STANDING = 2;

export const electricOf = (state: Pick<RailGameState, 'japan'>, id: string): ElectricRoad | undefined => state.japan?.electric?.[id];
export const sitesOf = (state: Pick<RailGameState, 'japan'>, id: string): LineSite[] => electricOf(state, id)?.sites ?? [];
/** Whether a road's papers are those of an electric road, with wires up or to come. */
export const isElectric = (state: Pick<RailGameState, 'japan'>, id: string): boolean => !!electricOf(state, id);
export const wiresCome = (state: RailGameState): boolean => isJapan(state.scenarioId) && calendarNow(state) >= WIRES_FROM;

const book = (state: RailGameState): Record<string, ElectricRoad> => (state.japan!.electric ??= {});
const people = (state: RailGameState, network: Network, id: string) => {
  const c = network.cities.get(id);
  return c && !c.edge ? populationNow(state, c) : 0;
};
const largest = (state: RailGameState, network: Network, id: string): { id: string; people: number } => {
  const rr = network.railroads.get(id);
  return (rr ? citiesServed(rr) : []).map((c) => ({ id: c, people: people(state, network, c) })).sort((a, b) => b.people - a.people)[0] ?? { id: '', people: 0 };
};

/** The part of a road that has wires. */
export function wiredPart(state: RailGameState, network: Network, id: string): number {
  const e = electricOf(state, id);
  const miles = routeMiles(network.railroads.get(id) ?? { segments: [] } as never);
  return e && miles > 0 ? Math.min(1, e.wired / miles) : 0;
}

/** What wires over the whole of a road do for its fares, less one. */
export function fareGain(state: RailGameState, network: Network, id: string): number {
  const miles = routeMiles(network.railroads.get(id) ?? { segments: [] } as never);
  return FARES_LEAST + FARES_CITY * Math.sqrt(Math.min(1, largest(state, network, id).people / CITY)) * Math.min(1, CITY_MILES / Math.max(1, miles));
}

/** Traffic against a steam road's, by what it is. */
export function electricBoost(state: RailGameState, network: Network, id: string): Partial<Record<RevenueSource, number>> | null {
  const w = wiredPart(state, network, id);
  if (!w) return null;
  const through = state.japan?.gauge?.stage && network.railroads.get(id)?.gauge === 'broad' ? THROUGH_CARS * w : 0;
  return {
    local: (1 + fareGain(state, network, id) * w) * (1 + through) * (1 + suburbs(state, largest(state, network, id).id) * w) * (1 + (electricOf(state, id)!.lift ?? 0)), passengers: 1 + PASSENGERS * w,
    merchandise: 1 + FREIGHT * w, coal: 1 + FREIGHT * w, grain: 1 + FREIGHT * w, livestock: 1 + FREIGHT * w, iron: 1 + FREIGHT * w,
  };
}
export const electricSaving = (state: RailGameState, network: Network, id: string): number => 1 - WIRES_SAVE * wiredPart(state, network, id);

/** Why a company cannot be founded as an electric road, or null. */
export function electricFounding(state: RailGameState, wide: boolean): string | null {
  if (!wiresCome(state)) return 'Nobody in Japan has built one.';
  return wide && calendarNow(state) < WIDE_FROM ? 'Nobody has leave to lay the wide gauge yet.' : null;
}

// The wires.

/** What the wires still to go up on a road will cost. */
export function wiresCost(state: RailGameState, network: Network, id: string): number {
  const e = electricOf(state, id);
  const left = Math.max(0, routeMiles(network.railroads.get(id) ?? { segments: [] } as never) - (e?.wired ?? 0));
  return Math.max(0, priced(state, WIRE_MILE * left) - (e?.spent ?? 0));
}

/** Why a road of yours cannot be made electric, or null. */
export function wiresProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!isJapan(state.scenarioId) || !c) return 'There is nothing to do.';
  if (state.finished) return 'The game is over.';
  if (c.controller !== PLAYER) return 'You do not run this road.';
  if (calendarNow(state) < WIRES_FROM) return 'No railroad in Japan has done it.';
  if (c.receivership > 0) return 'The receiver will not hear of it.';
  if (isElectric(state, id)) return 'It is an electric road already.';
  return null;
}

/** Order the wires. The caller checks wiresProblem. Mutates the state. */
export function orderWires(state: RailGameState, id: string, news: RailNews[]): void {
  book(state)[id] = { wired: 0, spent: 0 };
  const { network } = worldOf(state);
  const rr = network.railroads.get(id)!;
  news.push({ kind: 'building', railroad: id, text: rr.segments.length ? `The ${rr.short} orders poles, copper wire and cars from Pittsburgh and Schenectady. It will be an electric road for ${coin(wiresCost(state, network, id))}.` : `The ${rr.short} takes out its papers under the Tramways Act. It will be an electric road from its first mile.` });
}

/** Put up wires where there are none, as the money allows. Mutates the state. */
function stringWires(state: RailGameState, network: Network, id: string, e: ElectricRoad, news: RailNews[]): void {
  const c = state.companies[id]!;
  const rr = network.railroads.get(id);
  if (!rr || c.receivership > 0) return;
  const miles = routeMiles(rr);
  if (e.wired >= miles) {
    e.wired = miles;
    return;
  }
  const per = Math.max(1, priced(state, WIRE_MILE));
  const want = Math.min(WIRE_PACE, miles - e.wired) * per - e.spent;
  const mine = c.controller === PLAYER;
  // A board sells debentures for it. Yours is paid out of what is in the till.
  if (!mine && c.treasury < want) {
    const face = Math.ceil((want - Math.max(0, c.treasury)) / 1000) * 1000;
    c.bonds += face;
    c.bondInterest += face * 0.06;
    c.treasury += face;
  }
  const pay = Math.max(0, Math.min(want, c.treasury));
  c.treasury -= pay;
  c.invested += pay;
  e.spent += pay;
  if (pay < want * 0.5) {
    if (mine && !e.short) news.push({ kind: 'building', railroad: id, text: `The linemen of the ${rr.short} are sitting on their coils. There is no money in the treasury for copper.` });
    e.short = true;
  } else delete e.short;
  const done = Math.min(miles - e.wired, Math.floor(e.spent / per + 1e-9) || (e.spent >= (miles - e.wired) * per - 1 ? miles - e.wired : 0));
  if (done <= 0) return;
  e.spent = Math.max(0, e.spent - done * per);
  e.wired += done;
  if (e.live === undefined) e.live = calendarNow(state);
  if (e.wired < miles) return;
  news.push({ kind: 'building', railroad: id, text: mine ? `The wires are up all along the ${rr.short}. The cars go every ten minutes, and nobody has to look up a time.` : `The ${rr.short} runs electric cars over the whole of its line.` });
}

// Along the line.

export function siteCost(state: RailGameState, kind: SiteKind, city: string): number {
  if (kind !== 'power') return priced(state, COST[kind]);
  const { network } = worldOf(state);
  return priced(state, POWER + POWER_EACH * people(state, network, city));
}
export const operaCost = (state: RailGameState): number => priced(state, OPERA_COST);

/** The great city a road runs out of, if it has one. */
export function cityOf(state: RailGameState, network: Network, id: string, least = BIG_CITY): string | null {
  const big = largest(state, network, id);
  return big.people >= least ? big.id : null;
}

/** Why a road of yours cannot have a thing at a town, or null. */
export function siteProblem(state: RailGameState, id: string, kind: SiteKind, city: string): string | null {
  const { network } = worldOf(state);
  const c = state.companies[id];
  const rr = network.railroads.get(id);
  const town = network.cities.get(city);
  const spec = SITES[kind];
  if (!c || !rr || !spec || !isJapan(state.scenarioId)) return 'There is nothing to build.';
  if (state.finished) return 'The game is over.';
  if (c.controller !== PLAYER) return 'You do not run this road.';
  if (c.receivership > 0) return 'The receiver will not hear of it.';
  if (!town || town.edge || !citiesServed(rr).includes(city)) return 'The line does not go there.';
  if (!wiredPart(state, network, id)) return 'It wants an electric road.';
  if (calendarNow(state) < spec.from) return 'Nobody has thought of it yet.';
  const steel = noSteel(state);
  if (steel) return steel;
  const all = sitesOf(state, id);
  if (all.filter((x) => x.building > 0).length >= SITES_AT_ONCE) return `${SITES_AT_ONCE} are building already.`;
  if (spec.one && all.some((x) => x.kind === kind)) return 'The road has one.';
  const size = people(state, network, city);
  if (kind === 'power') {
    if (all.some((x) => x.kind === 'power' && x.city === city)) return 'The road lights this town.';
    if (size > POWER_MOST) return 'The city has a light company of its own.';
  } else if (kind === 'store' || kind === 'subway') {
    if (size < (kind === 'store' ? STORE_CITY : SUBWAY_CITY)) return kind === 'store' ? 'It wants a great city.' : 'It wants a city of a million and a half.';
  } else {
    const from = cityOf(state, network, id);
    if (!from) return `It wants a city of ${BIG_CITY.toLocaleString('en-US')} at the other end.`;
    if (city === from) return 'There is no room in the city.';
    if (kind === 'houses') {
      if (all.filter((x) => x.kind === 'houses' && x.city === city).length >= ESTATES_TOWN) return 'The fields here are sold.';
      if (all.filter((x) => x.kind === 'houses').length >= Math.max(1, Math.floor(people(state, network, from) / ESTATE_EACH))) return 'The city has not the clerks for more.';
    }
  }
  const cost = siteCost(state, kind, city);
  return c.treasury < cost ? `Takes ${coin(cost)} from the treasury.` : null;
}

/** Build it. The caller checks siteProblem. Mutates the state. */
export function buildSite(state: RailGameState, id: string, kind: SiteKind, city: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const cost = siteCost(state, kind, city);
  c.treasury -= cost;
  c.invested += cost;
  place(state, id, kind, city, cost, SITES[kind].months);
  const { network } = worldOf(state);
  news.push({ kind: 'building', railroad: id, text: `The ${network.railroads.get(id)!.short} will build ${SITES[kind].a} at ${network.cities.get(city)!.name}, for ${coin(cost)}.` });
}
function place(state: RailGameState, id: string, kind: SiteKind, city: string, cost: number, months: number): LineSite {
  const e = book(state)[id]!;
  const s: LineSite = { id: (e.next = (e.next ?? 0) + 1), kind, city, cost, building: months, level: buildPrice(state), last: 0, paid: 0 };
  (e.sites ??= []).push(s);
  return s;
}

export function operaProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  const s = sitesOf(state, id).find((x) => x.kind === 'resort');
  if (!c || c.controller !== PLAYER || state.finished) return 'You do not run this road.';
  if (!s || s.building > 0) return 'It wants a resort to play in.';
  if (s.opera) return 'The girls are singing already.';
  if (calendarNow(state) < OPERA_FROM) return 'Nobody has thought of it yet.';
  return c.treasury < operaCost(state) ? `Takes ${coin(operaCost(state))} from the treasury.` : null;
}
/** Turn the indoor swimming pool, which nobody liked, into a theater. The caller checks operaProblem. Mutates the state. */
export function openOpera(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const s = sitesOf(state, id).find((x) => x.kind === 'resort')!;
  const cost = operaCost(state);
  c.treasury -= cost;
  c.invested += cost;
  s.cost += cost;
  s.opera = true;
  if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + OPERA_STANDING);
  const { network } = worldOf(state);
  news.push({ kind: 'personal', railroad: id, text: `The bath at ${network.cities.get(s.city)?.name ?? s.city} has a theater, and sixteen girls in it who can sing. Their fathers have been to see the manager, and have seen the school, the dormitory and the rules. The seats are free with the bath.` });
}

/** A year of a place in ordinary times once it is known: what it earns, and the fares. */
export function siteYear(s: Pick<LineSite, 'kind' | 'cost' | 'opera'>): { earns: number; fares: number } {
  const spec = SITES[s.kind];
  return { earns: s.cost * (spec.earns + (s.opera ? OPERA_EARNS : 0)), fares: s.cost * (spec.fares + (s.opera ? OPERA_FARES : 0)) };
}

function siteMonth(state: RailGameState, s: LineSite): number {
  const spec = SITES[s.kind];
  const known = 0.35 + 0.65 * Math.min(1, (calendarNow(state) - (s.opened ?? calendarNow(state))) / HABIT);
  const times = Math.max(0.3, 1 + spec.swing * (state.economy - 1));
  const y = siteYear(s);
  const dear = s.level ? buildPrice(state) / s.level : 1;
  let sum = ((y.earns + y.fares) * known * times * dear * warSite(state, s)) / 12;
  if (s.left && s.left > 0) {
    sum += (s.price ?? 0) / HOUSES_MONTHS;
    s.left -= 1;
    if (s.left <= 0) { delete s.left; delete s.price; }
  }
  return sum;
}

/** The things rivals built along their lines, on their dates: road, kind, town, year, month, and the news. */
const HISTORIC_SITES: readonly (readonly [road: string, kind: SiteKind, city: string, year: number, month: number, text: string])[] = [
  ['jp-minoo', 'houses', 'jp-takarazuka', 1910, 6, 'The Minoo Arima has two hundred houses for sale at Ikeda, each with a garden, electric light and a place to put a bookcase. A clerk pays fifty yen down and twelve yen a month for ten years. Mr. Kobayashi has written a pamphlet that asks why anyone would live in the smoke.'],
  ['jp-minoo', 'resort', 'jp-takarazuka', 1911, 5, 'The Minoo Arima opens a marble bath at Takarazuka, at the end of its line, with a ladies\' orchestra on Sundays. The four inns that were there already are not speaking to it.'],
  ['jp-keihan', 'resort', 'jp-kyoto', 1912, 10, 'The Keihan has moved the chrysanthemum dolls to its park at Hirakata, halfway along. They are heroes of old plays, life size, and dressed in living flowers that have to be watered. Everyone in Osaka must see them once a year.'],
  ['jp-minoo', 'ground', 'jp-takarazuka', 1913, 6, 'The Minoo Arima has a ball ground at Toyonaka. It opens with Keio against Stanford University of California.'],
  ['jp-daiki', 'resort', 'jp-nara', 1918, 8, 'The Osaka Electric has a car on a cable up to the temple at Ikoma, the first in the country. The god of the mountain is good for money troubles, and has had a busy year.'],
  ['jp-minoo', 'store', 'jp-osaka', 1920, 11, 'Hankyu has a five-story building over its terminus at Umeda, with a market on the ground floor and a dining room upstairs. The rice curry is thirty sen. Mr. Kobayashi has had the takings counted every evening, and is thinking.'],
  ['jp-hanshin', 'ground', 'jp-kobe', 1924, 8, 'The Hanshin has built a ball ground at Koshien, on the bed of a river that is not there now. It holds sixty thousand, for the high school championship. Everybody said that it was ten times too large. It was full on the fourth day.'],
  ['jp-meguro', 'resort', 'jp-tamagawa', 1925, 12, 'The Meguro Kamata opens a park by the Tama, with a hot bath, a slide and a chrysanthemum show. It is Mr. Goto\'s first, and Mr. Kobayashi has been to look at it and counted the lavatories.'],
  ['jp-keisei', 'resort', 'jp-chiba', 1925, 8, 'The Keisei has a seaside park at Yatsu, on some salt pans that a typhoon spoiled. There are clams, a dance hall and a view of the mud.'],
  ['jp-musashino', 'resort', 'jp-hanno', 1926, 9, 'There is a park called Toshima on the Musashino, laid out by a gentleman who thinks that the people of Tokyo should be made to run about. They sit on the grass and look at the swimmers.'],
  ['jp-odakyu', 'houses', 'jp-odawara', 1929, 4, 'The Odakyu sells lots in what it calls a city in the woods, an hour from Shinjuku. There are streets and a station, and the woods are certainly there. Whoever buys may ride free for some years.'],
  ['jp-toyoko', 'houses', 'jp-tamagawa', 1927, 9, 'The Toyoko sells houses all the way to Yokohama. Mr. Goto has land to spare at Hiyoshi, and wonders which university would like it for nothing. Students go out in the morning when the clerks come in.'],
  ['jp-meguro', 'houses', 'jp-tamagawa', 1923, 8, 'The first lots are sold in the garden city by the Tama. The streets go round in half circles from the station, and postmen have been seen to pass the same gate twice.'],
];
/** The girls' first night at Takarazuka. */
const FIRST_NIGHT = monthAt(1914, 4);

/** Electric roads, by the month: the wires, and what stands beside them. Mutates the state. */
export function electricMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !isJapan(state.scenarioId)) return;
  const now = calendarNow(state);
  if (now >= WIDE_FROM && !g.wires) wideGauge(state);
  if (now < WIRES_FROM) return;
  const world = worldOf(state);
  const { network } = world;
  if (historyOn(state)) {
    for (const [id, at] of Object.entries(HISTORIC_WIRES)) {
      const rr = network.railroads.get(id);
      const c = state.companies[id];
      if (!rr || !c || c.crown || isElectric(state, id) || c.controller === PLAYER && at) continue;
      // Track is laid with its wires where the road was electric from the first.
      if (!at) book(state)[id] = { wired: routeMiles(rr), spent: 0, ...(rr.segments.length ? { live: now } : {}) };
      else if (now >= monthAt(...at)) book(state)[id] = { wired: 0, spent: 0 };
    }
    for (const [road, kind, city, year, month, text] of HISTORIC_SITES) {
      const k = `site-${road}-${kind}`;
      if (now < monthAt(year, month) || g.done.includes(k)) continue;
      g.done.push(k);
      const c = state.companies[road];
      const rr = network.railroads.get(road);
      if (!c || !rr || c.controller === PLAYER || c.receivership > 0 || !isElectric(state, road) || !citiesServed(rr).includes(city) || now > monthAt(year, month) + 6) continue;
      const cost = siteCost(state, kind, city);
      c.invested += cost;
      c.bonds += Math.round(cost / 1000) * 1000;
      c.bondInterest += cost * 0.06;
      const s = place(state, road, kind, city, cost, 0);
      open(state, s);
      news.push({ kind: 'building', railroad: road, text });
    }
    if (now === FIRST_NIGHT) {
      const s = sitesOf(state, 'jp-minoo').find((x) => x.kind === 'resort');
      if (s && !s.opera && state.companies['jp-minoo']?.controller !== PLAYER) {
        s.opera = true;
        news.push({ kind: 'personal', railroad: 'jp-minoo', text: 'Nobody would swim in the indoor pool at Takarazuka, since it was cold and men and women might not do it together. Mr. Kobayashi has put boards over it and a stage at the end. Seventeen girls under sixteen have given an opera about a peach. The seats are free with the bath, and there were not enough of them.' });
      }
    }
  }
  for (const [id, e] of Object.entries(g.electric ?? {})) {
    const c = state.companies[id];
    if (!c || !network.railroads.has(id)) {
      delete g.electric![id];
      continue;
    }
    const wiredFrom = HISTORIC_WIRES[id];
    if (wiredFrom === null && c.controller !== PLAYER) {
      e.wired = routeMiles(network.railroads.get(id)!);
      if (e.wired > 0) e.live ??= now;
    } else stringWires(state, network, id, e, news);
    if (!e.sites?.length) continue;
    let sum = 0;
    for (const s of e.sites) {
      if (s.building > 0) {
        s.building -= 1;
        if (s.building > 0) continue;
        open(state, s);
        if (c.controller === PLAYER) news.push({ kind: 'building', railroad: id, text: OPENED[s.kind](network.cities.get(s.city)?.name ?? s.city) });
        continue;
      }
      s.last = Math.round(siteMonth(state, s));
      s.paid += s.last;
      sum += s.last;
    }
    // The books take it as so much more of local business than the fares alone would bring.
    const local = (c.results.at(-1)?.revenue.local ?? 0) / (1 + (e.lift ?? 0));
    e.lift = local > 0 ? Math.round(Math.min(LIFT_MOST, sum / local) * 10000) / 10000 : 0;
  }
}

function open(state: RailGameState, s: LineSite): void {
  s.building = 0;
  s.opened = calendarNow(state);
  if (s.kind === 'houses') {
    // A house sells for what the times will pay.
    s.left = HOUSES_MONTHS;
    s.price = Math.round(s.cost * (HOUSES_SELL + 1.2 * (state.economy - 1)));
  }
}
const OPENED: Record<SiteKind, (town: string) => string> = {
  power: (t) => `${t} has electric light. The streets were full until midnight, and nobody was doing anything in them but looking up.`,
  houses: (t) => `The new houses at ${t} are for sale, on ten years' installments. Clerks come out on Sunday with their wives, and measure the kitchens.`,
  resort: (t) => `The baths at ${t} are open, with a park, a bear and a band. The last car home was so full that the conductor walked.`,
  ground: (t) => `The ball ground at ${t} is open, and eight thousand people have come to see two schools play.`,
  subway: (t) => `Your cars go in under ${t}. On the first day the line for them goes round the block and comes down the steps on the other side. They are lit all the way, it is sixty degrees summer and winter, and children have refused to get out.`,
  store: (t) => `The store in the terminus at ${t} is open. People who had a train to catch have missed it.`,
};

/** From the first of the great electric roads, the wide gauge is called by its feet, and whatever ran on the old light gauge is told apart. Mutates the state. */
function wideGauge(state: RailGameState): void {
  const light = [...worldOf(state).network.railroads.values()].filter((r) => r.gauge === 'broad' && r.id === 'jp-hankai').map((r) => r.id);
  state.japan!.wires = true;
  if (light.length) state.gauges = { ...state.gauges, ...Object.fromEntries(light.map((id) => [id, 'provincial' as const])) };
}

/** What the things along your electric roads cost and bring, for the goals. */
export function alongYourLines(state: RailGameState): { sites: number; year: number } {
  let sites = 0;
  let year = 0;
  for (const [id, e] of Object.entries(state.japan?.electric ?? {})) {
    if (state.companies[id]?.controller !== PLAYER) continue;
    sites += e.sites?.length ?? 0;
    year += (e.sites ?? []).reduce((n, s) => n + s.last * 12, 0);
  }
  return { sites, year };
}
