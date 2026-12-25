import { JAPANESE_GENERATIONS } from './japaneseWords';
import { inNation, onEra, refill } from './era';
import type { Railroad } from './types';

// The machinery of a railroad, and how fast it falls behind. Each road's
// engines, cars and shops carry a rating, roughly the generation of the plant
// it runs, on a scale where 1 is the four-wheelers of 1830, 5 the heavy
// engines of the 1880s and 6 the plant of the 1930s. Engines stop at 5.5,
// which is all that steel rail will bear (RAIL_HEADROOM), so the later ones
// come in under new names at the same rating. Its rails are rated from the iron or steel laid in
// its divisions. The builders bring out something better every few years; a
// road that keeps buying keeps up, and one that makes do falls behind.
//
// The rating sets how much a division carries (heavier engines pull longer
// trains of bigger cars), how far an engine runs before it must be changed,
// coaled and watered, and what the coal bill comes to. A road behind the times
// loses shippers to a better-equipped rival on the same route, and its men,
// hurt by link-and-pin couplers and worn-out engines, grow sullen.

export type TechPart = 'engines' | 'cars' | 'shops';
export const TECH_PARTS: TechPart[] = ['engines', 'cars', 'shops'];

export interface Tech {
  engines: number;
  cars: number;
  shops: number;
}

/** A generation of plant the builders offer from a year on. */
export interface Generation {
  year: number;
  rating: number;
  name: string;
  blurb: string;
}

