import { marketMapOf } from './scenarios/marketRegions';
import { isWorldMap, nationOf, type Nation } from './era';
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
//
// The dates are America's. Britain, Germany, Japan and the world maps have
// some of their own (AT_HOME), and what is said of them there leaves the
// American makers out (ABROAD).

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
    { id: 'washer', label: 'Coal washery', blurb: 'Water carries the slate out of the small coal, and the coke ovens and the bakers pay more for it.', from: [1894, 1], share: 0.25, months: 4, price: 1.03, behind: 0.015 },
    { id: 'conveyor', label: 'Face conveyors', blurb: 'A moving belt along the coal face takes the place of the boys who filled and pushed the cars.', from: [1906, 1], share: 0.3, months: 3, output: 1.08, hands: 0.93, behind: 0.02 },
    { id: 'loaders', label: 'Loading machines', blurb: 'Steel arms gather the broken coal onto the belt, and the shovel is hung up.', from: [1922, 1], share: 0.35, months: 3, output: 1.06, hands: 0.86, behind: 0.02 },
  ],
  furnace: [
    { id: 'hotblast', label: 'Hot blast', blurb: 'The air is heated in iron pipes before it goes into the stack, and the furnace makes more iron on less coal.', from: [1840, 1], gone: 1860, share: 0.2, months: 3, output: 1.08, inputs: { Coal: 0.85 }, behind: 0.03 },
    { id: 'gas', label: 'Gas-fired boilers', blurb: 'A closed top catches the waste gas, which heats the blast and raises the steam.', from: [1844, 1], share: 0.15, months: 4, inputs: { Coal: 0.84 }, hands: 0.96, behind: 0.02 },
    { id: 'blowing', label: 'Heavy blowing engines', blurb: 'A harder blast through a taller stack drives the furnace for all it can make.', from: [1872, 1], share: 0.45, months: 6, output: 1.16, behind: 0.03 },
    { id: 'stoves', label: 'Firebrick hot stoves', blurb: 'Whitwell\'s stoves heat the blast far hotter than iron pipes can stand.', from: [1875, 6], share: 0.35, months: 6, output: 1.08, inputs: { Coal: 0.8 }, behind: 0.03 },
    { id: 'hard', label: 'Hard driving', blurb: 'Edgar Thomson\'s way, with twice the wind through a bigger hearth. The lining wears out sooner and nobody minds.', from: [1884, 1], share: 0.4, months: 6, output: 1.18, behind: 0.03 },
    { id: 'skip', label: 'Skip hoist and casting machine', blurb: 'Cars on an incline fill the furnace top, and an endless chain of molds takes the iron. The men with barrows and sledges go.', from: [1897, 1], share: 0.35, months: 5, hands: 0.78, behind: 0.02 },
    { id: 'gasengine', label: 'Gas blowing engines', blurb: 'The furnace blows itself on its own waste gas, with some left over to light the town.', from: [1903, 1], share: 0.4, months: 6, inputs: { Coal: 0.9 }, behind: 0.02 },
    { id: 'sinter', label: 'Sinter plant', blurb: 'Fine ore and dust are baked into lumps the blast cannot carry off.', from: [1914, 1], share: 0.3, months: 6, output: 1.07, inputs: { Coal: 0.92 }, behind: 0.02 },
  ],
  sawmill: [
    { id: 'circular', label: 'Circular saws', blurb: 'A round saw never stops for the back stroke, as the old sash saws do.', from: [1842, 1], gone: 1860, share: 0.3, months: 2, output: 1.12, behind: 0.02 },
    { id: 'gang', label: 'Gang saws', blurb: 'A frame of thin blades cuts a whole log into boards at one pass and wastes less of it.', from: [1850, 1], share: 0.4, months: 3, output: 1.1, behind: 0.02 },
    { id: 'teeth', label: 'Inserted-tooth saws', blurb: 'Worn teeth are changed in minutes, where a solid saw had to be filed and hammered.', from: [1866, 6], share: 0.2, months: 1, output: 1.05, behind: 0.015 },
    { id: 'planing', label: 'Planing mill and dry kiln', blurb: 'Dressed and seasoned boards fetch more, and weigh less on the cars.', from: [1870, 1], share: 0.4, months: 4, price: 1.05, behind: 0.02 },
    { id: 'band', label: 'Band saws', blurb: 'An endless ribbon of steel, thin enough to turn into boards what other saws turn into dust.', from: [1886, 1], share: 0.5, months: 4, output: 1.1, behind: 0.02 },
    { id: 'motors', label: 'Electric drive', blurb: 'A motor to each saw does away with the shafts and belts under the floor.', from: [1905, 1], share: 0.25, months: 3, output: 1.04, hands: 0.93, behind: 0.015 },
  ],
  oilwells: [
    { id: 'torpedo', label: 'Roberts torpedoes', blurb: 'A charge set off at the bottom of the well cracks the sand and lets the oil in.', from: [1865, 6], share: 0.4, months: 1, yield: 1.2, danger: 1.2, behind: 0 },
    { id: 'pumping', label: 'Pumping from one engine', blurb: 'One engine works a row of wells by rods, in place of an engine to each.', from: [1869, 1], share: 0.2, months: 2, hands: 0.72, behind: 0.02 },
    { id: 'pipe', label: 'Gathering pipes', blurb: 'Two-inch pipe carries the oil to the railroad, and the teamsters go.', from: [1866, 1], share: 0.25, months: 3, price: 1.08, behind: 0.03 },
    { id: 'rotary', label: 'Rotary drilling', blurb: 'A turning bit and a stream of mud reach sands the old cable tools could never get to.', from: [1901, 1], share: 0.5, months: 3, yield: 1.25, behind: 0 },
    { id: 'vacuumpump', label: 'Gas pumped back into the sand', blurb: 'Gas put down one well drives the oil it left behind to the others.', from: [1916, 1], share: 0.35, months: 4, yield: 1.2, behind: 0 },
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
    { id: 'shovel', label: 'Steam shovels', blurb: 'One machine and three men load what a gang of forty did.', from: [1900, 1], share: 0.5, months: 2, output: 1.08, hands: 0.8, behind: 0.02 },
  ],
  stockfarm: [
    { id: 'mowers', label: 'Mowing machines', blurb: 'A team and one man cut in a day what six men cut with scythes.', from: [1850, 1], gone: 1864, share: 0.2, months: 1, hands: 0.88, behind: 0.02 },
    { id: 'bulls', label: 'Pure-bred bulls', blurb: 'Shorthorn blood puts on more beef for the same corn.', from: [1866, 1], share: 0.4, months: 6, price: 1.06, behind: 0.02 },
    { id: 'wire', label: 'Barbed wire fences', blurb: 'Glidden\'s wire fences the pasture for a fraction of the price of rails, and the herders go.', from: [1875, 1], share: 0.3, months: 2, hands: 0.84, behind: 0.015 },
    { id: 'silo', label: 'Silos', blurb: 'Green corn packed away from the air feeds the herd all winter.', from: [1882, 1], share: 0.25, months: 3, output: 1.06, behind: 0.015 },
    { id: 'dip', label: 'Dipping vats and vaccines', blurb: 'The herd is walked through a trough and pricked with a needle, and the fevers that took a tenth of it stop.', from: [1906, 1], share: 0.2, months: 2, output: 1.06, behind: 0.015 },
    { id: 'tractor', label: 'Tractors', blurb: 'It mows, hauls and pumps, and eats nothing on Sunday.', from: [1918, 1], share: 0.35, months: 1, hands: 0.88, behind: 0.015 },
  ],
  farm: [
    { id: 'reaper', label: 'McCormick reapers', blurb: 'Two horses cut as much wheat in a day as five men with cradles, when hands are hardest to find.', from: [1847, 1], gone: 1864, share: 0.3, months: 1, hands: 0.88, behind: 0.015 },
    { id: 'harvester', label: 'Marsh harvesters', blurb: 'Two men ride the machine and bind as it goes, in place of five walking behind it.', from: [1864, 6], share: 0.3, months: 2, hands: 0.9, behind: 0.01 },
    { id: 'plows', label: 'Chilled iron plows', blurb: 'Oliver\'s plow scours clean and turns more ground in a day.', from: [1870, 1], share: 0.2, months: 1, output: 1.04, behind: 0.01 },
    { id: 'binder', label: 'Wire binders', blurb: 'The machine ties the sheaf itself, and the binding gang goes home.', from: [1875, 1], share: 0.35, months: 2, hands: 0.88, behind: 0.02 },
    { id: 'twine', label: 'Twine binders', blurb: 'Appleby\'s knotter ties with twine, so no more wire goes to the mill in the grain.', from: [1881, 1], share: 0.3, months: 1, price: 1.02, behind: 0.01 },
    { id: 'phosphate', label: 'Bought fertilizer', blurb: 'Phosphate, potash and nitrate by the bag give a tired field back what the wheat took.', from: [1890, 1], share: 0.2, months: 1, output: 1.08, behind: 0.015 },
    { id: 'tractor', label: 'Tractors', blurb: 'One man plows in a day what took four men and sixteen horses.', from: [1917, 1], share: 0.4, months: 1, hands: 0.84, behind: 0.02 },
  ],
  flourmill: [
    { id: 'steam', label: 'Steam engine', blurb: 'It turns the stones when the river is low or frozen.', from: [1840, 1], share: 0.3, months: 3, output: 1.1, behind: 0.01 },
    { id: 'purifier', label: 'Middlings purifiers', blurb: 'Sieves and a blast of air clean the middlings, once sold for feed, into the whitest flour of all.', from: [1871, 6], share: 0.5, months: 3, price: 1.02, inputs: { Grain: 0.98 }, behind: 0.015 },
    { id: 'rolls', label: 'Roller mills', blurb: 'Chilled iron rolls from Hungary in place of the stones, with no dressing to do.', from: [1878, 1], share: 0.5, months: 6, hands: 0.85, inputs: { Grain: 0.98 }, behind: 0.015 },
    { id: 'sifter', label: 'Plansifters', blurb: 'One swinging box of sieves does the work of a floor of reels.', from: [1888, 1], share: 0.25, months: 3, hands: 0.92, price: 1.01, behind: 0.01 },
    { id: 'intake', label: 'Steel grain bins', blurb: 'Belts and suction lift the grain from the cars to fireproof bins, and nobody carries a sack.', from: [1900, 1], share: 0.35, months: 5, hands: 0.88, behind: 0.01 },
    { id: 'motors', label: 'Electric drive', blurb: 'Bought current turns the rolls, and the boiler house comes down.', from: [1908, 1], share: 0.2, months: 3, hands: 0.94, behind: 0.01 },
  ],
  packing: [
    { id: 'ice', label: 'Ice houses', blurb: 'Rooms cooled by winter ice let the house pack through the summer.', from: [1868, 1], share: 0.35, months: 5, output: 1.12, behind: 0.01 },
    { id: 'rendering', label: 'Steam rendering tanks', blurb: 'Lard, tallow and glue from what used to go into the river.', from: [1844, 1], share: 0.25, months: 3, price: 1.02, behind: 0.01 },
    { id: 'rail', label: 'Overhead rail', blurb: 'The carcass comes to the man on a rail, and each man makes one cut.', from: [1872, 1], share: 0.22, months: 3, hands: 0.86, behind: 0.01 },
    { id: 'compressor', label: 'Ammonia ice machines', blurb: 'The rooms stay cold whatever the winter was, and no ice is cut, hauled or stored.', from: [1887, 1], share: 0.35, months: 5, output: 1.1, behind: 0.015 },
    { id: 'canning', label: 'Canning line', blurb: 'The cheap cuts go into tins that keep for years, and armies buy them by the million.', from: [1896, 1], share: 0.25, months: 3, price: 1.02, behind: 0.01 },
    { id: 'motors', label: 'Powered conveyors', blurb: 'Electric chains move the line at the speed the office sets.', from: [1908, 1], share: 0.25, months: 3, hands: 0.9, behind: 0.015 },
  ],
  rollingmill: [
    { id: 'hammer', label: 'Steam hammer', blurb: 'It squeezes the slag from a ball of iron in a few blows, and can crack an egg without breaking the glass.', from: [1845, 1], gone: 1860, share: 0.2, months: 3, hands: 0.92, behind: 0.02 },
    { id: 'threehigh', label: 'Three-high rolls', blurb: 'Fritz\'s third roll sends the bar back through while it is still hot.', from: [1857, 7], share: 0.25, months: 4, output: 1.1, behind: 0.02 },
    { id: 'bessemer', label: 'Bessemer converters', blurb: 'Air blown through melted iron makes steel in a quarter of an hour. Steel rails outlast iron many times over.', from: [1867, 1], share: 1.25, months: 10, without: 0.8, behind: 0.06 },
    { id: 'gas', label: 'Siemens gas furnaces', blurb: 'Hot brick saves the heat that went up the chimney.', from: [1869, 1], share: 0.12, months: 4, inputs: { Coal: 0.65, 'Pig iron': 0.98 }, behind: 0.02 },
    { id: 'soaking', label: 'Soaking pits', blurb: 'Gjers\'s brick pits even out the heat of a steel ingot with no fire at all.', from: [1884, 1], share: 0.15, months: 3, inputs: { Coal: 0.75 }, behind: 0.02 },
    { id: 'tables', label: 'Driven roller tables', blurb: 'Steam and electric rollers carry the bar to and from the rolls, where gangs of men with tongs did it.', from: [1888, 1], share: 0.3, months: 5, output: 1.08, hands: 0.85, behind: 0.03 },
    { id: 'openhearth', label: 'Open-hearth furnaces', blurb: 'A slow heat of eight hours makes better steel than the converter, and half of what goes in can be scrap.', from: [1892, 1], share: 0.6, months: 8, price: 1.03, inputs: { 'Pig iron': 0.85 }, behind: 0.03 },
    { id: 'motors', label: 'Electric drive', blurb: 'Motors turn the rolls, start in seconds and burn nothing while they wait.', from: [1907, 1], share: 0.3, months: 5, inputs: { Coal: 0.8 }, hands: 0.94, behind: 0.02 },
    { id: 'continuous', label: 'Continuous mill', blurb: 'The bar runs through a dozen stands in a line and never turns back.', from: [1924, 1], share: 0.7, months: 10, output: 1.15, hands: 0.85, behind: 0.03 },
  ],
  refinery: [
    { id: 'stills', label: 'Larger stills', blurb: 'One big boiler-plate still does the work of a dozen small ones, with the same men and fire.', from: [1866, 1], share: 0.4, months: 3, output: 1.08, hands: 0.85, behind: 0.02 },
    { id: 'tankcars', label: 'Iron tank cars', blurb: 'Oil goes by the carload, with no barrels to buy, fill and lose.', from: [1869, 1], share: 0.4, months: 2, supplies: 0.5, price: 1.015, behind: 0.02 },
    { id: 'byproducts', label: 'By-product works', blurb: 'Naphtha, paraffin wax and lubricating oil from what was burned or run into the creek.', from: [1872, 1], share: 0.4, months: 5, price: 1.04, behind: 0.02 },
    { id: 'continuous', label: 'Continuous stills', blurb: 'Oil runs from still to still, each hotter than the last, and the fires never go out.', from: [1884, 1], share: 0.4, months: 5, hands: 0.88, inputs: { Coal: 0.7 }, behind: 0.02 },
    { id: 'cracking', label: 'Burton stills', blurb: 'Heat under pressure breaks heavy oil into gasoline, and a barrel of crude gives twice as much.', from: [1913, 1], share: 0.6, months: 6, price: 1.08, behind: 0.03 },
    { id: 'pipestill', label: 'Pipe stills', blurb: 'The oil is heated in coils and split in one tall tower, with a tenth of the men.', from: [1926, 1], share: 0.45, months: 6, hands: 0.8, inputs: { Coal: 0.75 }, behind: 0.02 },
  ],
  textile: [
    { id: 'corliss', label: 'Corliss engine', blurb: 'It drives the looms at one even speed and burns a third less coal.', from: [1849, 3], share: 0.2, months: 4, output: 1.06, behind: 0.01 },
    { id: 'ring', label: 'Ring frames', blurb: 'They spin without a stop, and a girl can tend them where a mule wanted a skilled man.', from: [1867, 1], share: 0.3, months: 5, hands: 0.86, behind: 0.015 },
    { id: 'sawyer', label: 'Sawyer spindles', blurb: 'A lighter spindle turns half again as fast on less power.', from: [1872, 1], share: 0.25, months: 3, output: 1.07, behind: 0.015 },
    { id: 'rabbeth', label: 'Rabbeth spindles', blurb: 'A spindle that finds its own balance runs at ten thousand turns a minute.', from: [1881, 1], share: 0.25, months: 3, output: 1.08, behind: 0.015 },
    { id: 'sprinklers', label: 'Sprinklers and electric lamps', blurb: 'No more gas flames in air full of lint, and rows of valves overhead that open by themselves in a fire.', from: [1885, 1], share: 0.15, months: 2, danger: 0.6, output: 1.02, behind: 0.01 },
    { id: 'northrop', label: 'Northrop looms', blurb: 'The loom changes its own shuttle and stops when a thread breaks, so one weaver minds sixteen.', from: [1895, 1], share: 0.4, months: 5, hands: 0.85, behind: 0.02 },
    { id: 'motors', label: 'Electric drive', blurb: 'Steady motors in place of the great engine and its ropes.', from: [1904, 1], share: 0.25, months: 4, output: 1.05, behind: 0.015 },
    { id: 'draft', label: 'High-draft spinning', blurb: 'Leather aprons draw the yarn out in one pass where it took three, and the frames between are sold for scrap.', from: [1924, 1], share: 0.3, months: 4, hands: 0.86, output: 1.03, behind: 0.02 },
  ],
  distillery: [
    { id: 'column', label: 'Column still', blurb: 'It runs day and night and gets more spirit from the same mash.', from: [1840, 1], share: 0.35, months: 3, inputs: { Grain: 0.94 }, behind: 0.01 },
    { id: 'sheds', label: 'Cattle sheds', blurb: 'Steers fatten on the spent mash, which was thrown away.', from: [1866, 1], share: 0.3, months: 2, price: 1.025, behind: 0.01 },
    { id: 'yeast', label: 'Pure yeast', blurb: 'A culture from one good cell gives the same spirit every time, and no more sour vats.', from: [1888, 1], share: 0.15, months: 2, output: 1.05, behind: 0.01 },
  ],
  wharves: [
    { id: 'hoists', label: 'Steam hoists', blurb: 'An engine on the pier does the lifting of a gang of longshoremen.', from: [1852, 1], share: 0.15, months: 2, hands: 0.84, behind: 0.02 },
    { id: 'coalpier', label: 'Coal dumping pier', blurb: 'The cars run out on trestles and drop their coal straight into the hold.', from: [1870, 1], share: 0.25, months: 5, output: 1.1, behind: 0.02 },
    { id: 'hoistbridge', label: 'Brown hoisting machines', blurb: 'A traveling bridge lifts coal and ore out of the hold and sets it down two hundred feet away.', from: [1882, 1], share: 0.35, months: 4, output: 1.08, hands: 0.88, behind: 0.02 },
    { id: 'cranes', label: 'Electric cranes', blurb: 'They run along the quay on rails and drop a load wherever the car stands.', from: [1899, 1], share: 0.35, months: 4, hands: 0.86, output: 1.04, behind: 0.02 },
    { id: 'belts', label: 'Belts and grain suckers', blurb: 'A ship\'s hold of wheat is drawn up a pipe and weighed before the captain has gone ashore.', from: [1908, 1], share: 0.3, months: 4, output: 1.08, behind: 0.02 },
  ],
};

