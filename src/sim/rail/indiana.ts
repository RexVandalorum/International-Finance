import { trackPrice } from './railPrice';
import { bondOffer, CHARTER_COST, CHARTER_MONTHS, MAX_SURVEY_MILES, rivalRoute, survey, surveyProblem } from './building';
import { chartersNeeded } from './charters';
import { BOARD, PLAYER } from './control';
import { hash } from './executives';
import { absorb, renameRoad } from './merger';
import { coin } from './money';
import { BOND_INTEREST } from './operations';
import { bondRoom, openingRate, PAR, PAYOUT, receivershipLimit, recordDeal, shortName, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { baronActive } from './rivals';
import { pledge, pledgesMonth, townsVote } from './pledges';
import { foundRoad } from './promoters';
import { rivalTerminal } from './terminals';
import type { Baron, City, Gauge, Railroad } from './types';

// Railroad fever in Indiana, 1840 to 1869. Three things happen here that
// happen nowhere else in the game.
//
// The roads of history are got up on their dates: the Terre Haute and
// Richmond in 1847, the New Albany and Salem the same year, the Bellefontaine,
// the Peru, the Lafayette, the Evansville road and the six-foot Ohio and
// Mississippi after them, and the eastern trunk lines' feeders from Toledo,
// Lima and Columbus in the fifties. Each is chartered with a route, and builds
// it a leg at a time as its money allows. A road that cannot pay for its next
// leg goes into floating debt like any other, and to a receiver.
//
// Between them come the schemes. In a fever year every county seat holds a
// railroad meeting, and a company is chartered from it to somewhere grand:
// Chicago, the lake, the Ohio, the East. Its capital is mostly farmers'
// notes, its cash a fraction of what one leg will cost, and the county votes
// it bonds until the constitution of 1851 forbids that. Some are honest and
// fail; some are honest and are built; and some are got up by strangers who
// mean to leave town with the subscriptions before a rail is laid. A road you
// control cannot be robbed that way, and the papers give fair warning of who
// is behind each one. In hard times the schemes nobody has built are given
// up, and their stock is waste paper.
//
// And the roads are consolidated: the weak into the strong, the bankrupt into
// whoever will take them, and in the sixties all of them, one by one, into the
// western divisions of the Pennsylvania, the New York Central and the lake
// shore roads.
//
// Every chance is drawn from the game's seed and the date, so nothing here
// disturbs the running dice of the rest of the month.

export { INDIANA, isIndiana } from './era';
import { INDIANA } from './era';

/** What the game remembers of each road got up here. */
export interface Scheme {
  /** The line it means to build, city by city. */
  route: string[];
  /** Branches it means to build after, each city by city from a station on its line. */
  more?: string[][];
  /** A road of history, as opposed to a scheme of the fever. */
  historic?: boolean;
  /** When its promoters mean to leave town with the money, as year × 12 + month; gone once they have, or been stopped. */
  bolts?: number;
  /** Year × 12 + month it was got up. */
  born: number;
  /** Who got it up, in words. */
  promoter: string;
  /** Got up by a stranger to the town rather than its own people. */
  stranger?: boolean;
  /** Legs it has let contracts for, as from|to, so a second try reads as one. */
  tried?: string[];
}

export interface IndianaState {
  schemes: Record<string, Scheme>;
  /** Historic foundings and consolidations already done or passed by. */
  done: string[];
  /** Months left of a reckoning after a panic, when subscribers cannot pay their calls. */
  reckoning?: number;
  /** Roads robbed, given up and consolidated, for the papers' tallies. */
  tally?: { robbed: number; abandoned: number; consolidated: number };
  /** Your lines the towns have already heard of, as railroad|from|to. */
  heard?: string[];
  /** Towns getting up a road of their own to answer one of yours, and when. */
  answers?: { town: string; due: number; against: string }[];
  /** When a town last answered, and how many have in all. */
  lastAnswer?: number;
  answered?: number;
}

const ym = (y: number, m: number) => y * 12 + m;
const now = (s: RailGameState) => ym(s.year, s.month);

function luck(state: RailGameState, what: string): number {
  return hash(`${state.seed}|indiana|${state.year}|${state.month}|${what}`);
}

/** The dated history runs only in the scenario's own years. */
function historyOn(state: RailGameState): boolean {
  return (!state.sandbox || state.sandbox.history) && !(state.sandbox?.shift ?? 0);
}

function indianaOf(state: RailGameState): IndianaState {
  return (state.indiana ??= { schemes: {}, done: [] });
}

const money = (x: number) => `${coin(x)}`;

/** Miles as the crow flies. */
function crow(a: City, b: City): number {
  const r = Math.PI / 180;
  const x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 3959;
}

// ---------------------------------------------------------------------------
// The roads of history.

export interface Founding {
  id: string;
  year: number;
  month: number;
  name: string;
  short: string;
  /** The baron who gets it up, if any; otherwise a local board. */
  baron?: string;
  control: string;
  /** Capital subscribed, and the share of it paid in cash. */
  capital: number;
  paid: number;
  /** What the counties along the line vote in bonds. */
  county?: number;
  gauge?: Gauge;
  route: string[];
  /** Branches it means to build after the main line, each from a station on it. */
  more?: string[][];
  blurb: string;
  news: string;
}

/** Track a road brings in finished on a date: a trunk line come over the mountains from beyond the map. */
export interface Arrival {
  from: string;
  to: string;
  miles: number;
}

/** A road already on the map that takes up its route on a date, with fresh subscriptions. */
export interface Revival {
  id: string;
  year: number;
  month: number;
  /** New money paid in. */
  raise: number;
  route: string[];
  more?: string[][];
  news: string;
  rename?: string;
  /** Track that opens with the news, built beyond the map. */
  track?: Arrival[];
  /** Its own name in the record, where the road has more than one revival. */
  key?: string;
}

const M = 1_000_000;

export const FOUNDINGS: Founding[] = [
  {
    id: 'peru-indianapolis', year: 1846, month: 1, name: 'Peru and Indianapolis Railroad', short: 'Peru & Indianapolis', control: 'A Peru and Noblesville board',
    capital: 0.6 * M, paid: 0.25, county: 0.08 * M, route: ['indianapolis', 'noblesville', 'kokomo', 'peru'],
    blurb: 'Chartered to join the capital to the Wabash and Erie Canal at Peru. It means to lay wooden rails capped with strap iron, because it cannot afford anything else.',
    news: 'The legislature charters the Peru and Indianapolis Railroad, from the capital north through Noblesville to the canal at Peru. The subscription books are open at every crossroads store along the line.',
  },
  {
    id: 'terre-haute-richmond', year: 1847, month: 1, baron: 'rose', name: 'Terre Haute and Richmond Railroad', short: 'Terre Haute & Richmond', control: 'Chauncey Rose, president',
    capital: 1.0 * M, paid: 0.7, route: ['terre-haute', 'greencastle', 'indianapolis'],
    blurb: 'Chartered to cross the state from the Wabash to the Ohio line, and meant by its president to run only as far as Indianapolis, where the money is. Built cheaply on easy ground, and run by a man who reads every bill.',
    news: 'Chauncey Rose of Terre Haute gets his charter for the Terre Haute and Richmond Railroad, and heads the subscription with his own money. The line is to run east through Greencastle to the capital.',
  },
  {
    id: 'new-albany-salem', year: 1847, month: 7, baron: 'brooks', name: 'New Albany and Salem Railroad', short: 'New Albany & Salem', control: 'James Brooks and the New Albany merchants',
    capital: 1.0 * M, paid: 0.3, county: 0.2 * M, route: ['new-albany', 'salem', 'bedford', 'bloomington', 'greencastle', 'crawfordsville', 'lafayette', 'michigan-city'],
    blurb: 'Chartered to run thirty-five miles into the knobs and meant to run nearly three hundred, from the Ohio across the whole length of the state to Lake Michigan. New Albany will pay for it with bonds, and so will every county it touches.',
    news: 'The New Albany and Salem Railroad is organized at New Albany, with James Brooks in the chair. The county votes it two hundred thousand dollars of bonds before a mile is surveyed.',
  },
  {
    id: 'jeffersonville', year: 1848, month: 1, name: 'Jeffersonville Railroad', short: 'Jeffersonville', control: 'A Jeffersonville board, with Louisville money behind it',
    capital: 0.8 * M, paid: 0.5, route: ['jeffersonville', 'columbus'],
    blurb: 'Louisville\'s road into Indiana, from the ferry at Jeffersonville to the Madison road at Columbus. Its trains will run over the Madison company\'s rails to the capital, and take its traffic away from Madison as they go.',
    news: 'The old Ohio and Indianapolis charter is taken up by Jeffersonville and Louisville men as the Jeffersonville Railroad, to run north to Columbus and meet the Madison road there.',
  },
  {
    id: 'lafayette-indianapolis', year: 1848, month: 2, name: 'Lafayette and Indianapolis Railroad', short: 'Lafayette & Indianapolis', control: 'A Lafayette board',
    capital: 0.7 * M, paid: 0.4, county: 0.1 * M, route: ['indianapolis', 'lebanon', 'lafayette'],
    blurb: 'Sixty-four miles across the flat wet prairie of Boone County from the capital to the canal at Lafayette. Cheap to build, if the ground will hold the ties.',
    news: 'Lafayette men get up the Lafayette and Indianapolis Railroad, to cross the Boone County prairie to the capital. Tippecanoe County subscribes a hundred thousand dollars.',
  },
  {
    id: 'ohio-mississippi', year: 1848, month: 3, gauge: 'broad', name: 'Ohio and Mississippi Railroad', short: 'Ohio & Mississippi', control: 'A Cincinnati and New York board',
    capital: 3.0 * M, paid: 0.3, county: 0.2 * M, route: ['cincinnati', 'lawrenceburg', 'north-vernon', 'vincennes', 'olney'],
    blurb: 'A straight line from Cincinnati to St. Louis, laid on a gauge of six feet so that no other road\'s cars can use it. Eastern capital, an engineer who promises everything, and the longest road in the West.',
    news: 'The Ohio and Mississippi Railroad is chartered in Indiana, to carry a six-foot track from Cincinnati through Lawrenceburg and Vincennes to the Illinois line and St. Louis. New York capitalists take a third of the stock.',
  },
  {
    id: 'bellefontaine', year: 1848, month: 5, baron: 'smith', name: 'Indianapolis and Bellefontaine Railroad', short: 'Bellefontaine', control: 'Oliver H. Smith, president',
    capital: 1.0 * M, paid: 0.35, county: 0.12 * M, route: ['indianapolis', 'anderson', 'muncie', 'union-city', 'bellefontaine'],
    blurb: 'The Bee Line, a road as straight as a bee flies from Indianapolis to the Ohio line, where Cleveland roads will meet it and carry the traffic to the lake and the Erie Canal.',
    news: 'Oliver H. Smith opens the books of the Indianapolis and Bellefontaine Railroad at Indianapolis, for a straight line north east through Anderson and Muncie to the Ohio line. The farmers pay in notes, a few shares at a time.',
  },
  {
    id: 'evansville-illinois', year: 1849, month: 1, name: 'Evansville and Illinois Railroad', short: 'Evansville & Illinois', control: 'An Evansville board',
    capital: 0.8 * M, paid: 0.35, county: 0.15 * M, route: ['evansville', 'princeton', 'vincennes', 'terre-haute'],
    blurb: 'Evansville\'s road north up the Wabash valley, meant to meet the canal and to bring the Wabash trade down to the Ohio, wherever the canal company would rather it went.',
    news: 'Evansville gets up the Evansville and Illinois Railroad, to run north through Princeton to Vincennes and the coal country beyond. Vanderburgh County votes it bonds.',
  },
  {
    id: 'cincinnati-hamilton-dayton', year: 1849, month: 3, name: 'Cincinnati, Hamilton and Dayton Railroad', short: 'Cincinnati, Ham. & Dayton', control: 'A Cincinnati board',
    capital: 1.2 * M, paid: 0.6, route: ['cincinnati', 'dayton'],
    blurb: 'Up the Miami valley from Cincinnati to Dayton, alongside the canal. A sound road in rich country.',
    news: 'The Cincinnati, Hamilton and Dayton Railroad lets its contracts for the line up the Miami valley.',
  },
  {
    id: 'columbus-piqua', year: 1849, month: 8, name: 'Columbus, Piqua and Indiana Railroad', short: 'Columbus, Piqua & Ind.', control: 'A Columbus board',
    capital: 1.4 * M, paid: 0.3, route: ['columbus-oh', 'union-city'],
    blurb: 'A road from the Ohio capital due west through Urbana and Piqua to the Indiana line at Union City. The Pennsylvania men watch it closely, for it is the straight road from Pittsburgh to Indianapolis.',
    news: 'The Columbus, Piqua and Indiana Railroad is organized at Columbus to build west to the Indiana line at Union City.',
  },
  {
    id: 'dayton-western', year: 1850, month: 6, name: 'Dayton and Western Railroad', short: 'Dayton & Western', control: 'A Dayton board',
    capital: 0.5 * M, paid: 0.5, route: ['dayton', 'richmond'],
    blurb: 'Forty miles from Dayton to Richmond and the Indiana line, to meet whatever road Indiana builds east from its capital.',
    news: 'Dayton men charter the Dayton and Western Railroad to run to Richmond and the Indiana line.',
  },
  {
    id: 'ohio-indiana', year: 1850, month: 9, name: 'Ohio and Indiana Railroad', short: 'Ohio & Indiana', control: 'A board of Pittsburgh and Crestline men',
    capital: 1.5 * M, paid: 0.4, route: ['lima', 'fort-wayne'],
    blurb: 'The Pittsburgh road\'s way west, from Crestline across the Black Swamp by Lima to Fort Wayne. Pittsburgh money and Pittsburgh iron.',
    news: 'The Ohio and Indiana Railroad is organized to carry the Pittsburgh road west from Crestline through Lima to Fort Wayne.',
  },
  {
    id: 'indiana-central', year: 1851, month: 2, name: 'Indiana Central Railway', short: 'Indiana Central', control: 'An Indianapolis and Richmond board',
    capital: 0.9 * M, paid: 0.5, county: 0.1 * M, route: ['indianapolis', 'greenfield', 'richmond'],
    blurb: 'The National Road by rail, due east from the capital through Greenfield and Knightstown to Richmond, to meet the Dayton road at the Ohio line.',
    news: 'The Indiana Central Railway is organized to build from Indianapolis east along the National Road to Richmond.',
  },
  {
    id: 'fort-wayne-chicago', year: 1852, month: 5, name: 'Fort Wayne and Chicago Railroad', short: 'Fort Wayne & Chicago', control: 'A Fort Wayne board, with Pittsburgh friends',
    capital: 2.0 * M, paid: 0.25, county: 0.15 * M, route: ['fort-wayne', 'warsaw', 'plymouth', 'valparaiso', 'chicago'],
    blurb: 'A hundred and fifty miles across the empty lake country of northern Indiana, from Fort Wayne to Chicago. Nobody lives along it, and the Pennsylvania men who are behind it do not care. They want Chicago.',
    news: 'The Fort Wayne and Chicago Railroad is chartered to carry the Pittsburgh road from Fort Wayne across northern Indiana to Chicago.',
  },
  {
    id: 'toledo-wabash', year: 1853, month: 4, name: 'Toledo and Illinois Railroad', short: 'Toledo & Illinois', control: 'A Toledo board, with New York bondholders',
    capital: 2.0 * M, paid: 0.3, route: ['toledo', 'fort-wayne', 'wabash', 'logansport', 'lafayette', 'danville'],
    blurb: 'A railroad down the length of the Wabash and Erie Canal, beside it all the way, from Toledo to Lafayette and the Illinois line. It means to ruin the canal, and has a fair chance of ruining itself first.',
    news: 'The Toledo and Illinois Railroad and its Indiana partner, the Lake Erie, Wabash and St. Louis, are got up to build beside the canal from Toledo to the Illinois line. The canal trustees protest to the legislature.',
  },
  {
    id: 'cincinnati-chicago', year: 1853, month: 8, name: 'Cincinnati, Logansport and Chicago Railway', short: 'Cincinnati & Chicago', control: 'A Richmond and Logansport board',
    capital: 1.2 * M, paid: 0.25, county: 0.1 * M, route: ['richmond', 'new-castle', 'anderson', 'kokomo', 'logansport'],
    blurb: 'A road diagonally across the state from Richmond to Logansport, on the way from Cincinnati to Chicago. It has the longest name and the least money of any road in Indiana.',
    news: 'The Cincinnati, Logansport and Chicago Railway is organized to cross the state from Richmond to Logansport by New Castle, Anderson and Kokomo.',
  },
  {
    id: 'terre-haute-alton', year: 1854, month: 3, name: 'Terre Haute, Alton and St. Louis Railroad', short: 'Terre Haute & Alton', control: 'A Terre Haute and Alton board',
    capital: 1.2 * M, paid: 0.3, route: ['terre-haute', 'mattoon'],
    blurb: 'West from Terre Haute across the Illinois prairie towards Alton and St. Louis, to carry Chauncey Rose\'s traffic on to the Mississippi.',
    news: 'The Terre Haute, Alton and St. Louis Railroad lets its first contracts west of Terre Haute.',
  },
  {
    id: 'indianapolis-vincennes', year: 1865, month: 6, baron: 'thomson', name: 'Indianapolis and Vincennes Railroad', short: 'Indianapolis & Vincennes', control: 'General Burnside, president, for the Pennsylvania',
    capital: 2.0 * M, paid: 0.6, route: ['indianapolis', 'vincennes'],
    blurb: 'The first Indiana road built by an eastern trunk line from the start, with Pennsylvania money, a general for president, and a line down the White River valley to the lower Wabash.',
    news: 'General Ambrose Burnside, lately of the Army of the Potomac, is made president of the Indianapolis and Vincennes Railroad. The money behind it is the Pennsylvania\'s.',
  },
];

export const REVIVALS: Revival[] = [
  {
    id: 'madison-indianapolis', year: 1842, month: 3, raise: 0.25 * M, route: ['north-vernon', 'columbus', 'franklin', 'indianapolis'],
    news: 'The new Madison and Indianapolis company opens its books to carry the state\'s line on from Vernon to the capital. Merchants along the line subscribe in pork, wheat and promises.',
  },
  // The neighbours' roads of the hard years, building slowly on what their states and cities can still pay.
  {
    id: 'michigan-central', key: 'mc-state', year: 1840, month: 4, raise: 0.18 * M, route: ['ann-arbor', 'dexter-mi', 'chelsea-mi', 'jackson-mi', 'albion-mi', 'marshall-mi', 'battle-creek', 'galesburg-mi', 'kalamazoo'],
    news: 'The Michigan legislature finds the money for another season on its Central road, west from Ann Arbor toward Jackson and Kalamazoo. The contractors are paid in state scrip.',
  },
  {
    id: 'little-miami', year: 1840, month: 5, raise: 0.6 * M, route: ['cincinnati', 'morrow-oh', 'waynesville-oh', 'xenia'],
    news: 'Cincinnati lends its credit to the Little Miami, and the company lets contracts up the valley toward Xenia.',
  },
  {
    id: 'mad-river', key: 'mad-river-1', year: 1840, month: 6, raise: 0.1 * M, route: ['bellevue-oh', 'tiffin', 'carey-oh', 'kenton-oh', 'bellefontaine', 'west-liberty', 'urbana-oh', 'springfield-oh'],
    news: 'The Mad River and Lake Erie raises what it can in Sandusky to carry its line south from Bellevue to Tiffin.',
  },
  {
    id: 'little-miami', key: 'little-miami-2', year: 1845, month: 6, raise: 0.15 * M, route: ['cincinnati', 'morrow-oh', 'waynesville-oh', 'xenia', 'springfield-oh'],
    news: 'The Little Miami, earning well up its valley, carries its line on from Xenia to Springfield, where the Mad River road is to meet it.',
  },
  {
    id: 'mad-river', key: 'mad-river-2', year: 1846, month: 4, raise: 0.4 * M, route: ['bellevue-oh', 'tiffin', 'carey-oh', 'kenton-oh', 'bellefontaine', 'west-liberty', 'urbana-oh', 'springfield-oh'],
    news: 'The Mad River road, stalled for years, finds new money in New York and pushes south again for Urbana and Springfield.',
  },
  {
    id: 'michigan-central', key: 'mc-forbes', year: 1846, month: 9, raise: 2 * M, route: ['ann-arbor', 'dexter-mi', 'chelsea-mi', 'jackson-mi', 'albion-mi', 'marshall-mi', 'battle-creek', 'galesburg-mi', 'kalamazoo', 'niles', 'michigan-city', 'chicago'],
    news: 'The Boston men put two millions into the Michigan Central. They mean to relay it with heavy iron and carry it from Kalamazoo round the bottom of the lake to Chicago, and Indiana will have to give them a charter.',
  },
  {
    id: 'michigan-southern', year: 1847, month: 1, raise: 1.2 * M, route: ['adrian', 'hillsdale', 'elkhart', 'south-bend', 'laporte', 'chicago'],
    news: 'The Litchfields put a million into the Michigan Southern and send their engineers west from Hillsdale to find a way round the bottom of the lake. Indiana will have to give them a charter.',
  },
  {
    id: 'lawrenceburg-indianapolis', year: 1851, month: 2, raise: 0.6 * M, route: ['lawrenceburg', 'greensburg', 'shelbyville', 'indianapolis'], rename: 'Lawrenceburg and Upper Mississippi Railroad',
    news: 'The old Lawrenceburg and Indianapolis charter is revived as the Lawrenceburg and Upper Mississippi, with Cincinnati money in it, to build at last from the Ohio to the capital by Greensburg and Shelbyville.',
  },
];

/** Consolidations, leases and new names, on their dates. */
export interface Union {
  key: string;
  year: number;
  month: number;
  buyer: string;
  target?: string;
  rename?: string;
  /** A trunk line's baron who takes the road on lease. */
  lessee?: string;
  text: string;
}

export const UNIONS: Union[] = [
  { key: 'ms-ek', year: 1849, month: 6, buyer: 'michigan-southern', target: 'erie-kalamazoo', text: 'The Michigan Southern takes the Erie and Kalamazoo on a perpetual lease, and with it the way into Toledo.' },
  { key: 'icin-name', year: 1853, month: 3, buyer: 'lawrenceburg-indianapolis', rename: 'Indianapolis and Cincinnati Railroad', text: 'The Lawrenceburg road takes the name it has always meant to deserve, the Indianapolis and Cincinnati.' },
  { key: 'msni-name', year: 1855, month: 4, buyer: 'michigan-southern', rename: 'Michigan Southern and Northern Indiana Railroad', text: 'The Michigan Southern and its Indiana company are joined as the Michigan Southern and Northern Indiana.' },
  { key: 'pfwc', year: 1856, month: 8, buyer: 'ohio-indiana', target: 'fort-wayne-chicago', rename: 'Pittsburgh, Fort Wayne and Chicago Railroad', text: 'Consolidation. The Ohio and Indiana, the Fort Wayne and Chicago and the Ohio and Pennsylvania are made one company, the Pittsburgh, Fort Wayne and Chicago, under Pittsburgh management, from the Monongahela to Lake Michigan.' },
  { key: 'tww-name', year: 1858, month: 10, buyer: 'toledo-wabash', rename: 'Toledo, Wabash and Western Railway', text: 'The Toledo road and its Indiana partner come out of the courts as one company, the Toledo, Wabash and Western, owned by the men who held its bonds.' },
  { key: 'cic', year: 1864, month: 6, buyer: 'columbus-piqua', target: 'indiana-central', rename: 'Columbus and Indianapolis Central Railway', text: 'Consolidation. The Columbus and Indianapolis and the Indiana Central are made one road from the Ohio capital to the Indiana capital.' },
  { key: 'thi-name', year: 1865, month: 3, buyer: 'terre-haute-richmond', rename: 'Terre Haute and Indianapolis Railroad', text: 'The Terre Haute and Richmond, which never went near Richmond, takes the name of the two towns it joins, the Terre Haute and Indianapolis.' },
  { key: 'jmi', year: 1866, month: 4, buyer: 'jeffersonville', target: 'madison-indianapolis', rename: 'Jeffersonville, Madison and Indianapolis Railroad', text: 'Consolidation. The Jeffersonville road swallows the old Madison and Indianapolis, the first railroad in Indiana. Madison\'s monopoly lasted five years, and its company outlived it by fourteen.' },
  { key: 'icl', year: 1867, month: 6, buyer: 'lawrenceburg-indianapolis', target: 'lafayette-indianapolis', rename: 'Indianapolis, Cincinnati and Lafayette Railroad', text: 'Consolidation. The Indianapolis and Cincinnati and the Lafayette road are joined as one line from the Ohio to the Wabash through the capital.' },
  { key: 'panhandle', year: 1868, month: 2, buyer: 'columbus-piqua', target: 'cincinnati-chicago', rename: 'Columbus, Chicago and Indiana Central Railway', lessee: 'thomson', text: 'Consolidation. The Columbus and Indianapolis Central and the Chicago and Great Eastern are made one company of six hundred miles, and the Pennsylvania takes it, through its Pan Handle road, as the western end of its line from Pittsburgh.' },
  { key: 'bee-line', year: 1868, month: 5, buyer: 'bellefontaine', rename: 'Cleveland, Columbus, Cincinnati and Indianapolis Railway', text: 'The Bee Line is made one company from Cleveland to Indianapolis, with Cleveland men in charge of all of it.' },
  { key: 'pfwc-lease', year: 1869, month: 7, buyer: 'ohio-indiana', lessee: 'thomson', text: 'The Pennsylvania Railroad takes the Pittsburgh, Fort Wayne and Chicago on a lease of nine hundred and ninety-nine years, at twelve percent on its stock. Pittsburgh to Chicago is one road.' },
  { key: 'lsms-name', year: 1869, month: 8, buyer: 'michigan-southern', rename: 'Lake Shore and Michigan Southern Railway', text: 'The roads from Buffalo by the lake shore to Toledo and Chicago are joined as the Lake Shore and Michigan Southern.' },
  { key: 'lnac-name', year: 1869, month: 10, buyer: 'new-albany-salem', rename: 'Louisville, New Albany and Chicago Railway', text: 'The old New Albany and Salem, three times reorganized, takes the name of the Louisville, New Albany and Chicago.' },
  { key: 'lsms-vanderbilt', year: 1869, month: 11, buyer: 'michigan-southern', lessee: 'vanderbilt', text: 'LeGrand Lockwood, ruined on Black Friday, must sell his Lake Shore shares, and Commodore Vanderbilt buys them. The Lake Shore is the New York Central\'s road to Chicago.' },
];

/**
 * A scenario's railroad fever: the roads of history got up on their dates, the
 * old charters revived, the consolidations and leases, the towns that hold
 * railroad meetings and the places their schemes are chartered to.
 */
export interface FeverPack {
  foundings: Founding[];
  revivals: Revival[];
  unions: Union[];
  /** The states whose towns get up schemes of their own. */
  home: string[];
  /** The places worth naming a railroad after. */
  grand: string[];
  /** The price of labour, fuel and iron by year, against the trunk line years. */
  prices: [number, number][];
  /** Roads too great for the fever's chance consolidations to swallow, beyond those history consolidates. */
  kept?: string[];
}

/** Each fever scenario's pack, by scenario id. Other modules add theirs (gateway.ts). */
export const PACKS: Record<string, FeverPack> = {};

const packOf = (state: { scenarioId: string }): FeverPack | undefined => PACKS[state.scenarioId];

/** Roads whose fate history has fixed: the fever's consolidations leave them alone. */
const scripted = new Map<FeverPack, Set<string>>();
function scriptedIn(pack: FeverPack): Set<string> {
  let s = scripted.get(pack);
  if (!s) scripted.set(pack, (s = new Set([...pack.unions.flatMap((u) => (u.target ? [u.target, u.buyer] : [u.buyer])), ...(pack.kept ?? [])])));
  return s;
}

function newCompany(state: RailGameState, shares: number, holder: string, stake: number, treasury: number): CompanyState {
  return {
    shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [], rateIndex: openingRate(state), topFlows: [],
    controller: holder, stakes: holder === PLAYER ? {} : { [holder]: stake }, condition: 1, maintenance: 'normal', payout: PAYOUT, meetingMonth: state.month,
    challenge: false, canvassed: false, treasury, bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0, founded: true,
  };
}

function found(state: RailGameState, f: Founding, news: RailNews[]): void {
  const { network, scenario } = worldOf(state);
  if (state.companies[f.id] || !f.route.every((c) => network.cities.has(c))) return;
  const shares = Math.round(f.capital / PAR);
  const baron = f.baron ? scenario.barons.find((b) => b.id === f.baron) : undefined;
  const mine = !!baron && state.playingAs === baron.id;
  const active = !!baron && (mine || baronActive(state, baron));
  let holder = BOARD;
  let stake = Math.round(shares * 0.15);
  if (active && mine) {
    // You are the man of history: you take his place at the head of the road, with as large a stake as you can pay for.
    stake = Math.min(Math.round(shares * 0.3), Math.floor(Math.max(0, state.cash) / PAR));
    state.cash -= stake * PAR;
    state.holdings[f.id] = (state.holdings[f.id] ?? 0) + stake;
    holder = PLAYER;
  } else if (active) {
    stake = Math.min(Math.round(shares * 0.3), Math.floor(Math.max(0, state.baronCash[baron!.id] ?? 0) / PAR));
    state.baronCash[baron!.id] = (state.baronCash[baron!.id] ?? 0) - stake * PAR;
    holder = baron!.id;
  }
  const county = countyAid(state, f.county ?? 0);
  const treasury = Math.round(f.capital * f.paid);
  state.founded.push({
    id: f.id, name: f.name, short: f.short, gauge: f.gauge ?? 'standard', chartered: state.year, control: f.control,
    ...(holder !== BOARD && holder !== PLAYER ? { baron: holder } : {}), stock: f.capital, bonds: 0, insiders: stake / shares, condition: 1, segments: [], blurb: f.blurb,
  });
  state.companies[f.id] = newCompany(state, shares, holder, stake, treasury);
  if (holder === PLAYER && stake > 0) recordDeal(state, { side: 'buy', id: f.id, qty: stake, amount: stake * PAR });
  indianaOf(state).schemes[f.id] = { route: f.route, ...(f.more ? { more: f.more } : {}), historic: true, born: now(state), promoter: f.control };
  // The county bonds come in over the year, if the county pays them.
  if (county > 0) pledge(state, f.id, network.cities.get(f.route[0]!)!.name, county);
  news.push({ kind: 'building', railroad: f.id, text: `${f.news}${county > 0 ? ` The counties vote ${money(county)} in bonds.` : ''}${mine ? ` The road is yours to run.` : ''}` });
}

/** The constitution of 1851 forbids the state to lend its credit, and the counties may give only what they pay in cash. */
export const CONSTITUTION = ym(1851, 11);

/** How freely a state's towns vote aid: less under Indiana's new constitution, more where an aid act is in force. */
export function aidFactor(state: RailGameState, st: string): number {
  const constitution = st === 'Indiana' && now(state) >= CONSTITUTION ? 0.6 : 1;
  return constitution * ((state.aidActs?.[st] ?? 0) > 0 ? 1.5 : 1);
}

/** County bonds for a new road: freely voted before the constitution of 1851, and rarely after it, when the county must pay cash. */
function countyAid(state: RailGameState, wanted: number): number {
  if (wanted <= 0) return 0;
  return state.year < 1852 ? wanted : Math.round((wanted * 0.15) / 1000) * 1000;
}

// ---------------------------------------------------------------------------
// The fever.

/** How hot the railroad fever runs in a year, from nothing to a mania. */
const FEVER: [number, number][] = [
  [1840, 0.2], [1842, 0.35], [1844, 0.4], [1846, 0.45], [1847, 0.5], [1849, 0.8], [1850, 0.95], [1853, 1], [1854, 0.75],
  [1855, 0.35], [1857.5, 0.3], [1857.7, 0.04], [1860, 0.1], [1861.3, 0.03], [1863, 0.15], [1865, 0.4], [1867, 0.55], [1869.9, 0.6],
];

export function fever(year: number): number {
  if (year <= FEVER[0]![0]) return FEVER[0]![1];
  for (let i = 1; i < FEVER.length; i++) {
    const [y1, v1] = FEVER[i]!;
    if (year <= y1) {
      const [y0, v0] = FEVER[i - 1]!;
      return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
    }
  }
  return FEVER[FEVER.length - 1]![1];
}

/** Monthly chance of a new scheme at full fever and an ordinary market. */
export const SCHEME_CHANCE = 0.3;
/** Towns that may try in a month before the scheme is given up. */
export const SCHEME_TRIES = 3;
/** Most schemes of the fever alive at once. */
export const MAX_SCHEMES = 16;
/** Chance a scheme got up by local men is a swindle, and one got up by a stranger. */
export const LOCAL_SWINDLE = 0.08;
export const STRANGER_SWINDLE = 0.55;

/** The places worth naming a railroad after, in Indiana. */
const GRAND = ['chicago', 'cincinnati', 'toledo', 'louisville', 'michigan-city', 'columbus-oh', 'bellefontaine', 'lima', 'danville', 'olney', 'mattoon', 'evansville', 'madison', 'indianapolis', 'fort-wayne', 'lafayette', 'terre-haute', 'dayton'];

const LOCALS = [
  'the merchants of {A}', 'a railroad meeting at the {A} courthouse', 'the county commissioners and leading men of {A}', 'the millers and pork packers of {A}',
  'a convention of farmers along the line', 'the Methodist and Presbyterian ministers of {A}', 'the bank cashier and the editor of the {A} paper',
];

const STRANGERS = [
  'Colonel Hiram Pettengill, lately of New Orleans', 'Major Asa Boggs of Cincinnati, who says he built half the roads in Ohio', 'Dr. Elias Throckmorton, a physician no one in {A} has consulted',
  'the Honorable Lucius Fairweather of New York', 'General Amos Q. Higbee, of no particular army', 'Judge Ransom Tuttle, who arrived in {A} last month', 'Captain Orrin Blodgett, a steamboat man between boats',
  'Mr. Silas Gookin, a New York broker with letters from everyone', 'Professor Thaddeus Quill, engineer, of Philadelphia',
];

const FORMS = [
  '{A} and {B} Railroad', '{A} and {B} Rail Road', '{A}, {M} and {B} Railroad', '{A} and {B} Air Line Railroad', '{A} and {B} Straight Line Railroad',
  '{A} and {B} Junction Railroad', '{B} and {A} Railroad', '{A} and {B} Short Line', '{A}, {B} and Great Western Railroad', '{A}, {B} and Atlantic Railroad',
  '{A} and Mississippi Railroad', '{A} and Lake Michigan Railroad', '{A} and Ohio River Railroad', '{A}, {B} and Pacific Railroad',
];

const fill = (s: string, a: string, b: string, m: string) => s.replaceAll('{A}', a).replaceAll('{B}', b).replaceAll('{M}', m);

/** The towns a scheme means to string together on its way from one to the other. */
function routeBetween(cities: City[], from: City, to: City): string[] {
  const route = [from];
  let at = from;
  for (let k = 0; k < 6; k++) {
    const left = crow(at, to);
    if (left <= 75) break;
    // The next town that brings the line closer, neither too near nor too far.
    const next = cities
      .filter((c) => !route.includes(c) && c !== to)
      .map((c) => ({ c, step: crow(at, c), gain: left - crow(c, to) }))
      .filter((x) => x.step >= 18 && x.step <= 75 && x.gain > x.step * 0.5)
      .sort((x, y) => y.gain / y.step - x.gain / x.step)[0];
    if (!next) break;
    route.push(next.c);
    at = next.c;
  }
  route.push(to);
  return route.map((c) => c.id);
}

/**
 * A baron charters a road of his own to win a route bonus bill: the towns
 * strung between the bill's two ends, built a leg at a time like a road of
 * history. He takes up to three tenths of the stock, as much as he can pay
 * for, and runs it. Its id, or null when he has not the money or the line
 * cannot be surveyed. Mutates the state.
 */
export function foundForBill(state: RailGameState, baron: Baron, from: string, to: string, news: RailNews[]): string | null {
  const { network } = worldOf(state);
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b) return null;
  const route = routeBetween([...network.cities.values()].filter((c) => !c.edge), a, b);
  const legs = route.slice(1).map((c, i) => survey(network, route[i]!, c, undefined, state.year, trackPrice(state, 'line', [route[i]!, c])));
  if (legs.some((s) => !s || s.barred || s.miles > MAX_SURVEY_MILES)) return null;
  const total = legs.reduce((sum, s) => sum + s!.cost, 0);
  const capital = Math.max(300_000, Math.round((total * 0.5) / 100_000) * 100_000);
  const shares = Math.round(capital / PAR);
  const stake = Math.min(Math.round(shares * 0.3), Math.floor((Math.max(0, state.baronCash[baron.id] ?? 0) * 0.8) / PAR));
  if (stake < shares * 0.05) return null;
  state.baronCash[baron.id] = (state.baronCash[baron.id] ?? 0) - stake * PAR;
  const id = `bill-${state.nextId++}`;
  const taken = new Set([...network.railroads.values()].map((r) => r.name));
  const name = [`${a.name} and ${b.name} Railroad`, `${b.name} and ${a.name} Railroad`, `${a.name}, ${b.name} and State Line Railroad`].find((n) => !taken.has(n)) ?? `${a.name} and ${b.name} Railroad No. ${state.nextId}`;
  const via = route.slice(1, -1).map((c) => network.cities.get(c)!.name);
  state.founded.push({
    id, name, short: name.startsWith(a.name) || name.startsWith(b.name) ? name.replace(/ and /, ' & ').replace(/ Railroad.*$/, '') : shortName(name), gauge: 'standard', chartered: state.year, control: `${baron.name}, president`, baron: baron.id,
    stock: capital, bonds: 0, insiders: stake / shares, condition: 1, segments: [],
    blurb: `Chartered in ${state.year} by ${baron.name} to run from ${a.name}${via.length ? ` by ${via.join(', ')}` : ''} to ${b.name}, and to win the state's bonus for the line.`,
  });
  state.companies[id] = newCompany(state, shares, baron.id, stake, Math.max(stake * PAR, Math.round(capital * 0.4)));
  indianaOf(state).schemes[id] = { route, historic: true, born: now(state), promoter: baron.name };
  news.push({ kind: 'building', railroad: id, text: `${baron.name} charters the ${name}, ${money(capital)} of stock, ${money(stake * PAR)} of it his own, to build from ${a.name} to ${b.name}.` });
  return id;
}

