// The railroad network: cities joined by track that railroad companies own.
// Step 1 of the railroad empire covers the network itself; traffic, control
// and turns build on these types in later steps.

/** Track gauge. Lines of different gauge cannot swap cars, so freight is
 *  unloaded and reloaded where they meet. A mixed line has a third rail, and
 *  takes the cars of the standard gauge and the broad. */
export type Gauge = 'standard' | 'broad' | 'provincial' | 'mixed';

/** What moves on the railroads. Passengers are counted in trips, freight in tons. */
export type Freight = 'grain' | 'livestock' | 'coal' | 'iron' | 'merchandise' | 'passengers';

export type Industry = 'oil' | 'coal' | 'iron' | 'lumber' | 'salt' | 'stockyards' | 'phosphate' | 'tobacco' | 'mills' | 'resort';

export interface City {
  id: string;
  name: string;
  state: string;
  lat: number;
  lon: number;
  /** Approximate population at the 1860 census (1861 for Canada). */
  population: number;
  /** A seaport or lake port where freight can move to ships. */
  port?: 'sea' | 'lake' | 'river';
  note?: string;
  /** Freight the city sends out each year, in thousands of tons. */
  ships?: Partial<Record<Freight, number>>;
  /** How strongly the city draws each kind of freight, beyond its size. */
  draws?: Partial<Record<Freight, number>>;
  /** Western cities grow faster. */
  west?: boolean;
  /** Reached by boat in open season: the lakes, the Erie Canal, the Hudson, or the Ohio and Mississippi. */
  water?: 'lakes' | 'canal' | 'river' | 'ohio';
  /** The river system it stands on, where a map has several that do not meet: boats run only between towns of one. */
  waterway?: string;
  /** In the Alleghenies or the Southern Tier hills, where track costs more to build. */
  hilly?: boolean;
  /** The works that make its freight. */
  industry?: Industry;
  /** A small town no railroad reaches yet in 1865: a place to build to. */
  town?: boolean;
  /** On the far bank of a river from the East: new track from the East must bridge it. */
  farBank?: string;
  /** A far end off the edge of the map, as Philadelphia is to the Gateway to Chicago: a trunk line arrives from it on its date, and nobody builds to it. */
  edge?: boolean;
  /** A stop in the London frame, drawn at a larger scale: its true longitude and latitude. It has `edge` too, so that nothing of the country's counts it a town. See underground.ts. */
  inset?: [number, number];
  /** A great city whose entrance a new road must buy, in dollars at the map's opening prices: land, a depot and the river bridges. See terminals.ts. */
  terminal?: number;
}

/** A stretch of track between two cities on one railroad. */
export interface Segment {
  from: string;
  to: string;
  miles: number;
  double?: boolean;
  /** Steel rails wear far longer than iron. Iron when missing. */
  rail?: 'iron' | 'steel';
  /** Bent through the towns along the way, for more local business. */
  towns?: boolean;
  /** Points the track bends through on the map, as [longitude, latitude]. */
  via?: [number, number][];
  /** Towns the line stops at on the way, by name. */
  stops?: string[];
  /** When the track opened, as a year with the month as a fraction; long established when missing. */
  opened?: number;
  /** Hamlets the line serves by sidings and short feeders not shown on the map. */
  hamlets?: number;
  /** A spur: it leaves the road's line between two stations here, and is booked to the nearer of them. */
  junction?: { on: [string, string]; at: [number, number]; along: [number, number] };
  /** A piece of an old road's stretch broken at a station it ran through: the ends of each stretch it was cut from, oldest first, as saves made before knew them. */
  whole?: [string, string][];
}