const AMERICAN: Record<TechPart, Generation[]> = {
  engines: [
    { year: 1835, rating: 1.6, name: 'Old wood-burners', blurb: 'Light four-wheel and six-wheel engines of ten or twelve tons, good for a few cars at a time.' },
    { year: 1850, rating: 2.3, name: 'Light American engines', blurb: 'The 4-4-0 of twenty tons, burning wood, with a swiveling truck for rough track.' },
    { year: 1860, rating: 3, name: 'Heavy coal-burning Americans', blurb: 'The 4-4-0 grown to thirty tons, burning coal, pulling thirty loaded cars.' },
    { year: 1866, rating: 4, name: 'Moguls and Consolidations', blurb: 'Six and eight driving wheels for freight. A Consolidation hauls twice what an American does, if the rails will bear it.' },
    { year: 1875, rating: 4.5, name: 'Heavy Consolidations and Ten-wheelers', blurb: 'Forty-ton engines with steel boilers and fireboxes, for long trains at a steady pace.' },
    { year: 1885, rating: 5, name: 'Decapods and fast express engines', blurb: 'Ten drivers for the mountain grades and big-wheeled engines for the limiteds.' },
    { year: 1893, rating: 5.2, name: 'Vauclain compounds and Ten-wheelers', blurb: 'The steam is used twice over, and a seventy-ton engine runs a heavy limited at a mile a minute.' },
    { year: 1902, rating: 5.35, name: 'Pacifics and Mallets', blurb: 'Wide fireboxes for the expresses, and jointed giants that take a mile of coal up the mountain.' },
    { year: 1911, rating: 5.5, name: 'Superheated Mikados', blurb: 'Steam heated again on its way to the cylinders, a fifth more work for the coal, and a mechanical stoker for the fireman.' },
    { year: 1925, rating: 5.5, name: 'Super-power Berkshires', blurb: 'Lima\'s big boilers keep the steam up at speed, and one engine does the work of two on the old rails\' limit.' },
    { year: 1934, rating: 5.5, name: 'Diesel streamliners', blurb: 'A train of polished steel runs Denver to Chicago without a stop. Oil engines need no water and no coaling, and the shops hate them.' },
    { year: 1941, rating: 5.5, name: 'Freight diesels', blurb: 'Four units under one man pull what two steam engines did, and they are worked by the hour, not the mile.' },
  ],
  cars: [
    { year: 1835, rating: 1.6, name: 'Four-wheel cars', blurb: 'Little boxes on four wheels, four or five tons to a car.' },
    { year: 1850, rating: 2.3, name: 'Eight-wheel cars', blurb: 'Cars on two four-wheel trucks, eight tons to a car.' },
    { year: 1860, rating: 3, name: 'Ten-ton boxcars and iron trucks', blurb: 'Bigger cars on iron trucks, and long coaches for the passengers.' },
    { year: 1868, rating: 4, name: 'Fifteen-ton cars, stock cars and refrigerators', blurb: 'Heavier cars, and special ones for cattle and dressed beef.' },
    { year: 1875, rating: 4.5, name: 'Twenty-ton cars with automatic couplers', blurb: 'The Janney coupler and the air brake, for bigger trains, and fewer brakemen crushed between the cars.' },
    { year: 1885, rating: 5, name: 'Steel-framed cars and vestibuled trains', blurb: 'Thirty tons to a car, and sleeping cars joined end to end for the limiteds.' },
    { year: 1897, rating: 5.25, name: 'Pressed-steel hoppers', blurb: 'Fifty tons of coal or ore in a car of steel plate, and it empties itself through the floor.' },
    { year: 1907, rating: 5.5, name: 'All-steel coaches', blurb: 'Coaches that do not splinter and burn in a wreck. The tunnels into New York take nothing else.' },
    { year: 1920, rating: 5.75, name: 'Fifty-ton steel boxcars', blurb: 'One standard car for every road in the country, built by the thousand.' },
    { year: 1933, rating: 6, name: 'Lightweight cars and air conditioning', blurb: 'Aluminum and welded steel at half the weight, cooled in summer. Travelers ask for them by name.' },
  ],
  shops: [
    { year: 1835, rating: 1.6, name: 'Wood yards and water tanks', blurb: 'Fuel and water along the line, and a smith\'s shop at the terminus.' },
    { year: 1850, rating: 2.3, name: 'Engine houses and repair shops', blurb: 'Roundhouses at the division points, and shops that can rebuild an engine.' },
    { year: 1858, rating: 3, name: 'Telegraph train orders', blurb: 'Dispatchers move the trains by telegraph, so a late train no longer stops the line.' },
    { year: 1868, rating: 4, name: 'Division shops, coal chutes and yards', blurb: 'Coal tipped straight onto the tender, and yards for making up long trains.' },
    { year: 1876, rating: 4.5, name: 'Interlocking towers and great freight yards', blurb: 'Signals worked from towers, and hump yards that sort a thousand cars a day.' },
    { year: 1885, rating: 5, name: 'Locomotive works of the road\'s own', blurb: 'The road builds and rebuilds its own engines to its own pattern.' },
    { year: 1895, rating: 5.25, name: 'Automatic block signals', blurb: 'The track circuit sets the signal behind a train by itself, and no tired operator can forget it.' },
    { year: 1907, rating: 5.5, name: 'Electric interlocking and coaling towers', blurb: 'One man at a lever board sets a whole terminal, and an engine takes on a hundred tons of coal in minutes.' },
    { year: 1924, rating: 5.75, name: 'Car retarders and hump yards', blurb: 'Brakes in the rails slow the cars down the hump, and the yard needs no riders with clubs.' },
    { year: 1927, rating: 6, name: 'Centralized traffic control', blurb: 'One dispatcher throws the switches for a hundred miles of single track, and it carries nearly what a double line did.' },
    { year: 1944, rating: 6.25, name: 'Train radio and diesel shops', blurb: 'The conductor talks to the engineman from the caboose, and clean shops look after engines that run all week.' },
  ],
};