function linked(state: RailGameState, a: string, b: string): boolean {
  const { network } = worldOf(state);
  for (const rr of network.railroads.values()) for (const s of rr.segments) if ((s.from === a && s.to === b) || (s.from === b && s.to === a)) return true;
  return false;
}

/** Someone may get up a railroad this month. Mutates the state. */
function promote(state: RailGameState, pack: FeverPack, news: RailNews[]): void {
  const ind = indianaOf(state);
  const live = Object.entries(ind.schemes).filter(([id, s]) => !s.historic && state.companies[id]).length;
  if (live >= MAX_SCHEMES) return;
  const market = Math.max(0.5, Math.min(1.5, state.market));
  const chance = SCHEME_CHANCE * fever(state.year + (state.month - 1) / 12) * market * market * (state.creditCrunch > 0 ? 0.15 : 1);
  if (luck(state, 'scheme') >= chance) return;
  const { network } = worldOf(state);
  // Nobody gets up a road to the far ends of the trunk lines, off the map.
  const all = [...network.cities.values()].filter((c) => !c.edge);
  const home = all.filter((c) => pack.home.includes(c.state));
  // Any town may hold a railroad meeting; a bigger one is a little likelier to.
  const weights = home.map((c) => Math.sqrt(c.population) + 30);
  /** One meeting's idea of a road, or null when it comes to nothing: a line already built, too long to survey, or over a river no one may bridge yet. */
  const meeting = (k: number): { from: City; to: City; route: string[] } | null => {
    const tag = k ? `-${k}` : '';
    let pick = luck(state, `town${tag}`) * weights.reduce((s, w) => s + w, 0);
    let from = home[0]!;
    for (let i = 0; i < home.length; i++) {
      pick -= weights[i]!;
      if (pick <= 0) { from = home[i]!; break; }
    }
    // Half the schemes aim at somewhere grand; the rest at a neighbour.
    const grand = luck(state, `grand${tag}`) < 0.5;
    const pool = all.filter((c) => c.id !== from.id && (grand ? pack.grand.includes(c.id) : true)).filter((c) => {
      const d = crow(from, c);
      return d >= 25 && d <= (grand ? 230 : 110);
    });
    const to = pool[Math.floor(luck(state, `dest${tag}`) * pool.length)];
    if (!to) return null;
    const route = routeBetween(all, from, to);
    if (route.length < 2 || linked(state, route[0]!, route[1]!)) return null;
    const first = survey(network, route[0]!, route[1]!, undefined, state.year);
    if (!first || first.miles > MAX_SURVEY_MILES) return null;
    // A scheme that must bridge a river no one may yet is not floated.
    if (route.slice(1).some((c, i) => survey(network, route[i]!, c, undefined, state.year)?.barred)) return null;
    return { from, to, route };
  };
  // When the fever is on, a meeting that comes to nothing is followed by another in the next county.
  let got: ReturnType<typeof meeting> = null;
  for (let k = 0; k < SCHEME_TRIES && !got; k++) got = meeting(k);
  if (!got) return;
  const { from, to, route } = got;

  const stranger = luck(state, 'stranger') < 0.35 + 0.2 * fever(state.year);
  const who = fill((stranger ? STRANGERS : LOCALS)[Math.floor(luck(state, 'who') * (stranger ? STRANGERS : LOCALS).length)]!, from.name, to.name, '');
  const swindle = luck(state, 'swindle') < (stranger ? STRANGER_SWINDLE : LOCAL_SWINDLE);
  const mid = route.length > 2 ? network.cities.get(route[Math.floor(route.length / 2)]!)!.name : to.name;
  const taken = new Set([...network.railroads.values()].map((r) => r.name));
  const forms = FORMS.map((f) => fill(f, from.name, to.name, mid)).filter((n) => !taken.has(n));
  const name = forms[Math.floor(luck(state, 'name') * forms.length)] ?? `${from.name} and ${to.name} Railroad No. ${state.nextId}`;

  // The whole line, in round figures: what it says it will raise, and what it actually has.
  const legs = route.slice(1).map((c, i) => survey(network, route[i]!, c, undefined, state.year, trackPrice(state, 'line', [route[i]!, c]))?.cost ?? 0);
  const total = legs.reduce((s, x) => s + x, 0);
  const capital = Math.max(200_000, Math.round((total * (0.35 + 0.4 * luck(state, 'capital'))) / 50_000) * 50_000);
  const paid = Math.round((capital * (0.1 + 0.2 * luck(state, 'paid'))) / 1000) * 1000;
  const county = countyAid(state, Math.round((40_000 + luck(state, 'county') * 120_000) / 1000) * 1000);
  const id = `scheme-${state.nextId++}`;
  const shares = Math.round(capital / PAR);
  const stake = Math.round(shares * 0.15);
  state.founded.push({
    id, name, short: shortName(name), gauge: 'standard', chartered: state.year, control: `Got up by ${who}`, stock: capital, bonds: 0, insiders: stake / shares, condition: 1, segments: [],
    blurb: `Chartered in ${state.year} by ${who}, to run from ${from.name}${route.length > 2 ? ` by ${route.slice(1, -1).map((c) => network.cities.get(c)!.name).join(', ')}` : ''} to ${to.name}. ${money(capital)} of stock is subscribed, mostly in farmers' notes, and ${money(paid)} of it has been paid in.`,
  });
  state.companies[id] = newCompany(state, shares, BOARD, stake, paid);
  if (county > 0) pledge(state, id, from.name, county);
  ind.schemes[id] = { route, born: now(state), promoter: who, ...(stranger ? { stranger: true } : {}), ...(swindle ? { bolts: now(state) + 3 + Math.floor(luck(state, 'bolt') * 12) } : {}) };
  news.push({ kind: 'building', railroad: id, text: `Railroad fever at ${from.name}. ${who[0]!.toUpperCase()}${who.slice(1)} ${stranger ? 'calls' : 'call'} a meeting and charter${stranger ? 's' : ''} the ${name}, to run ${Math.round(crow(from, to) * 1.25)} miles to ${to.name}. ${money(capital)} is subscribed in an evening, ${money(paid)} of it in cash${county ? `, and the county votes ${money(county)} in bonds` : ''}.` });
}

