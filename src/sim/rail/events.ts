import { JAPANESE_TIMELINE } from './eventsJapan';
import { overloadShare, segmentDensity } from './operations';
import { strikeTrait } from './traits';
import { aggrieved, groupLabels, groupPay, laborWreckFactor, scheduleBroken, strikeLength, unionStrikeFactor } from './labor';
import { isSouth, nationOf, isWorldMap } from './era';
import { strikeFactor } from './works';
import { Rng } from '../rng';
import { datedPlay } from './chronology';
import { datedShocks, shocksToday } from './exchange';
import { historyDay } from './historyDays';
import { PLAYER } from './control';
import { brakeFactor } from './brakes';
import { menFactor } from './railwaymen';
import { hash, wageLevel, wagePressure, wreckFactor } from './executives';
import { plantOf, worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { BRITISH_TIMELINE } from './eventsBritain';
import { GERMAN_TIMELINE } from './eventsGermany';
import { housesHere } from './bankHouses';
import { autumn1873, goldFriday, lombardStreet } from './housePanics';
import { INDIANA_TIMELINE } from './eventsIndiana';
import { NATIONAL_TIMELINE } from './eventsNational';
import { NEW_YORK_TIMELINE, SHARED_WITH_NEW_YORK } from './eventsNewYork1853';

// The world outside the boardroom: the 1865–1880 timeline of panics, fires
// and strikes, and the accidents and walkouts that can strike any line.

/** A historical event, fired once in its month. Effects mutate the state. */
interface TimelineEvent {
  /** The scenario whose history it belongs to; the trunk line wars when missing. */
  scenario?: string;
  /** Other scenarios whose history it also belongs to. */
  also?: string[];
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

/** Push business conditions toward a level for some months. */
function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

const MANIA = 'railway-mania-1844';
const PACIFIC = 'pacific-race-1864';

/** Mark a road's shares up or down by a fraction, if it is in the game. */
function reprice(state: RailGameState, id: string, by: number): void {
  const c = state.companies[id];
  if (c) c.price = Math.max(1, Math.round(c.price * (1 + by) * 8) / 8);
}

/** The race to the Pacific, from the second Pacific Railway Act to the Thurman Act. The panics and the strike are the East's as well. */
const PACIFIC_TIMELINE: TimelineEvent[] = [
  {
    scenario: PACIFIC, id: 'pacific-railway-act', year: 1864, month: 7,
    run: (s, news) => {
      reprice(s, 'union-pacific', 0.1);
      reprice(s, 'central-pacific', 0.1);
      news.push({ kind: 'politics', text: 'Congress passes the second Pacific Railway Act. It doubles the land grant to twenty sections a mile and lets the Pacific roads sell first mortgage bonds ahead of the government\'s. Shares of the Union Pacific and the Central Pacific rise on the news.' });
    },
  },
  {
    scenario: PACIFIC, id: 'plains-war', year: 1865, month: 1,
    run: (s, news) => {
      for (const id of ['union-pacific', 'kansas-pacific']) {
        const c = s.companies[id];
        if (c) c.treasury -= 50_000;
      }
      news.push({ kind: 'event', text: 'After Sand Creek the Cheyenne and Sioux raid the length of the Platte road. Stations burn, the stages stop, and the surveying parties on the plains go out with cavalry escorts at the companies\' expense.' });
    },
  },
  {
    scenario: PACIFIC, id: 'appomattox', year: 1865, month: 4,
    run: (s, news) => {
      s.market *= 1.05;
      news.push({ kind: 'event', text: 'Lee surrenders at Appomattox. The war is over, and a million men are coming home looking for work. Iron, rails and Irish laborers will be easier to find on the plains.' });
    },
  },
  {
    scenario: PACIFIC, id: 'hundredth-meridian', year: 1866, month: 10,
    run: (s, news) => {
      reprice(s, 'union-pacific', 0.05);
      news.push({ kind: 'event', text: 'Durant runs an excursion of senators, editors and a marquis out to the hundredth meridian, two hundred and fifty miles west of Omaha, with a sham Pawnee war dance and fireworks on the prairie. The papers love it.' });
    },
  },
  {
    scenario: PACIFIC, id: 'sierra-snows', year: 1867, month: 1,
    run: (s, news) => {
      const c = s.companies['central-pacific'];
      if (c) c.treasury -= 200_000;
      news.push({ kind: 'event', text: 'The worst winter anyone remembers in the Sierra. Snow lies forty feet deep at the summit, avalanches carry off whole camps of Chinese workmen, and the Central Pacific digs its tunnels from inside snow galleries.' });
    },
  },
  {
    scenario: PACIFIC, id: 'abilene', year: 1867, month: 9,
    run: (_s, news) => {
      news.push({ kind: 'event', text: 'Joseph McCoy ships the first Texas longhorns east from Abilene, Kansas. The cattle drives have found their railhead, and every road on the plains wants one.' });
    },
  },
  {
    scenario: PACIFIC, id: 'grasshoppers', year: 1874, month: 7,
    run: (s, news) => {
      s.economy = Math.max(0.72, s.economy - 0.03);
      news.push({ kind: 'event', text: 'The Rocky Mountain locusts come down on Kansas, Nebraska, Dakota and Minnesota in clouds that darken the sun. They eat the corn, the wheat, the harness and the handles off the hoes. The western roads will carry little grain this fall.' });
    },
  },
  {
    scenario: PACIFIC, id: 'eads-bridge', year: 1874, month: 7,
    run: (_s, news) => {
      news.push({ kind: 'event', text: 'Eads\'s steel arch bridge over the Mississippi opens at St. Louis, and fourteen locomotives cross it together to prove it will stand.' });
    },
  },
  {
    scenario: PACIFIC, id: 'thurman-act', year: 1878, month: 5,
    run: (s, news) => {
      const owed = s.race?.owed ?? {};
      let paid = 0;
      for (const [id, debt] of Object.entries(owed)) {
        const c = s.companies[id];
        if (!c || debt <= 0) continue;
        const due = Math.round(debt * 0.02);
        c.treasury -= due;
        paid += due;
      }
      news.push({ kind: 'politics', text: `Congress passes the Thurman Act. The Pacific roads must pay a quarter of their net earnings into a sinking fund against the government bonds. They pay ${coin(paid)} into it this year.` });
    },
  },
];

/** The Railway Mania, from the cheap money of 1844 to the crash of 1847 and the revolutions of 1848. */
const MANIA_TIMELINE: TimelineEvent[] = [
  {
    scenario: MANIA, id: 'bank-charter-act', year: 1844, month: 7,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'Sir Robert Peel\'s Bank Charter Act becomes law. The Bank of England may issue notes beyond fourteen millions only against gold in its vaults. Sound money, says the City, and if the gold ever runs out, says Lombard Street, the Act will have to be broken.' });
    },
  },
  {
    scenario: MANIA, id: 'railway-act', year: 1844, month: 8,
    run: (s, news) => {
      for (const c of Object.values(s.companies)) c.rateIndex = Math.round(c.rateIndex * 0.99 * 1000) / 1000;
      news.push({ kind: 'politics', text: 'Mr. Gladstone\'s Railway Regulation Act passes. Every line must run one train a day each way at a penny a mile, with seats and a roof, for the poorer classes, the Parliamentary train. The State may buy any new line after twenty-one years. Fares come down a shade.' });
    },
  },
  {
    scenario: MANIA, id: 'mania-begins', year: 1844, month: 11,
    run: (s, news) => {
      trend(s, 1.05, 1.15, 12);
      news.push({ kind: 'event', text: 'The railway mania begins. Every provincial paper prints a page of new schemes, the share lists are wanted at breakfast, and a man with a list of names and a few hundred pounds can float a company to anywhere.' });
    },
  },
  {
    scenario: MANIA, id: 'mania-height', year: 1845, month: 6,
    run: (s, news) => {
      trend(s, 1.06, 1.18, 5);
      news.push({ kind: 'event', text: 'Parliament passes a hundred and twenty railway Acts this session. Scrip of lines not yet surveyed changes hands at a premium in the coffee houses, and there are railway papers published every day of the week.' });
    },
  },
  {
    scenario: MANIA, id: 'gauge-commission', year: 1845, month: 7,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'A Royal Commission is appointed on the gauges, after the confusion at Gloucester. The Great Western offers to race its broad-gauge engines against the narrow gauge\'s best, and the papers take sides.' });
    },
  },
  {
    scenario: MANIA, id: 'bank-rate-rises', year: 1845, month: 10,
    run: (s, news) => {
      s.market *= 0.85;
      trend(s, 0.99, 0.9, 10);
      if (s.cycle) s.cycle.strain = Math.max(s.cycle.strain, 0.5);
      news.push({ pop: 'panic', kind: 'event', text: 'The Bank of England raises its rate to three percent, and then to three and a half. The Times calls the railway mania a delusion and counts the money the schemes before Parliament would need, more than the whole country has. Scrip falls by half in a fortnight, and the potato crop in Ireland is reported rotten in the ground.' });
    },
  },
  {
    scenario: MANIA, id: 'deposit-day', year: 1845, month: 11,
    run: (s, news) => {
      s.market *= 0.96;
      news.push({ kind: 'politics', text: 'It is the thirtieth of November, and plans of eight hundred lines must be lodged with the Board of Trade by midnight. Lithographers work for a week without sleep, special trains are run through the fog, and a crowd stands outside Whitehall Place until the doors shut. Each scheme must pay down a tenth of its capital before Parliament will hear it.' });
    },
  },
  {
    scenario: MANIA, id: 'corn-laws', year: 1846, month: 6,
    run: (s, news) => {
      trend(s, 1.03, 1.0, 12);
      news.push({ kind: 'politics', text: 'The Corn Laws are repealed. Peel carries it with the Whigs and half his own party against him, and the Protectionists turn him out within the week. Lord John Russell takes office. Manchester rejoices.' });
    },
  },
  {
    scenario: MANIA, id: 'gauge-act', year: 1846, month: 8,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'Under the Gauge Act, every new line built for passengers must be laid at four feet eight and a half inches, except in the Great Western\'s own country. The broad gauge has lost, though it will run for forty years yet.' });
    },
  },
  {
    scenario: MANIA, id: 'calls', year: 1846, month: 10,
    run: (s, news) => {
      trend(s, 0.98, 0.9, 14);
      news.push({ kind: 'event', text: 'The calls come in. The lines authorized last year want their money, and holders of scrip must find five pounds a share, then five more. Men sell their good stock to pay the calls on their bad, and the market sags under it.' });
    },
  },
  {
    scenario: MANIA, id: 'famine', year: 1847, month: 1,
    run: (s, news) => {
      trend(s, 0.96, 0.93, 10);
      news.push({ kind: 'event', text: 'Famine in Ireland. The potato has failed a second time, and corn is bought from America and the Black Sea with gold that leaves the Bank by the cartload.' });
    },
  },
  {
    scenario: MANIA, id: 'april-pressure', year: 1847, month: 4,
    run: (s, news) => {
      s.market *= 0.93;
      s.economy = Math.max(0.85, s.economy - 0.03);
      if (s.cycle) s.cycle.strain = Math.max(s.cycle.strain, 0.7);
      news.push({ pop: 'panic', kind: 'event', text: 'The Bank raises its rate to five percent and will discount nothing longer than a month. Bills are hawked about Lombard Street at nine and ten percent. Wheat stands at a hundred shillings.' });
    },
  },
  {
    scenario: MANIA, id: 'corn-crash', year: 1847, month: 8,
    run: (s, news) => {
      s.market *= 0.96;
      news.push({ kind: 'event', text: 'A great harvest is coming in, and the price of wheat has halved since May. The corn merchants who bought at the top are failing one after another, Gower, Nephews and Company, and Sanderson, and the Governor of the Bank\'s own house.' });
    },
  },
  {
    scenario: MANIA, id: 'panic-1847', year: 1847, month: 10,
    run: (s, news) => {
      s.market *= 0.78;
      s.economy = Math.max(0.75, s.economy - 0.07);
      s.creditCrunch = 14;
      trend(s, 0.85, 0.85, 24);
      if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. The Royal Bank of Liverpool stops, then the Newcastle Union Bank and a dozen country banks. The Bank of England\'s rate goes to eight percent and its reserve to almost nothing. On the twenty-fifth the Government writes to the Bank that it may break the Act of 1844. The panic stops, but no one will lend on a railway for a year.' });
    },
  },
  {
    scenario: MANIA, id: 'paris-revolution', year: 1848, month: 3,
    run: (s, news) => {
      s.market *= 0.95;
      news.push({ kind: 'event', text: 'Revolution in Paris. King Louis-Philippe flees to England, and the thrones of Europe shake one after another, in Vienna, Berlin and Milan. English money comes home from the Continent.' });
    },
  },
  {
    scenario: MANIA, id: 'chartists', year: 1848, month: 4,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The Chartists meet on Kennington Common with their petition. The Duke of Wellington has the bridges held and a hundred and fifty thousand special constables sworn in, among them Prince Louis Napoleon. It rains, and the crowd goes home.' });
    },
  },
];