const BRITISH: Record<TechPart, Generation[]> = {
  engines: [
    { year: 1830, rating: 1, name: 'Four-wheelers of the Planet and Bury pattern', blurb: 'Engines of eight or ten tons on four wheels, good for eight or ten carriages.' },
    { year: 1837, rating: 1.6, name: 'Six-wheel Patentees', blurb: 'Stephenson\'s six-wheel engine, steadier at speed and a little stronger.' },
    { year: 1845, rating: 2, name: 'Long-boiler engines', blurb: 'A longer boiler gets more from the coke, and goods engines with six wheels coupled.' },
    { year: 1847, rating: 2.3, name: 'Express singles and heavy goods engines', blurb: 'The Crampton and the Jenny Lind run at sixty miles an hour, and goods engines pull forty wagons.' },
    { year: 1855, rating: 2.8, name: 'Coal-burning engines', blurb: 'Fireboxes that burn coal without smoke, at half what coke costs.' },
    { year: 1862, rating: 3.3, name: 'Steel-tired engines', blurb: 'Steel tires, injectors in place of pumps, and fireboxes with a brick arch.' },
    { year: 1870, rating: 3.8, name: 'Eight-foot singles', blurb: 'Mr. Stirling\'s eight-footers for speed, and heavy six-coupled engines that pull five hundred tons of coal.' },
    { year: 1880, rating: 4.3, name: 'Bogie expresses', blurb: 'Four wheels coupled and a bogie in front, for trains with dining cars and no time to spare.' },
    { year: 1893, rating: 4.8, name: 'Compounds and eight-coupled mineral engines', blurb: 'Mr. Webb\'s compounds at Crewe divide opinion. Eight wheels coupled pull a mineral train nobody could have started in 1870.' },
    { year: 1902, rating: 5.2, name: 'Atlantics and ten-wheelers', blurb: 'Big boilers for the corridor trains, a hundred miles without a stop.' },
    { year: 1910, rating: 5.5, name: 'Superheated engines', blurb: 'Dr. Schmidt\'s superheater from Kassel dries the steam, and Mr. Churchward\'s four-cylinder engines at Swindon beat everything else on the rails.' },
  ],
  cars: [
    { year: 1830, rating: 1, name: 'Open wagons and stage-coach carriages', blurb: 'Coach bodies on rails for the first class, and open trucks for the rest.' },
    { year: 1838, rating: 1.6, name: 'Covered carriages and six-ton wagons', blurb: 'Roofs for the second class, and stronger wagons for the goods.' },
    { year: 1845, rating: 2, name: 'Parliamentary carriages and eight-ton wagons', blurb: 'Covered third-class carriages, as Mr. Gladstone\'s Act requires, and bigger wagons.' },
    { year: 1847, rating: 2.3, name: 'Six-wheel carriages and iron-framed wagons', blurb: 'Longer, steadier carriages, and wagons that carry ten tons.' },
    { year: 1855, rating: 2.8, name: 'Ten-ton wagons and continuous footboards', blurb: 'Wagons built to a standard, and carriages a guard can walk along.' },
    { year: 1863, rating: 3.3, name: 'Standard goods wagons', blurb: 'Eight-ton wagons by the ten thousand, many of them the colliers\' own, and a tin of hot water for your feet.' },
    { year: 1874, rating: 3.9, name: 'Bogie carriages and Pullman cars', blurb: 'The Midland abolishes the second class, puts cushions in the third, and buys sleeping cars from Mr. Pullman.' },
    { year: 1882, rating: 4.4, name: 'Continuous brakes and dining cars', blurb: 'One handle on the engine stops the whole train. Lunch is served at sixty miles an hour.' },
    { year: 1892, rating: 4.8, name: 'Corridor trains and steam heat', blurb: 'A corridor from end to end, lavatories, and electric light.' },
    { year: 1904, rating: 5.3, name: 'High-capacity wagons and vestibuled trains', blurb: 'Bogie wagons of thirty and forty tons, where the collieries can be got to load them.' },
  ],
  shops: [
    { year: 1830, rating: 1, name: 'Engine sheds and water cranes', blurb: 'A shed at each end, and water and coke along the way.' },
    { year: 1838, rating: 1.6, name: 'Repair shops', blurb: 'Shops that can mend an engine without sending it back to the makers.' },
    { year: 1845, rating: 2, name: 'The electric telegraph', blurb: 'Cooke and Wheatstone\'s needles let the stations warn each other of trains on the line.' },
    { year: 1847, rating: 2.3, name: 'Central works and goods depots', blurb: 'Works like Crewe and Swindon that build engines, and depots with hydraulic cranes.' },
    { year: 1855, rating: 2.8, name: 'Block working and great goods yards', blurb: 'One train to a section at a time, and yards for marshaling long goods trains.' },
    { year: 1865, rating: 3.3, name: 'Interlocked signals', blurb: 'Messrs. Saxby and Farmer\'s frame, where a signal cannot be pulled off until the points are right.' },
    { year: 1873, rating: 3.9, name: 'Steel works and hump yards', blurb: 'Rails rolled at Crewe from the company\'s own steel, and wagons sorted by gravity at Edge Hill.' },
    { year: 1883, rating: 4.4, name: 'Standard parts', blurb: 'Engines built from parts that fit one another, in a day and a night if somebody is watching.' },
    { year: 1895, rating: 4.8, name: 'Track circuits and power signaling', blurb: 'Compressed air pulls the signals, and the rails themselves tell the signalman where the train is.' },
    { year: 1907, rating: 5.3, name: 'Train control', blurb: 'A man with a telephone and a map knows where every coal train on the line is, for the first time.' },
  ],
};