// ---------------------------------------------------------------------------
// The towns answer.

/** Chance a line you open into a town of some size is answered by a road the town gets up for itself. */
export const ANSWER_CHANCE = 0.35;
/** Fewest people in a town that answers, least months between answers, and most answers in a game. */
export const ANSWER_TOWN = 800;
export const ANSWER_GAP = 6;
export const MAX_ANSWERS = 10;

/**
 * Where your road opens into a town, its merchants (or a baron with money
 * there) may get up a road of their own out of it a few months later, so the
 * town's trade is not yours alone. Mutates the state.
 */
export function answer(state: RailGameState, news: RailNews[]): void {
  const ind = indianaOf(state);
  const { network, scenario } = worldOf(state);
  const at = state.year + (state.month - 1) / 12;
  const heard = (ind.heard ??= []);
  for (const b of state.built) {
    if ((b.opened ?? 0) < at - 0.25) continue;
    const c = state.companies[b.railroad];
    if (!c || c.controller !== PLAYER) continue;
    const key = `${b.railroad}|${b.from}|${b.to}`;
    if (heard.includes(key)) continue;
    heard.push(key);
    const town = [b.from, b.to].map((id) => network.cities.get(id)).filter((t): t is City => !!t && !t.edge && t.population >= ANSWER_TOWN).sort((x, y) => y.population - x.population)[0];
    if (!town || luck(state, `answer-${key}`) >= ANSWER_CHANCE) continue;
    if ((ind.answers ??= []).some((a) => a.town === town.id)) continue;
    ind.answers.push({ town: town.id, due: now(state) + 3 + Math.floor(luck(state, `answer-due-${key}`) * 6), against: b.railroad });
  }
  if (!ind.answers?.length) return;
  // An answer a year stale is forgotten.
  ind.answers = ind.answers.filter((a) => a.due > now(state) - 12);
  if ((ind.answered ?? 0) >= MAX_ANSWERS || (ind.lastAnswer !== undefined && now(state) - ind.lastAnswer < ANSWER_GAP)) return;
  const due = ind.answers.find((a) => a.due <= now(state));
  if (!due) return;
  ind.answers = ind.answers.filter((a) => a !== due);
  const town = network.cities.get(due.town);
  const yours = network.railroads.get(due.against)?.short ?? 'your road';
  if (!town) return;
  const backers = luck(state, `answer-baron-${due.town}`) < 0.5 ? scenario.barons.filter((b) => baronActive(state, b)) : [];
  if (foundRoad(state, news, backers, false, { town: due.town, lead: `${town.name} will not leave its trade to the ${yours} alone.` })) {
    ind.lastAnswer = now(state);
    ind.answered = (ind.answered ?? 0) + 1;
  }
}

