import { marketMapOf } from './scenarios/marketRegions';
import type { WorksKind } from './industry';
import type { RailGameState } from './railGame';

// The plant inside a works, and what better plant would do for it.
//
// Every trade found new ways of working in these years: hot stoves for the
// furnace, purifiers for the flour mill, converters for the rolling mill. Each
// has a year it can first be had, a price that goes by the size of the works,
// and some months to fit. It may make more, use less stuff, need fewer hands
// or turn out goods that fetch more.
//
// The rest of the trade buys it too, a little each year. As it spreads the
// goods from old plant fetch less beside the new, so a works that never
// improves earns a thinner margin as the years go by.
//
// On maps with regional markets only. Elsewhere a works has no plant list and
// earns as it always has. A map takes the plant of its opening year for plain
// plant: what came in before then is there to buy, but nothing falls behind
// for want of it until the year after. What every works had by a later map's
// opening (`gone`) is not offered there at all.

export interface Improvement {
  id: string;
  label: string;
  /** What it is, in a sentence. */
  blurb: string;
  /** The year and month it can first be had. */
  from: [number, number];
  /** Every works has it by this year: a map that opens then or later does not offer it. */
  gone?: number;
  /** Its price against what the works' plant cost to put up. */
  share: number;
  /** Months to fit. */
  months: number;
  /** Tons made, against before. */
  output?: number;
  /** Tons of each stuff used for a ton made, against before. */
  inputs?: Record<string, number>;
  /** The wage bill, the bought supplies and the accidents, against before. */
  hands?: number;
  supplies?: number;
  danger?: number;
  /** What the goods fetch with it, against before. */
  price?: number;
  /** What the goods fetch without it from the day it comes in, where the trade's price is for the new sort. */
  without?: number;
  /** What more of a yield it gets from a well, once. */
  yield?: number;
  /** What goods made without it lose in price once the whole trade has it. */
  behind: number;
}

/** Years from the day an improvement comes in until the whole trade has it. */
export const SPREAD_YEARS = 12;
/** The first year a map's old plant can fall behind: until then the trade's prices are for the plant it has. */
const settledOf = (scenarioId: string): number => (marketMapOf(scenarioId)?.opens ?? 0) + 1;