export interface Railroad {
  id: string;
  name: string;
  /** Short name for the map key and tight spaces. */
  short: string;
  gauge: Gauge;
  chartered: number;
  /** Who runs the line in 1865, in words. */
  control: string;
  /** The baron who controls it, if any; otherwise an independent board. */
  baron?: string;
  /** Approximate capital in dollars. */
  stock: number;
  bonds: number;
  /** Charges against the regional standard: 1.4 means 40% more costly. */
  rateIndex?: number;
  /** Running costs against a typical line: steep or badly kept lines cost more. */
  costFactor?: number;
  /** Local business along the line against what its cities alone suggest, for lines through many small towns. */
  localFactor?: number;
  /** Share of the stock held by the controlling baron, or by the board when there is none. */
  insiders?: number;
  /** The state that owns it outright. No share of it is for sale and no one votes it out (crown.ts). */
  crown?: string;
  /** Another country's road, which only brings its trains to the border. */
  foreign?: boolean;
  /** State of the track and equipment in 1865, from 0 (worn out) to 1 (first class). Defaults to 0.7. */
  condition?: number;
  /** Share of the line out of service when the game opens: bridges burned, track torn up and twisted round trees by the armies. See reconstruction.ts. */
  ruin?: number;
  segments: Segment[];
  blurb: string;
}

export interface Baron {
  id: string;
  name: string;
  born: number;
  /** The year they enter the game, if later than the start. */
  arrives?: number;
  /** The month they arrive, 1 to 12. January when missing. */
  arrivesMonth?: number;
  /** How a baron new to a sandbox makes his entrance: chartering a road of his own, or buying control of an independent one. */
  debut?: 'found' | 'takeover';
  /** What the papers say when they arrive, in place of the usual notice. */
  arrivesText?: string;
  /** Ink colour for this baron's lines on the map. */
  color: string;
  /** Ready money for defending and buying shares, in dollars. */
  cash?: number;
  blurb: string;
  /** How the baron plays the game. */
  aims?: BaronAims;
  /** The year the baron leaves the game, by death, ruin or retirement. */
  leaves?: number;
  /** The month they leave, 1 to 12. Defaults to August. */
  leavesMonth?: number;
  /** Who inherits their lines, stakes and money. */
  heir?: string;
  /** Enters the game only as someone's heir, with no arrival notice of their own. */
  heirOf?: string;
  /** What the papers say when they go. */
  leavesText?: string;
  /** He leaves by ruin, where the rivals keep real accounts only if his books are bad by then (baronPurse.ts). Otherwise the papers say he came through, and he dies in his own year. */
  broke?: Ruin;
  /** A line the baron takes over from another in a given year, if it is still theirs; or several, each in its year. */
  takesOver?: TakeOver | TakeOver[];
  /** A holding company and not a man: how it raises its money and what it buys (holding.ts). */
  firm?: HoldingRules;
}

/** The ruin history has down for a man, and what becomes of him if it passes him by. */
export interface Ruin {
  spared: string;
  dies: number;
  month: number;
  text: string;
  /** The bank he stands or falls with (bankHouses.ts), where it was not his own shares that ruined him. */
  house?: string;
}

/** How a holding company lives and dies. Its founding is the arrival of the baron it stands for. */
export interface HoldingRules {
  /** Its name on the map's key. */
  short: string;
  /** Who runs it, first to last: the first still in the game is named. */
  sponsors: string[];
  /** Money paid in by its subscribers, on the calendar. The first founds it. */
  calls: { at: [number, number]; amount: number; text?: string }[];
  /** The roads it most wants, in order. */
  targets: string[];
  /** Roads it goes after on dates of history, if it can. */
  dated?: { railroad: string; at: [number, number] }[];
  /** What the bankers lend it on its stocks, as a share of their price. It buys only with its own money when missing. */
  borrows?: number;
  /** From this date it pays its holders out of new borrowing, this share of its stocks' price each half-year. */
  milks?: { at: [number, number]; share: number };
  /** The shortest road it troubles with, in miles, in a country of short roads. */
  least?: number;
  /** When it stops buying, and whether a panic stops it sooner. */
  until: [number, number];
  stopsInPanic?: boolean;
  stopText: string;
  /** When it begins to sell, after it has stopped. */
  sells?: { at: [number, number]; text: string };
  /** When it fails, if it is deep enough in debt. It fails sooner if it cannot meet its interest. */
  fails?: { at: [number, number]; text: string; /** Its roads go down with it, into receivers' hands. */ receivers?: boolean };
  /** How far under the market it sells. */
  discount: number;
  /** The baron who takes what nobody else does. */
  heir?: string;
}