// ---------------------------------------------------------------------------
// Building the routes.

/**
 * Whether a road already joins two places: by one stretch of track, or by a
 * line that a village grown into a town has since split in two. Without the
 * second, a road would build its leg again beside its own track.
 */
function hasPair(rr: Railroad, a: string, b: string, grown: ReadonlySet<string> = new Set()): boolean {
  const seen = new Set([a]);
  const queue = [a];
  while (queue.length) {
    const at = queue.shift()!;
    for (const s of rr.segments) {
      const next = s.from === at ? s.to : s.to === at ? s.from : undefined;
      if (next === undefined || seen.has(next)) continue;
      if (next === b) return true;
      seen.add(next);
      if (grown.has(next)) queue.push(next);
    }
  }
  return false;
}

/** The next leg a road means to build, its main line first and then its branches, or null when all are done. */
function nextLeg(rr: Railroad, route: string[], more: string[][] = [], grown: ReadonlySet<string> = new Set()): [string, string] | null {
  for (const line of [route, ...more]) {
    for (let i = 0; i + 1 < line.length; i++) {
      if (!hasPair(rr, line[i]!, line[i + 1]!, grown)) return [line[i]!, line[i + 1]!];
    }
  }
  return null;
}

/** Each road with money in hand lets the contracts for its next leg. Mutates the state. */
function buildRoutes(state: RailGameState, news: RailNews[]): void {
  const ind = indianaOf(state);
  const { network } = worldOf(state);
  const grown = new Set((state.promoted ?? []).map((p) => p.id));
  for (const [id, s] of Object.entries(ind.schemes)) {
    const c = state.companies[id];
    const rr = network.railroads.get(id);
    if (!c || !rr || c.controller === PLAYER || c.receivership > 0) continue;
    if (state.projects.some((p) => p.railroad === id)) continue;
    const leg = nextLeg(rr, s.route, s.more, grown);
    if (!leg) continue;
    const [from, to] = leg;
    if (surveyProblem(network, rr, state.projects, from, to, state.year)) continue;
    const route = rivalRoute(network, from, to, rivalTerminal(state, network, id, from, to), state.year);
    if (!route) continue;
    const { spec, survey: line } = route;
    // A road lets its contracts in the building season, and not every year it might.
    if (state.month < 3 || state.month > 9 || luck(state, `leg-${id}`) > (s.historic ? 0.5 : 0.35)) continue;
    const t = trailing(c.results);
    const offer = bondOffer({ operatingIncome: t.gross - t.expenses, bondInterest: c.bondInterest, amount: line.cost * 0.6, market: state.market, buildingLeft: line.cost, constructionBonds: 0, crunch: state.creditCrunch > 0, room: bondRoom(c) });
    // The roads of history wait for money; the schemes start whatever they have, and borrow the rest from the contractors.
    if (!offer && c.treasury < line.cost * (s.historic ? 0.45 : 0.15)) continue;
    const states = chartersNeeded(state, id, from, to);
    c.treasury -= CHARTER_COST * states.length;
    if (offer) {
      const bonds = Math.floor(Math.min(line.cost * 0.6, bondRoom(c)) / 50_000) * 50_000;
      c.treasury += bonds;
      c.bonds += bonds;
      c.bondInterest += bonds * (offer.rate ?? BOND_INTEREST);
      if (offer.security === 'construction') c.constructionBonds += bonds;
    }
    state.projects.push({
      id: `p${state.nextId++}`, railroad: id, owner: c.controller, from, to, miles: line.miles, cost: line.cost, spent: 0,
      stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, ...(states.length ? { states } : {}), spec,
    });
    const a = network.cities.get(from)!.name;
    const b = network.cities.get(to)!.name;
    const key = `${from}|${to}`;
    const again = (s.tried ??= []).includes(key);
    if (!again) s.tried.push(key);
    const how = `${money(line.cost)}${offer ? ', with bonds sold in New York for most of it' : c.treasury < line.cost ? ', with less than half of it in hand' : ''}`;
    news.push({ kind: 'building', railroad: id, text: again
      ? `The ${rr.short} tries again from ${a} to ${b}. The old grading has washed out and the first contractors were never paid. New ones take the work for ${how}.`
      : `The ${rr.short} lets contracts for ${line.miles} miles from ${a} to ${b}, ${how}.` });
  }
}