type Local = Partial<Pick<Improvement, 'label' | 'blurb' | 'from' | 'gone'>>;
type Locals = Partial<Record<WorksKind, Record<string, Local>>>;

/** What is said of them outside America, where the American maker or the American mine means nothing. */
const ABROAD: Locals = {
  colliery: { fan: { blurb: 'A great steam fan draws the foul air up the shaft in place of a fire at its foot.', from: [1864, 1] } },
  furnace: { stoves: { blurb: 'Cowper\'s stoves heat the blast far hotter than iron pipes can stand.' }, hard: { blurb: 'The American way, with twice the wind through a bigger hearth. The lining wears out sooner and nobody minds.' } },
  quarry: {
    channeler: { label: 'Steam channeling machine', blurb: 'It cuts the long grooves that gangs of men cut by hand.' },
    drills: { blurb: 'The drills that went through Mont Cenis put down a hole at half the cost of hand work.' },
  },
  stockfarm: { wire: { blurb: 'It fences the pasture for a fraction of the price of rails or stone, and the herders go.' }, silo: { blurb: 'Green fodder packed away from the air feeds the herd all winter.' }, bulls: { blurb: 'Shorthorn blood puts on more beef for the same feed.' } },
  farm: {
    reaper: { label: 'Reaping machines' }, harvester: { label: 'Sheaf-delivery reapers', blurb: 'The machine rakes off its own sheaves, in place of the man who walked beside it.' }, plows: { blurb: 'They scour clean and turn more ground in a day.' },
    binder: { blurb: 'The machine ties the sheaf itself, and the binding gang goes home.' }, twine: { blurb: 'The knotter ties with twine, so no more wire goes to the mill in the grain.' },
    tractor: { blurb: 'One man plows in a day what took four men and their horses.' },
  },
  rollingmill: { threehigh: { blurb: 'A third roll sends the bar back through while it is still hot.' }, soaking: { from: [1882, 6] } },
  wharves: { hoistbridge: { label: 'Traveling bridge hoists' } },
};