const IMPROVEMENTS: Partial<Record<WorksKind, Improvement[]>> = {
  colliery: [
    { id: 'pumps', label: 'Steam pumps and hoist', blurb: 'Bigger engines keep the lower workings dry and bring the coal up faster.', from: [1845, 1], share: 0.35, months: 4, output: 1.1, behind: 0.02 },
    { id: 'fan', label: 'Ventilating fan', blurb: 'A steam fan in place of a fire at the foot of the shaft, as the mine laws ask since the fire at Avondale.', from: [1870, 4], share: 0.2, months: 3, output: 1.05, danger: 0.5, behind: 0.02 },
    { id: 'haulage', label: 'Rope haulage', blurb: 'A stationary engine draws the cars along the gangways, and most of the mules go.', from: [1875, 1], share: 0.3, months: 4, hands: 0.86, behind: 0.02 },
    { id: 'cutters', label: 'Coal cutting machines', blurb: 'A pick driven by compressed air undercuts the seam, the hardest and most dangerous part of a miner\'s day.', from: [1882, 1], share: 0.3, months: 3, output: 1.06, hands: 0.92, behind: 0.02 },
    { id: 'electric', label: 'Electric haulage', blurb: 'A small locomotive on a bare wire draws the cars to the shaft faster than any rope or mule.', from: [1889, 1], share: 0.3, months: 4, hands: 0.88, behind: 0.02 },
  ],
  furnace: [
    { id: 'hotblast', label: 'Hot blast', blurb: 'The air is heated in iron pipes before it goes into the stack, and the furnace makes more iron on less coal.', from: [1840, 1], gone: 1860, share: 0.2, months: 3, output: 1.08, inputs: { Coal: 0.85 }, behind: 0.03 },
    { id: 'gas', label: 'Gas-fired boilers', blurb: 'A closed top catches the waste gas, which heats the blast and raises the steam.', from: [1844, 1], share: 0.15, months: 4, inputs: { Coal: 0.84 }, hands: 0.96, behind: 0.02 },
    { id: 'blowing', label: 'Heavy blowing engines', blurb: 'A harder blast through a taller stack drives the furnace for all it can make.', from: [1872, 1], share: 0.45, months: 6, output: 1.16, behind: 0.03 },
    { id: 'stoves', label: 'Firebrick hot stoves', blurb: 'Whitwell\'s stoves heat the blast far hotter than iron pipes can stand.', from: [1875, 6], share: 0.35, months: 6, output: 1.08, inputs: { Coal: 0.8 }, behind: 0.03 },
    { id: 'hard', label: 'Hard driving', blurb: 'Edgar Thomson\'s way, with twice the wind through a bigger hearth. The lining wears out sooner and nobody minds.', from: [1884, 1], share: 0.4, months: 6, output: 1.18, behind: 0.03 },
  ],
  sawmill: [
    { id: 'circular', label: 'Circular saws', blurb: 'A round saw never stops for the back stroke, as the old sash saws do.', from: [1842, 1], gone: 1860, share: 0.3, months: 2, output: 1.12, behind: 0.02 },
    { id: 'gang', label: 'Gang saws', blurb: 'A frame of thin blades cuts a whole log into boards at one pass and wastes less of it.', from: [1850, 1], share: 0.4, months: 3, output: 1.1, behind: 0.02 },
    { id: 'teeth', label: 'Inserted-tooth saws', blurb: 'Worn teeth are changed in minutes, where a solid saw had to be filed and hammered.', from: [1866, 6], share: 0.2, months: 1, output: 1.05, behind: 0.015 },
    { id: 'planing', label: 'Planing mill and dry kiln', blurb: 'Dressed and seasoned boards fetch more, and weigh less on the cars.', from: [1870, 1], share: 0.4, months: 4, price: 1.05, behind: 0.02 },
    { id: 'band', label: 'Band saws', blurb: 'An endless ribbon of steel, thin enough to turn into boards what other saws turn into dust.', from: [1886, 1], share: 0.5, months: 4, output: 1.1, behind: 0.02 },
  ],
  oilwells: [
    { id: 'torpedo', label: 'Roberts torpedoes', blurb: 'A charge set off at the bottom of the well cracks the sand and lets the oil in.', from: [1865, 6], share: 0.4, months: 1, yield: 1.2, danger: 1.2, behind: 0 },
    { id: 'pumping', label: 'Pumping from one engine', blurb: 'One engine works a row of wells by rods, in place of an engine to each.', from: [1869, 1], share: 0.2, months: 2, hands: 0.72, behind: 0.02 },
    { id: 'pipe', label: 'Gathering pipes', blurb: 'Two-inch pipe carries the oil to the railroad, and the teamsters go.', from: [1866, 1], share: 0.25, months: 3, price: 1.08, behind: 0.03 },
  ],
  saltworks: [
    { id: 'wells', label: 'Deeper brine wells', blurb: 'Stronger brine takes less boiling for the same salt.', from: [1842, 1], share: 0.25, months: 3, output: 1.1, inputs: { Coal: 0.9 }, behind: 0.02 },
    { id: 'grainers', label: 'Steam grainers', blurb: 'Long vats heated by steam pipes in place of kettles over a fire.', from: [1868, 1], share: 0.25, months: 4, hands: 0.85, inputs: { Coal: 0.7 }, behind: 0.02 },
    { id: 'vacuum', label: 'Vacuum pans', blurb: 'Brine boils at a low heat in a closed pan with the air pumped out, and one fire serves for three.', from: [1887, 1], share: 0.5, months: 6, hands: 0.88, inputs: { Coal: 0.6 }, behind: 0.03 },
  ],
  quarry: [
    { id: 'channeler', label: 'Steam channeling machine', blurb: 'Wardwell\'s machine cuts the long grooves that gangs of men cut by hand.', from: [1863, 11], share: 0.45, months: 2, hands: 0.86, behind: 0.02 },
    { id: 'drills', label: 'Steam rock drills', blurb: 'Burleigh\'s drills, proved in the Hoosac Tunnel, put down a hole at half the cost of hand work.', from: [1867, 1], share: 0.45, months: 2, output: 1.1, behind: 0.02 },
    { id: 'dynamite', label: 'Dynamite', blurb: 'Stronger than black powder and safer to carry than the raw oil.', from: [1870, 1], share: 0.15, months: 1, output: 1.04, behind: 0.01 },
    { id: 'air', label: 'Compressed air tools', blurb: 'One engine sends air down a hose to every drill and hammer in the pit.', from: [1888, 1], share: 0.35, months: 3, output: 1.06, hands: 0.92, behind: 0.02 },
  ],
  stockfarm: [
    { id: 'mowers', label: 'Mowing machines', blurb: 'A team and one man cut in a day what six men cut with scythes.', from: [1850, 1], gone: 1864, share: 0.2, months: 1, hands: 0.88, behind: 0.02 },
    { id: 'bulls', label: 'Pure-bred bulls', blurb: 'Shorthorn blood puts on more beef for the same corn.', from: [1866, 1], share: 0.4, months: 6, price: 1.06, behind: 0.02 },
    { id: 'wire', label: 'Barbed wire fences', blurb: 'Glidden\'s wire fences the pasture for a fraction of the price of rails, and the herders go.', from: [1875, 1], share: 0.3, months: 2, hands: 0.84, behind: 0.015 },
    { id: 'silo', label: 'Silos', blurb: 'Green corn packed away from the air feeds the herd all winter.', from: [1882, 1], share: 0.25, months: 3, output: 1.06, behind: 0.015 },
  ],
  farm: [
    { id: 'reaper', label: 'McCormick reapers', blurb: 'Two horses cut as much wheat in a day as five men with cradles, when hands are hardest to find.', from: [1847, 1], gone: 1864, share: 0.3, months: 1, hands: 0.88, behind: 0.015 },
    { id: 'harvester', label: 'Marsh harvesters', blurb: 'Two men ride the machine and bind as it goes, in place of five walking behind it.', from: [1864, 6], share: 0.3, months: 2, hands: 0.9, behind: 0.01 },
    { id: 'plows', label: 'Chilled iron plows', blurb: 'Oliver\'s plow scours clean and turns more ground in a day.', from: [1870, 1], share: 0.2, months: 1, output: 1.04, behind: 0.01 },
    { id: 'binder', label: 'Wire binders', blurb: 'The machine ties the sheaf itself, and the binding gang goes home.', from: [1875, 1], share: 0.35, months: 2, hands: 0.88, behind: 0.02 },
    { id: 'twine', label: 'Twine binders', blurb: 'Appleby\'s knotter ties with twine, so no more wire goes to the mill in the grain.', from: [1881, 1], share: 0.3, months: 1, price: 1.02, behind: 0.01 },
  ],
  flourmill: [
    { id: 'steam', label: 'Steam engine', blurb: 'It turns the stones when the river is low or frozen.', from: [1840, 1], share: 0.3, months: 3, output: 1.1, behind: 0.01 },
    { id: 'purifier', label: 'Middlings purifiers', blurb: 'Sieves and a blast of air clean the middlings, once sold for feed, into the whitest flour of all.', from: [1871, 6], share: 0.5, months: 3, price: 1.02, inputs: { Grain: 0.98 }, behind: 0.015 },
    { id: 'rolls', label: 'Roller mills', blurb: 'Chilled iron rolls from Hungary in place of the stones, with no dressing to do.', from: [1878, 1], share: 0.5, months: 6, hands: 0.85, inputs: { Grain: 0.98 }, behind: 0.015 },
    { id: 'sifter', label: 'Plansifters', blurb: 'One swinging box of sieves does the work of a floor of reels.', from: [1888, 1], share: 0.25, months: 3, hands: 0.92, price: 1.01, behind: 0.01 },
  ],
  packing: [
    { id: 'ice', label: 'Ice houses', blurb: 'Rooms cooled by winter ice let the house pack through the summer.', from: [1868, 1], share: 0.35, months: 5, output: 1.12, behind: 0.01 },
    { id: 'rendering', label: 'Steam rendering tanks', blurb: 'Lard, tallow and glue from what used to go into the river.', from: [1844, 1], share: 0.25, months: 3, price: 1.02, behind: 0.01 },
    { id: 'rail', label: 'Overhead rail', blurb: 'The carcass comes to the man on a rail, and each man makes one cut.', from: [1872, 1], share: 0.22, months: 3, hands: 0.86, behind: 0.01 },
    { id: 'compressor', label: 'Ammonia ice machines', blurb: 'The rooms stay cold whatever the winter was, and no ice is cut, hauled or stored.', from: [1887, 1], share: 0.35, months: 5, output: 1.1, behind: 0.015 },
  ],
  rollingmill: [
    { id: 'hammer', label: 'Steam hammer', blurb: 'It squeezes the slag from a ball of iron in a few blows, and can crack an egg without breaking the glass.', from: [1845, 1], gone: 1860, share: 0.2, months: 3, hands: 0.92, behind: 0.02 },
    { id: 'threehigh', label: 'Three-high rolls', blurb: 'Fritz\'s third roll sends the bar back through while it is still hot.', from: [1857, 7], share: 0.25, months: 4, output: 1.1, behind: 0.02 },
    { id: 'bessemer', label: 'Bessemer converters', blurb: 'Air blown through melted iron makes steel in a quarter of an hour. Steel rails outlast iron many times over.', from: [1867, 1], share: 1.25, months: 10, without: 0.8, behind: 0.06 },
    { id: 'gas', label: 'Siemens gas furnaces', blurb: 'Hot brick saves the heat that went up the chimney.', from: [1869, 1], share: 0.12, months: 4, inputs: { Coal: 0.65, 'Pig iron': 0.98 }, behind: 0.02 },
    { id: 'soaking', label: 'Soaking pits', blurb: 'Gjers\'s brick pits even out the heat of a steel ingot with no fire at all.', from: [1884, 1], share: 0.15, months: 3, inputs: { Coal: 0.75 }, behind: 0.02 },
    { id: 'tables', label: 'Driven roller tables', blurb: 'Steam and electric rollers carry the bar to and from the rolls, where gangs of men with tongs did it.', from: [1888, 1], share: 0.3, months: 5, output: 1.08, hands: 0.85, behind: 0.03 },
  ],
  refinery: [
    { id: 'stills', label: 'Larger stills', blurb: 'One big boiler-plate still does the work of a dozen small ones, with the same men and fire.', from: [1866, 1], share: 0.4, months: 3, output: 1.08, hands: 0.85, behind: 0.02 },
    { id: 'tankcars', label: 'Iron tank cars', blurb: 'Oil goes by the carload, with no barrels to buy, fill and lose.', from: [1869, 1], share: 0.4, months: 2, supplies: 0.5, price: 1.015, behind: 0.02 },
    { id: 'byproducts', label: 'By-product works', blurb: 'Naphtha, paraffin wax and lubricating oil from what was burned or run into the creek.', from: [1872, 1], share: 0.4, months: 5, price: 1.04, behind: 0.02 },
    { id: 'continuous', label: 'Continuous stills', blurb: 'Oil runs from still to still, each hotter than the last, and the fires never go out.', from: [1884, 1], share: 0.4, months: 5, hands: 0.88, inputs: { Coal: 0.7 }, behind: 0.02 },
  ],
  textile: [
    { id: 'corliss', label: 'Corliss engine', blurb: 'It drives the looms at one even speed and burns a third less coal.', from: [1849, 3], share: 0.2, months: 4, output: 1.06, behind: 0.01 },
    { id: 'ring', label: 'Ring frames', blurb: 'They spin without a stop, and a girl can tend them where a mule wanted a skilled man.', from: [1867, 1], share: 0.3, months: 5, hands: 0.86, behind: 0.015 },
    { id: 'sawyer', label: 'Sawyer spindles', blurb: 'A lighter spindle turns half again as fast on less power.', from: [1872, 1], share: 0.25, months: 3, output: 1.07, behind: 0.015 },
    { id: 'rabbeth', label: 'Rabbeth spindles', blurb: 'A spindle that finds its own balance runs at ten thousand turns a minute.', from: [1881, 1], share: 0.25, months: 3, output: 1.08, behind: 0.015 },
    { id: 'sprinklers', label: 'Sprinklers and electric lamps', blurb: 'No more gas flames in air full of lint, and rows of valves overhead that open by themselves in a fire.', from: [1885, 1], share: 0.15, months: 2, danger: 0.6, output: 1.02, behind: 0.01 },
  ],
  distillery: [
    { id: 'column', label: 'Column still', blurb: 'It runs day and night and gets more spirit from the same mash.', from: [1840, 1], share: 0.35, months: 3, inputs: { Grain: 0.94 }, behind: 0.01 },
    { id: 'sheds', label: 'Cattle sheds', blurb: 'Steers fatten on the spent mash, which was thrown away.', from: [1866, 1], share: 0.3, months: 2, price: 1.025, behind: 0.01 },
  ],
  wharves: [
    { id: 'hoists', label: 'Steam hoists', blurb: 'An engine on the pier does the lifting of a gang of longshoremen.', from: [1852, 1], share: 0.15, months: 2, hands: 0.84, behind: 0.02 },
    { id: 'coalpier', label: 'Coal dumping pier', blurb: 'The cars run out on trestles and drop their coal straight into the hold.', from: [1870, 1], share: 0.25, months: 5, output: 1.1, behind: 0.02 },
    { id: 'hoistbridge', label: 'Brown hoisting machines', blurb: 'A traveling bridge lifts coal and ore out of the hold and sets it down two hundred feet away.', from: [1882, 1], share: 0.35, months: 4, output: 1.08, hands: 0.88, behind: 0.02 },
  ],
};