const TIMELINE: TimelineEvent[] = [
  {
    also: [PACIFIC], id: 'overend', year: 1866, month: 5,
    run: (s, news) => {
      if (housesHere(s)) return lombardStreet(s, news);
      s.market *= 0.92;
      news.push({ kind: 'event', text: 'Overend, Gurney and Company fails in London. British money pulls back from American railroad bonds and shares slip.' });
    },
  },
  {
    id: 'erie-war', year: 1868, month: 3,
    run: (s, news) => {
      // Drew prints Erie shares into Vanderbilt's buying, as in the Erie War.
      const erie = s.companies['erie'];
      const raider = Object.entries(erie?.stakes ?? {}).filter(([k]) => k !== erie!.controller && k !== 'board').sort((a, b) => b[1] - a[1])[0];
      if (!erie || erie.controller === PLAYER || !raider || raider[1] < erie.shares * 0.05) return;
      const n = Math.round(erie.shares * 0.3);
      const cost = Math.min(n * erie.price * 0.8, s.baronCash[raider[0]] ?? 0);
      const bought = Math.floor(cost / (erie.price * 0.8));
      erie.shares += n;
      erie.treasury += cost;
      erie.stakes[raider[0]] = raider[1] + bought;
      s.baronCash[raider[0]] = (s.baronCash[raider[0]] ?? 0) - cost;
      erie.price = Math.max(2, Math.round(erie.price * 0.8 * 8) / 8);
      delete s.raids[raider[0]];
      news.push({ kind: 'event', text: `The Erie War. The Erie's directors print ${n.toLocaleString('en-US')} new shares through convertible bonds and sell them into the buying. They flee to Jersey City with ${coin(cost / 1e6)} million and a bought judge on each side of the Hudson.` });
    },
  },
  {
    id: 'golden-spike', year: 1869, month: 5,
    run: (s, news) => {
      trend(s, 1.06, 1.05, 10);
      news.push({ kind: 'event', text: 'The golden spike is driven at Promontory Summit. The Union Pacific and Central Pacific meet, and Chicago becomes the gateway to the Pacific.' });
    },
  },
  {
    also: [PACIFIC], id: 'black-friday', year: 1869, month: 9,
    run: (s, news) => {
      s.market *= 0.85;
      s.economy = Math.max(0.8, s.economy - 0.04);
      news.push({ pop: 'panic', kind: 'event', text: 'Black Friday. Gould and Fisk\'s corner in gold breaks when the Treasury sells $4 million. Brokers fail across Wall Street and railroad shares fall with them.' });
      if (housesHere(s)) goldFriday(s, news);
    },
  },
  {
    also: [PACIFIC], id: 'franco-prussian', year: 1870, month: 8,
    run: (s, news) => {
      trend(s, 1.07, 1.03, 12);
      news.push({ kind: 'event', text: 'France and Prussia are at war. Europe wants American grain, and the trunk lines run full.' });
    },
  },
  {
    also: [PACIFIC], id: 'chicago-fire', year: 1871, month: 10,
    run: (s, news) => {
      const { network } = worldOf(s);
      for (const rr of network.scenario.railroads) {
        if (!rr.segments.some((seg) => seg.from === 'chicago' || seg.to === 'chicago')) continue;
        s.companies[rr.id]!.treasury -= 150_000;
      }
      s.market *= 0.95;
      news.push({ kind: 'event', text: 'The Great Chicago Fire burns for three days. Depots, freight houses and grain elevators are lost, and every road into the city pays to rebuild.' });
    },
  },
  {
    also: [PACIFIC], id: 'tariff-cut', year: 1872, month: 6,
    run: (s, news) => {
      if (s.tariff === 'reduced') return;
      s.tariff = 'reduced';
      news.push({ kind: 'politics', text: 'Congress cuts the tariff by a tenth, iron included. New track costs a little less.' });
    },
  },
  {
    also: [PACIFIC], id: 'credit-mobilier', year: 1872, month: 9,
    run: (s, news) => {
      s.market *= 0.95;
      s.notoriety = Math.min(100, s.notoriety + (s.notoriety > 30 ? 10 : 0));
      news.push({ kind: 'event', text: 'The Sun exposes Crédit Mobilier. Union Pacific insiders paid themselves through a construction company and handed shares to congressmen. Every railroad financier is under suspicion.' });
    },
  },
  {
    also: [PACIFIC], id: 'panic-1873', year: 1873, month: 9,
    run: (s, news) => {
      // Where the houses keep books, who goes and how hard the times are is up to them.
      if (housesHere(s)) return autumn1873(s, news);
      s.market *= 0.7;
      s.economy = Math.max(0.72, s.economy - 0.08);
      s.creditCrunch = 18;
      trend(s, 0.8, 0.8, 60);
      if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. Jay Cooke and Company closes its doors over the Northern Pacific\'s bonds, and the Stock Exchange shuts for ten days. Banks call their loans, and the bond market is closed to all but the strongest roads.' });
    },
  },
  {
    also: [PACIFIC], id: 'wage-cuts', year: 1874, month: 1,
    run: (s, news) => {
      for (const c of Object.values(s.companies)) if (c.controller !== PLAYER) c.wages = 'cut';
      news.push({ kind: 'event', text: 'The trunk lines cut wages by a tenth to meet the depression. The brakemen and firemen grumble, but there are men waiting for every job.' });
    },
  },
  {
    also: [PACIFIC], id: 'tariff-restored', year: 1875, month: 3,
    run: (s, news) => {
      if (s.tariff === 'war') return;
      s.tariff = 'war';
      news.push({ kind: 'politics', text: 'With the Treasury short of revenue in the depression, Congress restores the duties it cut in 1872. Iron is costly again.' });
    },
  },
  {
    also: [PACIFIC], id: 'great-strike', year: 1877, month: 7,
    run: (s, news) => {
      let hit = 0;
      for (const c of Object.values(s.companies)) {
        if (c.wages !== 'cut') continue;
        c.strike = Math.max(c.strike ?? 0, 2);
        hit++;
      }
      news.push({ kind: 'event', text: `The Great Railroad Strike. It starts at Martinsburg on the B&O over another wage cut and spreads to Pittsburgh, Buffalo and Chicago. Militia fire on crowds and the Pennsylvania's roundhouse burns. ${hit} lines that cut wages are stopped.` });
    },
  },
  {
    also: [PACIFIC], id: 'resumption', year: 1879, month: 1,
    run: (s, news) => {
      s.creditCrunch = 0;
      trend(s, 1.07, 1.12, 18);
      news.push({ kind: 'event', text: 'The Treasury resumes paying gold for greenbacks. The depression is over, and money comes back to railroad shares.' });
    },
  },
  ...MANIA_TIMELINE,
  ...GERMAN_TIMELINE,
  ...BRITISH_TIMELINE,
  ...JAPANESE_TIMELINE,
  ...INDIANA_TIMELINE,
  ...NEW_YORK_TIMELINE,
  ...PACIFIC_TIMELINE,
];