/** The same plant by each country's own dates, where they are far from America's, and under its own name. The dates are approximate. */
const AT_HOME: Partial<Record<Nation | `world-${string}`, Locals>> = {
  gb: {
    colliery: { haulage: { from: [1846, 1], blurb: 'A stationary engine draws the tubs along the main roads on an endless rope, and most of the ponies go.' }, cutters: { from: [1888, 1] }, electric: { blurb: 'A motor at the pit bottom works the ropes, and another works the pumps.' } },
    furnace: { gas: { from: [1850, 1] }, blowing: { from: [1866, 1], blurb: 'Cleveland builds them eighty feet high and drives them for all they can make.' }, stoves: { from: [1862, 1] }, hard: { from: [1897, 1] } },
    farm: { reaper: { from: [1851, 5] }, plows: { label: 'Steam plows', from: [1858, 1], blurb: 'Two of Fowler\'s engines drag the plow across the field on a wire rope, and go deeper than any team.' }, phosphate: { from: [1846, 1] } },
    flourmill: { purifier: { from: [1877, 1] }, rolls: { from: [1880, 1] } },
    rollingmill: { threehigh: { label: 'Reversing mill', from: [1866, 1], blurb: 'Ramsbottom\'s rolls turn back for the return, so the bar is worked both ways while it is hot.' }, bessemer: { from: [1860, 1] }, gas: { from: [1861, 1] }, openhearth: { from: [1880, 1] } },
    textile: { corliss: { from: [1863, 1] }, ring: { from: [1880, 1] }, sawyer: { from: [1880, 1] }, rabbeth: { from: [1885, 1] }, northrop: { from: [1904, 1] } },
    wharves: { hoists: { label: 'Hydraulic cranes', from: [1848, 1], blurb: 'Water under pressure does the lifting at the turn of a tap, as Armstrong showed them on the Newcastle quay.' }, coalpier: { label: 'Coal hoists', from: [1857, 1], blurb: 'The whole wagon is lifted, tipped into the hold and set down empty.' } },
  },
  de: {
    colliery: { haulage: { from: [1868, 1] }, cutters: { from: [1904, 1] }, electric: { from: [1883, 1], blurb: 'Siemens\'s small locomotive draws the cars to the shaft faster than any rope or pony.' } },
    furnace: { gas: { blurb: 'Faber du Faur caught the waste gas at Wasseralfingen, and it heats the blast and raises the steam.' }, stoves: { from: [1870, 1] }, hard: { from: [1899, 1] }, gasengine: { from: [1900, 1] } },
    farm: { reaper: { from: [1856, 1] }, plows: { label: 'Sack\'s plows', from: [1863, 1] }, phosphate: { from: [1862, 1], blurb: 'Stassfurt potash and phosphate give a tired field back what the rye took.' }, binder: { from: [1880, 1] }, twine: { from: [1884, 1] }, tractor: { from: [1924, 1] } },
    flourmill: { rolls: { from: [1874, 1] }, purifier: { from: [1868, 1] } },
    rollingmill: { bessemer: { from: [1864, 1] }, gas: { from: [1866, 1] }, openhearth: { from: [1886, 1] } },
    textile: { corliss: { from: [1866, 1] }, ring: { from: [1880, 1] }, sawyer: { from: [1880, 1] }, rabbeth: { from: [1886, 1] }, northrop: { from: [1904, 1] } },
    distillery: { sheds: { from: [1844, 1] } },
  },
  jp: {
    colliery: { cutters: { from: [1911, 1] }, electric: { from: [1898, 1] }, conveyor: { from: [1920, 1] }, loaders: { from: [1936, 1] } },
    furnace: { hard: { from: [1909, 1] }, blowing: { from: [1894, 1] }, stoves: { from: [1894, 1] }, skip: { from: [1909, 1] }, gasengine: { from: [1917, 1] }, sinter: { from: [1926, 1] } },
    rollingmill: { bessemer: { from: [1901, 1] }, gas: { from: [1890, 1] }, soaking: { from: [1901, 1] }, tables: { from: [1906, 1] }, openhearth: { from: [1903, 1] }, motors: { from: [1916, 1] }, continuous: { from: [1937, 1] } },
    textile: {
      corliss: { from: [1881, 1] }, ring: { from: [1887, 1] }, sawyer: { from: [1887, 1] }, rabbeth: { from: [1889, 1] },
      northrop: { label: 'Toyoda looms', from: [1926, 1], blurb: 'Sakichi Toyoda\'s loom changes its own shuttle at full speed, so one girl minds fifty. The English have bought the patent.' },
    },
    flourmill: { rolls: { from: [1890, 1] }, purifier: { from: [1890, 1] } },
    farm: { reaper: { from: [1890, 1] }, phosphate: { from: [1888, 1], blurb: 'Bean cake from Manchuria and phosphate by the bag give the paddy back what the rice took.' }, tractor: { from: [1938, 1] } },
    wharves: { coalpier: { from: [1903, 1] }, hoistbridge: { from: [1909, 1] }, cranes: { from: [1911, 1] }, belts: { from: [1920, 1] } },
  },
  'world-europe': {
    colliery: { haulage: { from: [1860, 1] }, cutters: { from: [1895, 1] }, electric: { from: [1883, 1], blurb: 'Siemens\'s small locomotive draws the cars to the shaft faster than any rope or pony.' } },
    furnace: { gas: { from: [1850, 1] }, stoves: { from: [1862, 1] }, hard: { from: [1898, 1] }, gasengine: { from: [1899, 1] } },
    farm: { reaper: { from: [1852, 1] }, plows: { label: 'Steam plows', from: [1858, 1], blurb: 'Two engines drag the plow across the field on a wire rope, and go deeper than any team.' }, phosphate: { from: [1862, 1], blurb: 'Stassfurt potash and phosphate give a tired field back what the wheat took.' }, binder: { from: [1880, 1] }, twine: { from: [1884, 1] } },
    flourmill: { rolls: { from: [1874, 1], blurb: 'The porcelain and iron rolls of Budapest take the place of the stones, and leave the bran in one piece.' }, purifier: { from: [1868, 1] } },
    rollingmill: { bessemer: { from: [1862, 1] }, gas: { from: [1862, 1] }, openhearth: { from: [1882, 1] } },
    textile: { corliss: { from: [1864, 1] }, ring: { from: [1880, 1] }, sawyer: { from: [1880, 1] }, rabbeth: { from: [1886, 1] }, northrop: { from: [1904, 1] } },
    wharves: { hoists: { label: 'Hydraulic cranes', from: [1850, 1], blurb: 'Water under pressure does the lifting at the turn of a tap.' }, coalpier: { label: 'Coal hoists', from: [1857, 1], blurb: 'The whole wagon is lifted, tipped into the hold and set down empty.' } },
  },
  'world-russia': {
    colliery: { fan: { from: [1874, 1] }, haulage: { from: [1882, 1] }, cutters: { from: [1909, 1] }, electric: { from: [1899, 1] }, conveyor: { from: [1927, 1] }, loaders: { from: [1934, 1] } },
    furnace: { stoves: { from: [1880, 1] }, hard: { from: [1897, 1] }, skip: { from: [1899, 1] }, gasengine: { from: [1908, 1] }, sinter: { from: [1926, 1] } },
    farm: { harvester: { from: [1872, 1] }, plows: { from: [1875, 1] }, binder: { from: [1888, 1] }, twine: { from: [1893, 1] }, phosphate: { from: [1902, 1] }, tractor: { from: [1924, 1] } },
    flourmill: { rolls: { from: [1880, 1] }, purifier: { from: [1876, 1] } },
    rollingmill: { bessemer: { from: [1872, 1] }, gas: { from: [1870, 1] }, openhearth: { from: [1885, 1] }, continuous: { from: [1934, 1] } },
    textile: { ring: { from: [1886, 1] }, sawyer: { from: [1886, 1] }, rabbeth: { from: [1890, 1] }, northrop: { from: [1926, 1] } },
  },
  'world-india': {
    colliery: { fan: { from: [1896, 1] }, haulage: { from: [1892, 1] }, cutters: { from: [1907, 1] }, electric: { from: [1906, 1] }, washer: { from: [1925, 1] }, conveyor: { from: [1934, 1] }, loaders: { from: [1938, 1] } },
    furnace: { stoves: { from: [1889, 1] }, hard: { from: [1911, 1] }, skip: { from: [1911, 1] }, gasengine: { from: [1924, 1] }, sinter: { from: [1936, 1] } },
    farm: { harvester: { from: [1895, 1] }, plows: { from: [1890, 1] }, binder: { from: [1905, 1] }, twine: { from: [1905, 1] }, phosphate: { from: [1906, 1] }, tractor: { from: [1928, 1] } },
    flourmill: { rolls: { from: [1884, 1] }, purifier: { from: [1882, 1] } },
    rollingmill: { bessemer: { from: [1904, 1] }, soaking: { from: [1911, 1] }, tables: { from: [1911, 1] }, openhearth: { from: [1911, 1] }, motors: { from: [1912, 1] }, continuous: { from: [1938, 1] } },
    textile: { ring: { from: [1883, 1], blurb: 'Mr. Tata tried two of them at Nagpur, where the hands would not mind a mule, and they spun more from the first week.' }, sawyer: { from: [1883, 1] }, rabbeth: { from: [1888, 1] }, northrop: { from: [1922, 1] }, motors: { from: [1911, 1] } },
    wharves: { hoists: { label: 'Hydraulic cranes', from: [1880, 1], blurb: 'Water under pressure does the lifting at the turn of a tap.' }, coalpier: { from: [1893, 1] } },
  },
  'world-china': {
    colliery: { haulage: { from: [1882, 1] }, cutters: { from: [1924, 1] }, electric: { from: [1908, 1] }, washer: { from: [1912, 1] }, conveyor: { from: [1930, 1] }, loaders: { from: [1938, 1] } },
    furnace: { stoves: { from: [1894, 1] }, hard: { from: [1919, 1] }, skip: { from: [1919, 1] }, gasengine: { from: [1922, 1] }, sinter: { from: [1926, 1] } },
    farm: { harvester: { from: [1908, 1] }, plows: { from: [1905, 1] }, binder: { from: [1912, 1] }, twine: { from: [1912, 1] }, phosphate: { from: [1909, 1], blurb: 'Bean cake from Manchuria and ammonia by the bag give the field back what the grain took.' }, tractor: { from: [1926, 1] } },
    flourmill: { rolls: { from: [1896, 1] }, purifier: { from: [1896, 1] } },
    rollingmill: { bessemer: { from: [1894, 1] }, soaking: { from: [1907, 1] }, tables: { from: [1907, 1] }, openhearth: { from: [1907, 1] }, motors: { from: [1917, 1] }, continuous: { from: [1938, 1] } },
    textile: {
      ring: { from: [1890, 1] }, sawyer: { from: [1890, 1] }, rabbeth: { from: [1890, 1] },
      northrop: { label: 'Toyoda looms', from: [1926, 1], blurb: 'Sakichi Toyoda\'s loom changes its own shuttle at full speed, so one girl minds fifty.' }, motors: { from: [1912, 1] },
    },
    wharves: { coalpier: { from: [1902, 1] }, cranes: { from: [1912, 1] }, belts: { from: [1924, 1] } },
  },
  'world-south-america': {
    colliery: { haulage: { from: [1880, 1] }, electric: { from: [1897, 1], blurb: 'The falls of Chivilingo light the pits at Lota and drive a small locomotive out under the sea.' }, cutters: { from: [1912, 1] }, conveyor: { from: [1926, 1] }, loaders: { from: [1936, 1] } },
    furnace: { stoves: { from: [1890, 1] }, hard: { from: [1910, 1] }, skip: { from: [1912, 1] }, gasengine: { from: [1924, 1] }, sinter: { from: [1936, 1] } },
    farm: { plows: { from: [1878, 1] }, binder: { from: [1880, 1] }, twine: { from: [1885, 1] }, phosphate: { from: [1905, 1] }, tractor: { from: [1919, 1] } },
    packing: { ice: { label: 'Extract kettles', blurb: 'Liebig\'s way boils thirty pounds of beef down to one of brown paste, and nothing waits on the weather.' }, compressor: { from: [1883, 1], blurb: 'Cold made by machine freezes the mutton hard enough to cross the line to London.' }, canning: { from: [1884, 1] } },
    rollingmill: { bessemer: { from: [1890, 1] }, openhearth: { from: [1910, 1] }, motors: { from: [1912, 1] }, continuous: { from: [1938, 1] } },
    textile: { ring: { from: [1885, 1] }, sawyer: { from: [1885, 1] }, rabbeth: { from: [1888, 1] }, northrop: { from: [1912, 1] }, motors: { from: [1908, 1] } },
    wharves: { hoists: { label: 'Hydraulic cranes', from: [1885, 1], blurb: 'Water under pressure does the lifting at the turn of a tap.' }, coalpier: { from: [1902, 1] } },
  },
};