const GERMAN: Record<TechPart, Generation[]> = {
  engines: [
    { year: 1835, rating: 1.4, name: 'English Patentees', blurb: 'Six-wheel engines shipped in crates from Newcastle and Manchester, with an Englishman to drive them.' },
    { year: 1841, rating: 1.8, name: 'Norris and Borsig engines', blurb: 'The bogie engine from Philadelphia, and Mr. Borsig\'s copies of it from the Chausseestrasse, which beat it in a race to Jüterbog.' },
    { year: 1846, rating: 2.2, name: 'Long-boiler engines', blurb: 'German works build them by the dozen now. Six wheels, a long boiler, and coke by the wagonload.' },
    { year: 1853, rating: 2.7, name: 'Cramptons and six-coupled goods engines', blurb: 'One great pair of wheels at the back for the expresses, and three small pairs for the coal.' },
    { year: 1860, rating: 3.1, name: 'Coal-burning standard engines', blurb: 'Ruhr coal in place of coke, crucible steel axles from Essen, and forty loaded wagons.' },
    { year: 1870, rating: 3.8, name: 'Heavy six-coupled goods engines', blurb: 'Steel tires and thirty-five tons. The pattern that will become the Prussian standard.' },
    { year: 1880, rating: 4.3, name: 'Prussian standard engines', blurb: 'One set of drawings for every works in the kingdom.' },
    { year: 1893, rating: 5, name: 'Compound and eight-coupled engines', blurb: 'The steam is used twice, and eight wheels pull a coal train a kilometer long.' },
    { year: 1902, rating: 5.25, name: 'Garbe\'s superheated engines', blurb: 'Dr. Schmidt of Kassel heats the steam again before it is used, and it does a fifth more work for the same coal.' },
    { year: 1908, rating: 5.5, name: 'The P 8 and the ten-coupled goods engine', blurb: 'Two engines for every job there is, by the thousand. The passenger one will outlast three governments.' },
    { year: 1925, rating: 5.5, name: 'The Reich\'s standard engines', blurb: 'One set of drawings for the whole Reichsbahn, the 01 for the expresses and the 44 for the coal, built in every works in the country.' },
    { year: 1933, rating: 5.5, name: 'The Flying Hamburger', blurb: 'Two diesel cars run Berlin to Hamburg at near a hundred miles an hour, faster than anything else on rails.' },
  ],
  cars: [
    { year: 1835, rating: 1.4, name: 'Coach bodies and open trucks', blurb: 'Three classes, and the third has no roof.' },
    { year: 1843, rating: 1.8, name: 'Covered coaches and four-ton wagons', blurb: 'A roof for everybody, and a fourth class with no seats that pays better than the first.' },
    { year: 1850, rating: 2.2, name: 'Five-ton wagons on Union couplings', blurb: 'Every road in the Union can couple to every other, so a wagon loaded at Leipzig is unloaded at Aachen.' },
    { year: 1857, rating: 2.7, name: 'Ten-ton coal wagons and compartment coaches', blurb: 'Iron underframes, tipping ends for the coal, and steam heat promised for the second class.' },
    { year: 1867, rating: 3.4, name: 'Steel-wheeled wagons', blurb: 'Cast steel wheels that do not burst in a frost, and brakes on every fourth wagon.' },
    { year: 1880, rating: 4.2, name: 'Standard wagons and continuous brakes', blurb: 'One pattern of wagon for the whole kingdom, and a brake the engineman works for the whole train.' },
    { year: 1892, rating: 5, name: 'Corridor trains and twenty-ton wagons', blurb: 'Bogie coaches joined end to end for the expresses, and coal in wagons of twenty tons.' },
    { year: 1909, rating: 5.5, name: 'Pool wagons and steel coaches', blurb: 'Every goods wagon in Germany belongs to one pool and goes home when it likes. Expresses have steel sides and electric light.' },
    { year: 1924, rating: 5.75, name: 'The Reich\'s steel wagons', blurb: 'Standard wagons of welded steel and automatic brakes on every goods train.' },
    { year: 1935, rating: 6, name: 'Light welded coaches', blurb: 'Coaches of welded steel at two thirds the weight, with heat and light from the axle.' },
  ],
  shops: [
    { year: 1835, rating: 1.4, name: 'Engine sheds and water cranes', blurb: 'A shed at each end, coke and water between, and a man on a tower with a basket to signal with.' },
    { year: 1843, rating: 1.8, name: 'Repair shops', blurb: 'Shops that can mend an engine without sending to England for the part or the man.' },
    { year: 1849, rating: 2.2, name: 'Siemens\' telegraph and line bells', blurb: 'Mr. Siemens\' dials and bells tell every line keeper which train is coming, and from which side.' },
    { year: 1856, rating: 2.7, name: 'Central workshops', blurb: 'Works that rebuild engines, turn wheels and train apprentices, at Witten, Karlsruhe and Esslingen.' },
    { year: 1866, rating: 3.4, name: 'Marshaling yards and coal stages', blurb: 'Yards where a train is broken up and made again down a slope, with no engine at all.' },
    { year: 1873, rating: 4, name: 'Siemens block and interlocking', blurb: 'No train may enter a section until the last has left it, and no signal can say otherwise.' },
    { year: 1888, rating: 5, name: 'Electric light and great yards', blurb: 'Yards that work all night, and shops run to a single book of rules.' },
    { year: 1906, rating: 5.5, name: 'Terminal stations and gravity yards', blurb: 'Hamburg\'s one great hall in place of four, and yards on a slope that sort four thousand wagons in a day.' },
    { year: 1926, rating: 5.75, name: 'Rail brakes and power signal boxes', blurb: 'Retarders in the humps, and one electric box in place of a dozen manned ones.' },
    { year: 1936, rating: 6, name: 'Automatic train stops', blurb: 'A magnet beside the track stops a train that runs past a signal, whatever the driver is doing.' },
  ],
};