/** A line passing from one baron (or the board) to another on the historical calendar. */
export interface TakeOver {
  railroad: string;
  from: string;
  year: number;
  month: number;
  text: string;
}

/** Every take-over a baron has on the calendar. */
export const takeOvers = (b: Baron): TakeOver[] => (b.takesOver ? (Array.isArray(b.takesOver) ? b.takesOver : [b.takesOver]) : []);

/**
 * Railroads joined into one company on a date of history, as the ten roads
 * between Albany and Buffalo were joined into the New York Central in 1853.
 * Every share of each member is exchanged at par for shares of the survivor,
 * and its holders are paid a premium on top, in the survivor's bonds or in
 * more of its stock.
 */
export interface Consolidation {
  id: string;
  year: number;
  month: number;
  /** The member whose charter carries on, under the new name. */
  into: string;
  name: string;
  short: string;
  /** Each road and the premium on par paid to its shareholders: 0.55 is fifty-five dollars on every hundred. */
  members: { railroad: string; premium: number }[];
  /** How the premium is paid: in the joined company's bonds (money to the holder), or in more of its shares. */
  premiumIn: 'bonds' | 'stock';
  /** The rate the premium bonds bear. */
  bondRate?: number;
  /** Goes ahead only if one man holds every member: a baron, or you. */
  sameController?: boolean;
  /** The joined road's tariff, against the standard, when an Act holds its fares down. */
  rateIndex?: number;
  /** Companies with charters and no rails that come in as well, in words. */
  paper?: string;
  /** The news that the terms are known, some months before. */
  announce?: { year: number; month: number; text: string };
  text: string;
}

/** A rival's temperament, each from 0 to 1. */
export interface BaronAims {
  /** Starts rate wars and answers cuts hard. */
  aggression: number;
  /** Buys into other lines to take them over. */
  raiding: number;
  /** Builds new track. */
  building: number;
  /** Agrees to pools that hold rates up. */
  pooling: number;
  /** Lines the baron most wants, in order. */
  targets?: string[];
  /** Lines the baron means to build, in order: railroad, from, to. */
  plans?: [string, string, string][];
  /** A Railroad Fever route bonus bill the baron means to win for a road of his (routeBills.ts), by id. */
  bill?: string;
  /** One sentence on what the baron is after, for the player. */
  summary: string;
}

export interface RailScenario {
  id: string;
  name: string;
  region: string;
  /** A map for the sandbox alone, with no barons or story of its own. */
  sandboxOnly?: boolean;
  startYear: number;
  endYear: number;
  /** The last month of play in that year: December when missing. */
  endMonth?: number;
  startingCash: number;
  cities: City[];
  railroads: Railroad[];
  barons: Baron[];
  sourceNote: string;
  /** The smallest flow between two towns worth following, where the usual one would follow too many: a country of close-set towns trades every one with every other. */
  minFlow?: number;
  /** Steamers and junks along the coast: the part of the trade between two seaports farther apart than so many miles that never comes to the railroads. */
  coasters?: { over: number; share: Record<Freight, number> };
  /** The money the scenario counts in: '$' when missing. */
  currency?: string;
  /** Where the books are kept in dollars and written in another money, as on the maps of the wider world: its sign and how many of it go to the dollar. */
  coin?: { sign: string; rate: number; after?: boolean };
  /** A sentence on the state of things in the first January, for the opening report. */
  opening?: string;
  /** What a mile of new track costs against the usual road of the trunk line years: strap iron in the woods came cheaper. 1 when missing. */
  buildCost?: number;
  /** Companies joined on dates of history. */
  consolidations?: Consolidation[];
  /** The month the game opens, when not January: the South opens in May 1865, as the armies give the roads back. */
  startMonth?: number;
  /** The census the populations come from, when not 1860. */
  census?: number;
  /** The part of the country the map shows, when not the whole of the trunk line map. */
  bounds?: { west: number; east: number; south: number; north: number };
  /** Charters the roads hold when the game opens, beyond the states they run in: an Act of Congress for the Pacific roads. */
  charters?: Record<string, string[]>;
  /** A rate pool of the whole region, formed on a date of history (association.ts). */
  association?: AssociationRules;
  /** A race to a goal on the map, with its rules. */
  race?: RaceRules;
  /** Lines beyond the map that join its edge towns to the towns where they come in. See edgeTowns.ts. */
  edgeLines?: EdgeLine[];
}