/** The scenarios that see an event: its own, the ones it names, and New York for the trunk line events it shares. */
const seenIn = (e: TimelineEvent, here: string) => (e.scenario ?? 'trunk-lines-1865') === here || !!e.also?.includes(here) || (here === 'ny-central-1853' && !e.scenario && SHARED_WITH_NEW_YORK.includes(e.id));

/** The events a game's history holds: its map's own, and in a sandbox or in the South, which has none, the country's besides (but not on a map of another part of the world), where the map tells no version of them. */
type Dated = Pick<TimelineEvent, 'id' | 'year' | 'month' | 'run'> & { day?: number };
const historyCache = new Map<string, Dated[]>();
function historyOf(state: RailGameState): Dated[] {
  const here = worldOf(state).scenario.id;
  const key = `${here}|${state.sandbox ? 'sb' : ''}`;
  let list = historyCache.get(key);
  if (!list) {
    const own = TIMELINE.filter((e) => seenIn(e, here));
    const ids = new Set(own.map((e) => e.id));
    const all: Dated[] = (state.sandbox || isSouth(here)) && nationOf(here) === 'us' && !isWorldMap(here) ? [...own, ...NATIONAL_TIMELINE.filter((e) => !e.covers?.some((id) => ids.has(id)))] : own;
    list = all.map((e) => ({ ...e, day: historyDay(here, e.id) }));
    historyCache.set(key, list);
  }
  return list;
}