/** Whether works in this game have plant to improve. */
export const hasPlant = (scenarioId: string): boolean => !!marketMapOf(scenarioId);

const at = (year: number, month: number) => year * 12 + month - 1;

/** Every improvement a kind of works can ever have in this game, the earliest first. */
export function improvementsFor(kind: WorksKind, scenarioId: string): Improvement[] {
  const opens = marketMapOf(scenarioId)?.opens;
  return opens === undefined ? [] : (IMPROVEMENTS[kind] ?? []).filter((i) => !i.gone || opens < i.gone);
}

/** Whether an improvement can be had yet. */
export const isOut = (i: Improvement, year: number, month: number): boolean => at(year, month) >= at(...i.from);

export function improvementOf(kind: WorksKind, id: string): Improvement | undefined {
  return IMPROVEMENTS[kind]?.find((i) => i.id === id);
}

/** How far through the trade an improvement has spread on a map, 0 to 1. */
export function spreadOf(i: Improvement, scenarioId: string, year: number, month: number): number {
  const start = Math.max(at(...i.from), at(settledOf(scenarioId), 1));
  return Math.max(0, Math.min(1, (at(year, month) - start) / (SPREAD_YEARS * 12)));
}

/** What a works' own plant does to its working, against the plain plant it was founded with. */
export interface PlantEffect {
  output: number;
  hands: number;
  supplies: number;
  danger: number;
  inputs: Record<string, number>;
}