/** The generations on offer in the country of the game in hand. */
export const GENERATIONS: Record<TechPart, Generation[]> = { engines: [], cars: [], shops: [] };
refill(GENERATIONS, AMERICAN);
onEra((id) => refill(GENERATIONS, inNation(id, AMERICAN, BRITISH, GERMAN, JAPANESE_GENERATIONS)));

/** Iron and steel rails, on the same scale. */
export const RAIL_RATING = { iron: 2.5, steel: 4.5 } as const;
/** Engines heavier than this much above the rails' rating are held to slow speeds and light trains. */
export const RAIL_HEADROOM = 1;

export const PART_LABEL: Record<TechPart | 'rails', string> = { engines: 'Engines', cars: 'Cars', shops: 'Shops and stations', rails: 'Rails' };

/** The best of a part to be had in a year. */
export function frontier(part: TechPart, year: number): number {
  const gens = GENERATIONS[part];
  let best = gens[0]?.rating ?? 1;
  for (const g of gens) if (g.year <= year) best = Math.max(best, g.rating);
  return best;
}

/**
 * The generation a rating amounts to: the best one at or below it. Several
 * come out at one rating (engines stop at what steel rail bears), so in a year
 * given it is the latest of them out by then, and otherwise the first.
 */
export function generationAt(part: TechPart, rating: number, year?: number): Generation {
  const gens = GENERATIONS[part];
  let at = gens[0]!;
  for (const g of gens) {
    if (g.rating > rating + 1e-9) continue;
    if (g.rating > at.rating + 1e-9 || (year !== undefined && g.year <= year && Math.abs(g.rating - at.rating) < 1e-9)) at = g;
  }
  return at;
}