const localLists = new Map<string, Improvement[]>();

/** The improvements of a trade as the map's country knows them. */
function localImprovements(kind: WorksKind, scenarioId: string): Improvement[] {
  const all = IMPROVEMENTS[kind] ?? [];
  const place = isWorldMap(scenarioId) ? (scenarioId as `world-${string}`) : nationOf(scenarioId);
  if (place === 'us') return all;
  const key = `${place}|${kind}`;
  let list = localLists.get(key);
  if (!list) localLists.set(key, (list = all.map((i) => ({ ...i, ...ABROAD[kind]?.[i.id], ...AT_HOME[place]?.[kind]?.[i.id] })).sort((a, b) => at(...a.from) - at(...b.from))));
  return list;
}

/** Whether works in this game have plant to improve. */
export const hasPlant = (scenarioId: string): boolean => !!marketMapOf(scenarioId);

const at = (year: number, month: number) => year * 12 + month - 1;

/** Every improvement a kind of works can ever have in this game, the earliest first. */
export function improvementsFor(kind: WorksKind, scenarioId: string): Improvement[] {
  const opens = marketMapOf(scenarioId)?.opens;
  return opens === undefined ? [] : localImprovements(kind, scenarioId).filter((i) => !i.gone || opens < i.gone);
}

/** Whether an improvement can be had yet. */
export const isOut = (i: Improvement, year: number, month: number): boolean => at(year, month) >= at(...i.from);