/**
 * A line beyond the map, from an edge town (a City with `edge`) to the town
 * on the map where it comes in. The miles are the real distance between them.
 */
export interface EdgeLine {
  /** The edge town. */
  edge: string;
  /** The town on the map where the line comes in. */
  gate: string;
  miles: number;
  /** The road on the map that owns the line, and earns on its miles. When missing, connecting lines nobody on the map owns carry it, and the money they earn leaves the map. */
  road?: string;
  /** Who carries it, in words, for a line no road on the map owns: "the Louisville and Nashville", "the Dublin packets". */
  by?: string;
  /** When it opens, as [year, month]. Open from the first when missing. */
  opens?: [number, number];
  /** The news when it opens. */
  news?: string;
  /** Its gauge, for a line no road on the map owns: standard when missing. */
  gauge?: Gauge;
}

/** A pool of every road in a region, with a commissioner over it. */
export interface AssociationRules {
  name: string;
  short: string;
  commissioner: string;
  /** When it forms, and when the law ends it. */
  from: [number, number];
  until: [number, number];
  text: string;
  endText: string;
}

/**
 * A race across the map. Lines from the East race to meet a western road, or
 * to reach a port on the far coast by their own track: the first to do it
 * wins the race. The western roads may be paid by the mile they build.
 */
export interface RaceRules {
  title: string;
  /** Roads building from the far side: an eastern line wins by reaching their track. */
  westernRoads: string[];
  /** A line that runs in any of these states is an eastern line in the race. */
  eastStates: string[];
  /** Ports on the far coast: an eastern line that reaches one by its own track wins outright. */
  ports: string[];
  /** Cities across a river from each other that a ferry joins: reaching one meets a road at the other. */
  ferries?: [string, string][];
  /** The cities the continent is spanned between, once one unbroken road of rails joins the two. */
  span: { east: string[]; west: string[] };
  /** Bonds a mile on the plains, between the ranges and in the mountains; the states between the ranges; and each aided road's cap in miles (null for none). */
  aid?: { perMile: [number, number, number]; between?: string[]; roads: Record<string, number | null> };
  /** Dollars a mile of track brings a road from the land granted along it, sold or pledged as the track is laid. */
  grants?: Record<string, number>;
  /** The contractors each road's own builders hire. */
  crews?: Record<string, string>;
  /** Barons who start the next line on their plans as soon as one is done, whatever the month. */
  hurry?: string[];
}

/** One leg of a route: a run of track on a single railroad. */
export interface RouteLeg {
  railroad: string;
  from: string;
  to: string;
  miles: number;
  cities: string[];
  /** Stretches of it over another company's rails, where this one has running powers. */
  over?: { road: string; from: string; to: string; miles: number }[];
}

export interface Route {
  from: string;
  to: string;
  miles: number;
  legs: RouteLeg[];
  /** Cities where freight must be moved between cars of different gauge. */
  gaugeBreaks: string[];
  /** Cities where freight changes from one company to another. */
  interchanges: string[];
  /** How many of those changes are between two members of the Clearing House, who settle for one another's wagons without unloading or arguing. */
  cleared?: number;
}