/** The generation that comes out this year, if any. */
export function newThisYear(part: TechPart, year: number): Generation | undefined {
  return GENERATIONS[part].find((g) => g.year === year);
}

/** How far behind the best of the day a road of middling age starts. */
export const TYPICAL_BEHIND = 0.15;

/** The plant a road starts with: near the best of its day, and older the longer it has been running. */
export function startingTech(startYear: number, chartered: number): Tech {
  const behind = Math.min(0.25, Math.max(0, startYear - chartered) / 120);
  const at = (p: TechPart) => Math.round((frontier(p, startYear) - behind) * 100) / 100;
  return { engines: at('engines'), cars: at('cars'), shops: at('shops') };
}

/** A new company buys new: the best of the year. */
export function newTech(year: number): Tech {
  return { engines: frontier('engines', year), cars: frontier('cars', year), shops: frontier('shops', year) };
}

/** Each road's rails, worked out once for each shape of the map. */
const railCache = new WeakMap<Railroad, number>();

/** Rails, mile-weighted over the road's divisions. */
export function railRating(rr: Railroad | undefined): number {
  if (!rr) return RAIL_RATING.iron;
  const hit = railCache.get(rr);
  if (hit !== undefined) return hit;
  const r = railRatingOf(rr);
  railCache.set(rr, r);
  return r;
}

function railRatingOf(rr: Railroad): number {
  let miles = 0;
  let sum = 0;
  for (const s of rr.segments) {
    miles += s.miles;
    sum += s.miles * (s.rail === 'steel' ? RAIL_RATING.steel : RAIL_RATING.iron);
  }
  return miles ? sum / miles : RAIL_RATING.iron;
}

/** The best rails to be had: steel once the mills roll it. */
export function railFrontier(year: number, steelYear: number | null): number {
  return steelYear !== null && year >= steelYear ? RAIL_RATING.steel : RAIL_RATING.iron;
}

/** Engines as they work: heavy engines on light rails must be run light and slow. */
export function effectiveEngines(tech: Tech, rails: number): number {
  return Math.min(tech.engines, rails + RAIL_HEADROOM);
}

/** Interpolate along a table of [rating, value] points. */
function along(points: [number, number][], r: number): number {
  if (r <= points[0]![0]) return points[0]![1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i]!;
    if (r <= x1) {
      const [x0, y0] = points[i - 1]!;
      return y0 + ((y1 - y0) * (r - x0)) / (x1 - x0);
    }
  }
  return points.at(-1)![1];
}