// ---------------------------------------------------------------------------
// Swindles, failures and abandonment.

/** Take a road off the books altogether: it has no track, and its stock is waste paper. */
export function dissolve(state: RailGameState, id: string): number {
  const held = state.holdings[id] ?? 0;
  delete state.holdings[id];
  delete state.companies[id];
  state.founded = state.founded.filter((r) => r.id !== id);
  delete indianaOf(state).schemes[id];
  // Everything else that names the road goes with it.
  const bag = state as unknown as Record<string, unknown>;
  for (const k of Object.keys(bag)) {
    const v = bag[k];
    if (Array.isArray(v) && v.some((x) => x && typeof x === 'object' && ((x as { railroad?: string }).railroad === id || (x as { borrower?: string }).borrower === id || (x as { target?: string }).target === id))) {
      bag[k] = v.filter((x) => !(x && typeof x === 'object' && ((x as { railroad?: string }).railroad === id || (x as { borrower?: string }).borrower === id || (x as { target?: string }).target === id)));
    }
  }
  for (const p of state.pools) {
    p.members = p.members.filter((m) => m !== id);
    p.invited = p.invited.filter((m) => m !== id);
  }
  state.pools = state.pools.filter((p) => p.members.length > 1);
  for (const [k, r] of Object.entries(state.raids)) if (r.target === id) delete state.raids[k];
  if (state.charters?.[id]) delete state.charters[id];
  if (state.shareBasis?.[id]) delete state.shareBasis[id];
  if (state.shareIncome?.[id] !== undefined) delete state.shareIncome[id];
  if (state.renamed?.[id]) delete state.renamed[id];
  const short = state.railShorts?.[id];
  if (short) {
    // Short of a road that is gone: the broker pays over all he holds.
    state.cash += short.proceeds + short.deposit;
    delete state.railShorts![id];
  }
  return held;
}