/** Fire this month's historical events not yet fired, or only those that fall on a day of it. */
export function timeline(state: RailGameState, news: RailNews[], day?: number): void {
  // A sandbox may be played with the dice's history in place of the calendar's.
  if (state.sandbox && !state.sandbox.history) return;
  for (const e of historyOf(state)) {
    if ((day === undefined || e.day === day) && e.year === state.year && e.month === state.month && !state.events.includes(e.id)) {
      state.events.push(e.id);
      e.run(state, news);
    }
  }
}

/** What the papers will print of the historical events that come at the end of this month, read off a copy so nothing here changes. */
export function eventsDue(state: RailGameState): string[] {
  if (state.sandbox && !state.sandbox.history) return [];
  const [y, m] = [state.year, state.month];
  const out: string[] = [];
  for (const e of historyOf(state)) {
    if (e.year !== y || e.month !== m || state.events.includes(e.id)) continue;
    const copy = structuredClone(state);
    copy.year = y;
    copy.month = m;
    const said: RailNews[] = [];
    e.run(copy, said);
    const first = said.find((n) => n.text)?.text;
    if (first) out.push(first);
  }
  return out;
}

/** Monthly chance of a collision on a road whose single track is entirely over capacity. */
export const COLLISION_CHANCE = 0.15;