const PLAIN: PlantEffect = { output: 1, hands: 1, supplies: 1, danger: 1, inputs: {} };

export function plantEffect(kind: WorksKind, plant?: string[]): PlantEffect {
  if (!plant?.length) return PLAIN;
  const e: PlantEffect = { output: 1, hands: 1, supplies: 1, danger: 1, inputs: {} };
  for (const i of IMPROVEMENTS[kind] ?? []) {
    if (!plant.includes(i.id)) continue;
    e.output *= i.output ?? 1;
    e.hands *= i.hands ?? 1;
    e.supplies *= i.supplies ?? 1;
    e.danger *= i.danger ?? 1;
    for (const [k, v] of Object.entries(i.inputs ?? {})) e.inputs[k] = (e.inputs[k] ?? 1) * v;
  }
  return e;
}

/** What a works' goods fetch against the trade's price: more for what better plant makes, less as old plant falls behind. */
export function plantPrice(kind: WorksKind, scenarioId: string, plant: string[] | undefined, year: number, month: number): number {
  let k = 1;
  for (const i of improvementsFor(kind, scenarioId)) {
    if (plant?.includes(i.id)) k *= i.price ?? 1;
    else if (isOut(i, year, month)) k *= (i.without ?? 1) * (1 - i.behind * spreadOf(i, scenarioId, year, month));
  }
  return k;
}