// Trains of the 1840s carried a hundred tons or so; a heavy American of 1865
// pulled four or five hundred; a Consolidation on steel rail nearly twice that.
// Track capacity in operations.ts is set for the plant a typical road ran in 1865, rated 2.85.
const CAPACITY_CURVE: [number, number][] = [[1, 0.2], [2, 0.42], [2.7, 0.95], [2.85, 1], [3, 1.05], [4, 1.5], [5, 2], [5.5, 2.25], [6, 2.45], [6.5, 2.6]];
// Miles a road works its trains economically before engines must be changed,
// coaled and watered at every station: forty or fifty on the first English
// lines; by 1865 shops at the division points and the telegraph let a road
// work a through train four or five hundred miles.
const RANGE_CURVE: [number, number][] = [[1, 25], [2, 60], [2.5, 150], [2.85, 500], [4, 700], [5, 1000], [5.5, 1100], [6, 1200], [6.5, 1300]];

/** What a division carries against the 1865 standard, from the engines, cars and shops. */
export function capacityFactor(tech: Tech, rails: number): number {
  const r = 0.4 * effectiveEngines(tech, rails) + 0.4 * tech.cars + 0.2 * tech.shops;
  return Math.round(along(CAPACITY_CURVE, r) * 100) / 100;
}

/** Years after steel rails first roll before a road of middling means has relaid with them. */
const STEEL_SPREAD = 15;

/** The plant a road of middling age and means runs this year: a little behind the best, on iron until steel has spread. */
export function typicalPlant(year: number, steelYear: number | null): { tech: Tech; rails: number } {
  const at = (p: TechPart) => Math.max(1, frontier(p, year) - TYPICAL_BEHIND);
  const spread = steelYear === null ? 0 : Math.max(0, Math.min(1, (year - steelYear) / STEEL_SPREAD));
  return { tech: { engines: at('engines'), cars: at('cars'), shops: at('shops') }, rails: RAIL_RATING.iron + spread * (RAIL_RATING.steel - RAIL_RATING.iron) };
}

/** What a typical road's track carried this year, against the 1865 standard: the yardstick a road's own plant is measured by. */
export function typicalCapacity(year: number, steelYear: number | null): number {
  const t = typicalPlant(year, steelYear);
  return capacityFactor(t.tech, t.rails);
}

/** How far an engine runs before it must be changed, from the engines and the shops and stations along the line. */
export function engineRange(tech: Tech, rails: number): number {
  return Math.round(along(RANGE_CURVE, 0.6 * effectiveEngines(tech, rails) + 0.4 * tech.shops));
}

/** Extra running cost on each mile of a haul beyond the engines' range. */
export const RANGE_COST = 0.1;

/** Running costs against the engines a road typically had in the scenario's first year: newer engines burn less coal for the work. */
export function fuelFactor(tech: Tech, rails: number, startYear: number): number {
  const anchor = frontier('engines', startYear) - TYPICAL_BEHIND;
  return Math.max(0.88, Math.min(1.1, 1 - 0.04 * (effectiveEngines(tech, rails) - anchor)));
}

/** How far a road's engines and cars are behind the best of the year, averaged. */
export function serviceGap(tech: Tech, rails: number, year: number): number {
  return Math.max(0, (frontier('engines', year) - effectiveEngines(tech, rails) + frontier('cars', year) - tech.cars) / 2);
}

/** How far the whole plant is behind, averaged, for the men. */
export function plantGap(tech: Tech, year: number): number {
  return Math.max(0, TECH_PARTS.reduce((s, p) => s + Math.max(0, frontier(p, year) - tech[p]), 0) / TECH_PARTS.length);
}