function tally(state: RailGameState, k: keyof NonNullable<IndianaState['tally']>): void {
  const ind = indianaOf(state);
  ind.tally ??= { robbed: 0, abandoned: 0, consolidated: 0 };
  ind.tally[k] += 1;
}

const yours = (n: number) => (n > 0 ? ` Your ${n.toLocaleString('en-US')} shares are waste paper.` : '');

/** The promoters of a swindle leave town with the money. Mutates the state. */
function swindles(state: RailGameState, news: RailNews[]): void {
  const ind = indianaOf(state);
  const { network } = worldOf(state);
  for (const [id, s] of Object.entries(ind.schemes)) {
    if (s.bolts === undefined || s.bolts > now(state)) continue;
    const c = state.companies[id];
    const rr = network.railroads.get(id);
    delete s.bolts;
    if (!c || !rr) continue;
    if (c.controller === PLAYER) {
      news.push({ pop: 'embezzled', kind: 'scandal', railroad: id, text: `Your auditors find that the ${rr.short}'s founders had drawn its whole treasury on contracts with firms that do not exist. You stop the drafts in time. The founders leave town by the night boat, and the road is yours to finish honestly, if you can.` });
      continue;
    }
    const taken = Math.max(0, Math.round(c.treasury * 0.85));
    const who = s.stranger ? s.promoter.split(',')[0]! : `The treasurer of the ${rr.name}`;
    const Who = who[0]!.toUpperCase() + who.slice(1);
    if (!rr.segments.length) {
      const held = dissolve(state, id);
      tally(state, 'robbed');
      const what = taken >= 5_000
        ? `${Who} has gone, and the company's money with him, ${money(taken)} of subscriptions, drawn on contracts for grading that was never done.`
        : `${Who} has gone. The ${rr.name}'s books show its subscriptions spent on surveys, banquets and a printed map, and nothing left in the safe.`;
      news.push({ ...(held ? { pop: 'receiver' as const } : {}), kind: 'scandal', text: `${what} The company is a charter and a seal, and the farmers along the line are still to be sued on their notes.${yours(held)}` });
    } else {
      // A road with track goes to its creditors: the money is gone, the debts are not.
      c.treasury -= taken + receivershipLimit(c) * 1.1;
      state.projects = state.projects.filter((p) => p.railroad !== id);
      tally(state, 'robbed');
      news.push({ ...((state.holdings[id] ?? 0) > 0 ? { pop: 'embezzled' as const } : {}), kind: 'scandal', railroad: id, text: `The president of the ${rr.short} has left for Texas with ${taken >= 5_000 ? `${money(taken)} of its money` : 'the last of its money'} and the key to the safe. The road's creditors are going to court.` });
    }
  }
}