/** The part of the price a works loses to rivals with better plant. */
export function behindTrade(kind: WorksKind, scenarioId: string, plant: string[] | undefined, year: number, month: number): number {
  let k = 1;
  for (const i of improvementsFor(kind, scenarioId)) if (!plant?.includes(i.id) && isOut(i, year, month)) k *= 1 - i.behind * spreadOf(i, scenarioId, year, month);
  return 1 - k;
}

/** A steady draw from 0 to 1 for one owner and one improvement. */
function draw(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** How long other owners wait before they buy an improvement: the quick a year, the slow this many more. */
const OWNERS_WAIT = 1;
const OWNERS_SPREAD = 7;

/** The plant other owners have by now, each buying in his own time. `owner` names the works. */
export function ownersPlant(kind: WorksKind, scenarioId: string, owner: string, year: number, month: number): string[] {
  const now = at(year, month);
  const first = at(settledOf(scenarioId) - 1, 1);
  return improvementsFor(kind, scenarioId)
    .filter((i) => now >= Math.max(at(...i.from), first) + 12 * (OWNERS_WAIT + OWNERS_SPREAD * draw(`${owner}|${i.id}`)))
    .map((i) => i.id);
}

/** What a list of improvements adds to the price of putting up plant, as a share of it. */
export function plantShare(kind: WorksKind, plant?: string[]): number {
  if (!plant?.length) return 0;
  return (IMPROVEMENTS[kind] ?? []).reduce((s, i) => s + (plant.includes(i.id) ? i.share : 0), 0);
}

/** What it does, in a few words for a tile's bullets. */
export function effectWords(i: Improvement): string[] {
  const off = (x: number) => `${Math.round((1 - x) * 100)}%`;
  const on = (x: number) => `${Math.round((x - 1) * 1000) / 10}%`;
  return [
    ...(i.yield ? [`The wells give ${on(i.yield)} more, and then fall away as before.`] : []),
    ...(i.output ? [`Makes ${on(i.output)} more with the same hands.`] : []),
    ...Object.entries(i.inputs ?? {}).map(([k, v]) => `Uses ${off(v)} less ${k.toLowerCase()} a ton.`),
    ...(i.hands ? [`Cuts the wage bill by ${off(i.hands)}.`] : []),
    ...(i.supplies ? [`Cuts the bill for supplies by ${off(i.supplies)}.`] : []),
    ...(i.price ? [`Its goods fetch ${on(i.price)} more.`] : []),
    ...(i.without ? [`Its goods fetch ${on(1 / i.without)} more, the price of steel over iron.`] : []),
    ...(i.danger ? [i.danger < 1 ? `Accidents fall by ${off(i.danger)}.` : `Accidents rise by ${on(i.danger)}.`] : []),
  ];
}

/** An improvement's name inside a sentence, with an article where it wants one. */
export function midLabel(i: Improvement): string {
  const proper = /^(Roberts|Marsh|Siemens|Corliss|Sawyer|Bessemer|McCormick|Rabbeth|Brown)/.test(i.label);
  const name = proper ? i.label : i.label.charAt(0).toLowerCase() + i.label.slice(1);
  return /(fan|mill|engine|still|pier|channeling machine|kiln|hammer)$/i.test(i.label) ? `a ${name}` : i.id === 'rail' ? `an ${name}` : name;
}

/**
 * Works in a save made before there was plant to buy. They are given what
 * works like theirs have by now, and a mill that rolled steel keeps its
 * converters, so no owner wakes to find his works behind the trade.
 */
export function withPlant(state: RailGameState): RailGameState {
  const { scenarioId, year, month } = state;
  const old = (w: { plant?: string[] }) => !w.plant;
  if (!hasPlant(scenarioId) || !(state.industries?.some(old) || state.rivalWorks?.some(old))) return state;
  const fit = <T extends { kind: WorksKind; city: string; plant?: string[] }>(w: T): T => {
    if (!old(w)) return w;
    const plant = ownersPlant(w.kind, scenarioId, `${w.city}|${w.kind}`, year, month);
    const steel = improvementOf(w.kind, 'bessemer');
    if (steel && isOut(steel, year, month) && !plant.includes(steel.id)) plant.push(steel.id);
    return { ...w, plant };
  };
  return { ...state, ...(state.industries ? { industries: state.industries.map(fit) } : {}), ...(state.rivalWorks ? { rivalWorks: state.rivalWorks.map(fit) } : {}) };
}