/** Monthly chance of a wreck on a line in this condition. */
export function wreckChance(condition: number): number {
  return Math.max(0, 0.55 - condition) * 0.08;
}

/** Monthly chance your men walk out when wages are cut. */
export function strikeChance(state: RailGameState): number {
  return 0.015 + (state.economy < 0.95 ? 0.02 : 0);
}

/** Whether history has something for today: an event, or a shock on the Exchange. */
export function historyDue(state: RailGameState): boolean {
  if (!datedPlay(state) || (state.sandbox && !state.sandbox.history)) return false;
  const { year, month, clock } = state;
  return historyOf(state).some((e) => e.year === year && e.month === month && e.day === clock.day && !state.events.includes(e.id)) || shocksToday(state).length > 0;
}

/** Today's history: the events, then what they do to the Exchange. Each is booked, so the month's end does not repeat it. */
export function historyToday(state: RailGameState, news: RailNews[]): void {
  timeline(state, news, state.clock.day);
  datedShocks(state, news);
}

export function strikeReviewDue(state: RailGameState): boolean {
  return datedPlay(state) && state.clock.day === 15 && !state.clock.strikeReviewed;
}

/** The original monthly probability and duration, shared by both paths. */
export function assessWageStrike(state: RailGameState, id: string, rng: Rng, news: RailNews[]): void {
  const c = state.companies[id]!;
  const rr = worldOf(state).network.railroads.get(id)!;
  if ((c.strike ?? 0) > 0 || c.controller !== PLAYER || wagePressure(c) <= 0 || !rr.segments.length
      || !rng.chance(strikeChance(state) * strikeFactor(state, id) * strikeTrait(state) * wagePressure(c) * unionStrikeFactor(c, state) * menFactor(state))) return;
  c.strike = Math.max(1, 2 + Math.floor(rng.next() * 3) + strikeLength(c));
  const g = aggrieved(c);
  const who = groupLabels(state.scenarioId)[g].toLowerCase();
  const why = scheduleBroken(c) ? 'the broken schedule' : groupPay(c, g) < -0.02 ? (wageLevel(c) < -0.02 ? 'the wage cut' : 'their pay, cut below the rest') : 'the way they are worked';
  news.push({ pop: 'strike', kind: 'event', railroad: id, text: `The ${who} strike on your ${rr.short} over ${why}, and the rest come out with them. Trains are stopped all along the line.${(c.unions ?? 'tolerate') === 'blacklist' ? ' With every leader on the blacklist, the men have nothing to lose and dig in.' : ''}` });
}