/** Shippers and travellers count old engines and cars as a more costly rate: they are slow, and lose and break the goods. */
export function appealFactor(tech: Tech, rails: number, year: number): number {
  // To the nearest per cent: shippers notice a generation, not a month's deliveries, and route shares are recomputed only when it moves.
  return Math.round(Math.min(1.2, 1 + 0.06 * serviceGap(tech, rails, year)) * 100) / 100;
}

/** The men's temper, from old plant and a road falling to pieces. */
export function plantMorale(tech: Tech, year: number, condition: number): number {
  return -Math.min(0.15, 0.05 * plantGap(tech, year)) - Math.min(0.12, Math.max(0, DILAPIDATED + 0.1 - condition) * 0.4);
}

/** Revenue lost on a road falling to pieces: goods damaged, passengers frightened off. */
export function dilapidation(condition: number): number {
  return 1 - Math.min(0.05, Math.max(0, DILAPIDATED - condition) * 0.3);
}
/** Below this state of repair a road starts losing business, and its men their patience. */
export const DILAPIDATED = 0.35;

// The budgets. The superintendent buys engines and cars; the chief engineer
// builds shops, stations and yards. "Replace as they wear out" is what ordinary
// running costs already pay for; less saves money and lets the plant run down,
// more buys new and catches up with the builders.

export type Budget = 0 | 1 | 2 | 3;
export const BUDGETS: Budget[] = [0, 1, 2, 3];

export const EQUIPMENT_LABEL: Record<Budget, string> = {
  0: 'Patch up the old ones',
  1: 'Replace them as they wear out',
  2: 'Buy new ahead of need',
  3: 'The latest of everything',
};
export const FACILITIES_LABEL: Record<Budget, string> = {
  0: 'Make do',
  1: 'Keep them up',
  2: 'Build new shops and stations',
  3: 'The finest works in the country',
};

/** Spent against ordinary running costs, dollars a mile of road a year at 1865 prices. Below "as they wear out" it saves. */
export const EQUIPMENT_COST: Record<Budget, number> = { 0: -300, 1: 0, 2: 700, 3: 1600 };
export const FACILITIES_COST: Record<Budget, number> = { 0: -100, 1: 0, 2: 250, 3: 600 };
/** How fast the rating moves a month at each budget. */
export const BUDGET_PACE: Record<Budget, number> = { 0: -0.004, 1: 0.006, 2: 0.02, 3: 0.04 };
/** Old plant is scrapped no lower than this below the best of the year. */
const FLOOR_BEHIND = 2;

export const asBudget = (x: number | undefined): Budget => (x === 0 || x === 2 || x === 3 ? x : 1);

/** A month's buying, or making do, for one part. Returns the new rating. */
export function stepPart(rating: number, part: TechPart, budget: Budget, year: number, skill: number): number {
  const best = frontier(part, year);
  const pace = BUDGET_PACE[budget];
  if (pace < 0) return Math.round(Math.max(Math.max(1, best - FLOOR_BEHIND), rating + pace) * 1000) / 1000;
  if (rating >= best) return rating;
  return Math.round(Math.min(best, rating + pace * (0.8 + 0.4 * skill)) * 1000) / 1000;
}

/** Whether there is anything better to buy for these parts. */
export function behind(tech: Tech, parts: TechPart[], year: number): boolean {
  return parts.some((p) => tech[p] < frontier(p, year) - 1e-6);
}

/** What a budget costs a month on a road of this many miles. Spending above the usual stops once there is nothing better to buy. */
export function budgetCost(kind: 'equipment' | 'facilities', budget: Budget, miles: number, costLevel: number, catching: boolean): number {
  const perMile = (kind === 'equipment' ? EQUIPMENT_COST : FACILITIES_COST)[budget];
  if (perMile > 0 && !catching) return 0;
  return (perMile * miles * costLevel) / 12;
}

export const EQUIPMENT_PARTS: TechPart[] = ['engines', 'cars'];
export const FACILITIES_PARTS: TechPart[] = ['shops'];