export function improvementOf(kind: WorksKind, id: string, scenarioId: string): Improvement | undefined {
  return localImprovements(kind, scenarioId).find((i) => i.id === id);
}

/**
 * What a works founded now is built with, on the maps that run for many decades:
 * whatever the whole trade already has. Nobody in 1905 builds a colliery without
 * a fan. The founding price takes it in.
 */
export function standardPlant(kind: WorksKind, scenarioId: string, year: number, month: number): string[] {
  if (!marketMapOf(scenarioId)?.paced) return [];
  return improvementsFor(kind, scenarioId).filter((i) => !i.yield && spreadOf(i, scenarioId, year, month) >= 1).map((i) => i.id);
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
  const proper = /^(Roberts|Marsh|Siemens|Corliss|Sawyer|Bessemer|McCormick|Rabbeth|Brown|Northrop|Toyoda|Burton|Sack)/.test(i.label);
  const name = proper ? i.label : i.label.charAt(0).toLowerCase() + i.label.slice(1);
  return /(fan|mill|engine|still|pier|channeling machine|kiln|hammer|washery)$/i.test(i.label) ? `a ${name}` : i.id === 'rail' ? `an ${name}` : name;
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
    const steel = improvementOf(w.kind, 'bessemer', scenarioId);
    if (steel && isOut(steel, year, month) && !plant.includes(steel.id)) plant.push(steel.id);
    return { ...w, plant };
  };
  return { ...state, ...(state.industries ? { industries: state.industries.map(fit) } : {}), ...(state.rivalWorks ? { rivalWorks: state.rivalWorks.map(fit) } : {}) };
}