/** In hard times the schemes nobody can pay for are given up. Mutates the state. */
function abandonments(state: RailGameState, news: RailNews[]): void {
  const ind = indianaOf(state);
  const { network } = worldOf(state);
  const hard = state.creditCrunch > 0 || state.economy < 0.94 || state.market < 0.85 || (ind.reckoning ?? 0) > 0;
  for (const [id, s] of Object.entries(ind.schemes)) {
    if (s.historic) continue;
    const c = state.companies[id];
    const rr = network.railroads.get(id);
    if (!c || !rr || c.controller === PLAYER || rr.segments.length) continue;
    const old = now(state) - s.born > 72;
    const broke = c.treasury < 40_000 || state.projects.some((p) => p.railroad === id && p.stalled);
    if (!old && !(hard && broke && luck(state, `quit-${id}`) < 0.12)) continue;
    const held = dissolve(state, id);
    tally(state, 'abandoned');
    const towns = s.route.map((x) => network.cities.get(x)?.name).filter(Boolean);
    news.push({ kind: 'finance', text: `The ${rr.name} is given up. Its grading stands in the cornfields between ${towns[0]} and ${towns[1]}, its stockholders lose what they paid in, and those who gave notes are sued on them.${yours(held)}` });
  }
}

/** After a panic the subscribers cannot pay their calls and the roads under construction lose the money they counted on. Mutates the state. */
export function reckoning(state: RailGameState, months: number, share: number, news: RailNews[]): void {
  const ind = indianaOf(state);
  ind.reckoning = Math.max(ind.reckoning ?? 0, months);
  const { network } = worldOf(state);
  let hit = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === PLAYER || c.receivership > 0) continue;
    if (!state.projects.some((p) => p.railroad === id)) continue;
    const rr = network.railroads.get(id);
    if (!rr) continue;
    c.treasury -= Math.round(rr.stock * share);
    hit++;
  }
  if (hit) news.push({ kind: 'finance', text: `The subscribers cannot pay their calls. ${hit} roads under construction find the money they counted on is not coming, and the contractors want paying.` });
}

// ---------------------------------------------------------------------------
// Consolidation.

/** Monthly chance of a consolidation among the rival roads, by year. */
export function unionChance(year: number): number {
  if (year < 1850) return 0.015;
  if (year < 1857) return 0.03;
  if (year < 1862) return 0.07;
  return 0.09;
}

const touches = (a: Railroad, b: Railroad) => {
  const at = new Set(a.segments.flatMap((s) => [s.from, s.to]));
  return b.segments.some((s) => at.has(s.from) || at.has(s.to));
};