/** An independent, repeatable monthly draw for each road. Do not consume
 * the settlement's RNG, or roll another chance on every elapsed day. */
export function reviewWageStrikes(state: RailGameState, news: RailNews[]): void {
  if (!strikeReviewDue(state)) return;
  state.clock.strikeReviewed = true;
  for (const id of Object.keys(state.companies)) {
    const seed = Math.floor(hash(`${state.seed}|${state.year}|${state.month}|${id}|wage-strike`) * 0x100000000);
    assessWageStrike(state, id, new Rng(seed), news);
  }
}

/** Wrecks on worn track, and walkouts over cut wages. Mutates the state. */
export function accidents(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const world = worldOf(state);
  const { network } = world;
  for (const [id, c] of Object.entries(state.companies)) {
    const rr = network.railroads.get(id)!;
    if (c.strike && c.strike > 0) {
      c.strike -= 1;
      if (c.strike === 0 && c.controller === PLAYER) news.push({ kind: 'event', text: `The strike on your ${rr.short} peters out and the men drift back to work.` });
    } else if (!state.clock.strikeReviewed) {
      assessWageStrike(state, id, rng, news);
    }
    // Too many trains on one track make for missed meets and head-on collisions.
    if (rr.segments.length && rng.chance(COLLISION_CHANCE * overloadShare(state.density, rr, plantOf(state, id, world).capacity) * wreckFactor(c) * laborWreckFactor(c) * brakeFactor(state, id, 'collision'))) {
      const cost = Math.round((80_000 + rng.next() * 120_000) / 1000) * 1000;
      c.treasury -= cost;
      const load = (s: Parameters<typeof segmentDensity>[2]) => segmentDensity(state.density, id, s);
      const crowded = rr.segments.filter((s) => !s.double).sort((a, b) => load(b) - load(a))[0] ?? rr.segments[0]!;
      const yours = c.controller === PLAYER ? 'your ' : 'the ';
      news.push({ ...(c.controller === PLAYER ? { pop: 'wreck' as const } : {}), kind: 'event', railroad: id, text: `A head-on collision on ${yours}${rr.short} between ${network.cities.get(crowded.from)!.name} and ${network.cities.get(crowded.to)!.name}. Two trains met on the single track where a meet order went astray. Damages cost ${coin(cost)}.` });
      if (c.controller === PLAYER) state.notoriety = Math.min(100, state.notoriety + 3);
    } else if (rr.segments.length && rng.chance(wreckChance(c.condition) * wreckFactor(c) * laborWreckFactor(c) * brakeFactor(state, id, 'wreck'))) {
      const cost = Math.round((50_000 + rng.next() * 100_000) / 1000) * 1000;
      c.treasury -= cost;
      const seg = rr.segments[Math.floor(rng.next() * rr.segments.length)]!;
      const where = network.cities.get(rng.chance(0.5) ? seg.from : seg.to)!.name;
      const yours = c.controller === PLAYER ? 'your ' : 'the ';
      news.push({ ...(c.controller === PLAYER ? { pop: 'wreck' as const } : {}), kind: 'event', text: `A wreck on ${yours}${rr.short} near ${where}. Rotten ties spread the rails under an express. Damages and repairs cost ${coin(cost)}.` });
      if (c.controller === PLAYER) state.notoriety = Math.min(100, state.notoriety + 3);
      // Men killed on a road that skimps on safety do not go quietly back to work.
      if (c.controller === PLAYER && wreckFactor(c) >= 1.25 && !(c.strike ?? 0) && hash(`${state.seed}|${id}|${state.year}|${state.month}|walkout`) < INJURY_STRIKE) {
        c.strike = 1 + Math.floor(hash(`${state.seed}|${id}|${state.year}|${state.month}|walkout-len`) * 2);
        news.push({ pop: 'strike', kind: 'event', railroad: id, text: `The trainmen of your ${rr.short} walk out over the men killed near ${where}. They say the road will not pay for brakes or watchmen, and they will not run it until it does.` });
      }
    }
  }
}

/** Chance the men walk out after a wreck on a road that skimps on safety. */
export const INJURY_STRIKE = 0.35;

/** How a strike cuts a line's working this month: 1 is a normal month. */
export function strikeEffect(strike: number | undefined): number {
  return strike && strike > 0 ? 0.35 : 1;
}

/** Cut wages save this much of the running costs. */
export const WAGE_CUT_SAVING = 0.08;