/** A strong road swallows a weak one it meets, as long as you run neither. Mutates the state. */
function consolidate(state: RailGameState, pack: FeverPack, news: RailNews[]): void {
  if (luck(state, 'union') >= unionChance(state.year)) return;
  const { network, scenario } = worldOf(state);
  const rival = (id: string) => {
    const c = state.companies[id];
    return !!c && c.controller !== PLAYER && c.receivership === 0 && !c.lease;
  };
  const weak = [...network.railroads.values()].filter((r) => r.segments.length && rival(r.id) && !scriptedIn(pack).has(r.id) && !state.projects.some((p) => p.railroad === r.id && p.stage === 'charter')).filter((r) => {
    const c = state.companies[r.id]!;
    const t = trailing(c.results);
    return c.price < 45 || t.net <= 0 || c.distress;
  });
  const deals: { buyer: Railroad; target: Railroad; score: number }[] = [];
  for (const z of weak) {
    for (const a of network.railroads.values()) {
      if (a.id === z.id || !a.segments.length || !rival(a.id) || a.gauge !== z.gauge || !touches(a, z)) continue;
      const b = state.companies[a.id]!;
      const t = state.companies[z.id]!;
      if (b.price * b.shares < t.price * t.shares * 1.5) continue;
      const aims = scenario.barons.find((x) => x.id === b.controller)?.aims;
      const wanted = aims?.targets?.includes(z.id) ? 2 : 1;
      const trunk = b.controller !== BOARD ? 1.5 : 1;
      deals.push({ buyer: a, target: z, score: wanted * trunk * (1 + luck(state, `deal-${a.id}-${z.id}`)) });
    }
  }
  const best = deals.sort((x, y) => y.score - x.score)[0];
  if (!best) return;
  const held = state.holdings[best.target.id] ?? 0;
  const pre: RailNews[] = [];
  absorb(state, best.buyer.id, best.target.id, { cash: 0, bonds: 0, stock: 1 }, pre);
  if (indianaOf(state).schemes[best.target.id]) delete indianaOf(state).schemes[best.target.id];
  tally(state, 'consolidated');
  news.push({ kind: 'control', railroad: best.buyer.id, text: `Consolidation. ${pre.map((n) => n.text).join(' ')}${held ? ' Your shares are exchanged for the buyer\'s.' : ''}` });
}

/** The consolidations, leases and new names of history. Mutates the state. */
function unions(state: RailGameState, pack: FeverPack, news: RailNews[]): void {
  const ind = indianaOf(state);
  const { scenario } = worldOf(state);
  for (const u of pack.unions) {
    if (ind.done.includes(u.key) || ym(u.year, u.month) > now(state)) continue;
    ind.done.push(u.key);
    const b = state.companies[u.buyer];
    if (!b) continue;
    if (u.target) {
      const t = state.companies[u.target];
      if (!t) continue;
      // A line a trunk has leased is the trunk's to run: its board cannot join it to another.
      if (b.lease || t.lease) continue;
      if (b.controller === PLAYER || t.controller === PLAYER) {
        news.push({ kind: 'control', railroad: u.buyer, text: `${u.text.split('.')[0]}, or so the bankers proposed, but you hold one of the roads and will not have it.` });
        continue;
      }
      if (t.receivership > 0) t.receivership = 0;
      const pre: RailNews[] = [];
      absorb(state, u.buyer, u.target, { cash: 0, bonds: 0, stock: 1 }, pre);
      delete ind.schemes[u.target];
    }
    if (u.rename) renameRoad(state, u.buyer, u.rename);
    if (u.lessee) {
      // A road already leased to another trunk is not history's to give.
      if (b.lease) continue;
      const baron = scenario.barons.find((x) => x.id === u.lessee);
      if (b.controller === PLAYER) {
        news.push({ kind: 'control', railroad: u.buyer, text: `${baron?.name ?? 'The trunk line'} offers to lease your road for ever at a fixed rental. You decline, for now.` });
        continue;
      }
      if (baron && baronActive(state, baron)) {
        const old = b.controller;
        b.controller = baron.id;
        const held = b.stakes[old] ?? 0;
        if (old !== BOARD && held) {
          delete b.stakes[old];
          b.stakes[baron.id] = (b.stakes[baron.id] ?? 0) + held;
        } else b.stakes[baron.id] = (b.stakes[baron.id] ?? 0) + Math.round(b.shares * 0.1);
      }
    }
    news.push({ kind: 'control', railroad: u.buyer, text: u.text });
  }
}

/** The roads of history are got up, and the old charters revived, on their dates. Mutates the state. */
function history(state: RailGameState, pack: FeverPack, news: RailNews[]): void {
  const ind = indianaOf(state);
  for (const f of pack.foundings) {
    if (ind.done.includes(f.id) || ym(f.year, f.month) > now(state)) continue;
    ind.done.push(f.id);
    found(state, f, news);
  }
  for (const r of pack.revivals) {
    const key = revivalKey(r);
    if (ind.done.includes(key) || ym(r.year, r.month) > now(state)) continue;
    ind.done.push(key);
    const c = state.companies[r.id];
    if (!c) continue;
    if (c.controller !== PLAYER) c.treasury += r.raise;
    // A trunk line's track comes in finished from beyond the map, whoever runs the road.
    for (const t of r.track ?? []) {
      if (!state.built.some((b) => b.railroad === r.id && ((b.from === t.from && b.to === t.to) || (b.from === t.to && b.to === t.from)))) {
        state.built.push({ railroad: r.id, from: t.from, to: t.to, miles: t.miles, opened: state.year + (state.month - 1) / 12 });
      }
    }
    if (r.route.length > 1) ind.schemes[r.id] = { route: r.route, ...(r.more ? { more: r.more } : {}), historic: true, born: now(state), promoter: 'its board' };
    if (r.rename) renameRoad(state, r.id, r.rename);
    news.push({ kind: 'building', railroad: r.id, text: c.controller === PLAYER ? `${r.news.split('.')[0]}. It is your road, and the decision is yours.` : r.news });
  }
}

/** How the game remembers a revival is done: by its road, or by its own key where a road takes up new routes more than once. */
const revivalKey = (r: Revival) => r.key ?? `revive-${r.id}`;

/** The price of labour, fuel and iron against the trunk line years: cheap in the hard forties, costly in the war. */
export const PRICES: [number, number][] = [[1840, 0.72], [1843, 0.62], [1847, 0.68], [1853, 0.74], [1857, 0.76], [1859, 0.7], [1861, 0.7], [1863, 0.76], [1864, 0.84], [1865, 0.84], [1867, 0.78], [1869, 0.74]];

export function priceLevel(year: number, prices: [number, number][] = PRICES): number {
  if (year <= prices[0]![0]) return prices[0]![1];
  for (let i = 1; i < prices.length; i++) {
    const [y1, v1] = prices[i]!;
    if (year <= y1) {
      const [y0, v0] = prices[i - 1]!;
      return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
    }
  }
  return prices[prices.length - 1]![1];
}

/** Undoes most of the yearly fall in rates the trunk line wars were built on. */
const RATE_EASING = 0.99 / 0.97;
/** In the fever years rates came down slowly by the calendar, unless the game goes by the country's prices. */
const easesRates = (state: RailGameState): boolean => !!packOf(state) && historyOn(state) && state.priceDrift === undefined;
/** How far that has kept the standard tariff up after some years. */
export function rateEasing(state: RailGameState, years: number): number {
  return easesRates(state) ? Math.pow(RATE_EASING, Math.max(0, years)) : 1;
}

/** A month of railroad fever. Mutates the state. */
export function indianaMonth(state: RailGameState, news: RailNews[]): void {
  const pack = packOf(state);
  if (!pack || state.finished) return;
  const ind = indianaOf(state);
  if (historyOn(state)) {
    history(state, pack, news);
    unions(state, pack, news);
  }
  swindles(state, news);
  promote(state, pack, news);
  answer(state, news);
  buildRoutes(state, news);
  // The towns vote bonds to every line let toward them, and pay them, or part of them, or not at all.
  townsVote(state, news, (city) => aidFactor(state, city.state));
  pledgesMonth(state, news);
  abandonments(state, news);
  consolidate(state, pack, news);
  if (ind.reckoning && ind.reckoning > 0) ind.reckoning -= 1;
  // Wages and iron follow the country's prices, which the war doubled, rather than falling year by year.
  // A game on another calendar follows the country's prices instead (prices.ts).
  if (state.month === 1 && easesRates(state)) {
    state.costLevel = Math.round(priceLevel(state.year, pack.prices) * 1000) / 1000;
    // Rates came down slowly in these years, a point a year, not three.
    for (const c of Object.values(state.companies)) c.rateIndex = Math.round((c.rateIndex * RATE_EASING) * 1000) / 1000;
  }
}

PACKS[INDIANA] = { foundings: FOUNDINGS, revivals: REVIVALS, unions: UNIONS, home: ['Indiana'], grand: GRAND, prices: PRICES };

/** The price level a fever scenario opens at, on its own calendar; undefined for any other scenario. */
export function openingPriceLevel(scenarioId: string, year: number): number | undefined {
  const pack = PACKS[scenarioId];
  return pack ? Math.round(priceLevel(year, pack.prices) * 1000) / 1000 : undefined;
}

/** Roads still building toward somewhere, for the screens. */
export function routeOf(state: RailGameState, id: string): string[] | undefined {
  return state.indiana?.schemes[id]?.route;
}

/** Whether a road was got up by men you have reason to doubt, as the papers have it. */
export function promoterOf(state: RailGameState, id: string): string | undefined {
  return state.indiana?.schemes[id]?.promoter;
}

