import type { Baron, City, Railroad, RailScenario } from '../types';
import { CENSUS } from '../growthData';
import { between, GATEWAY_CUT, GATEWAY_FOLDED, GATEWAY_TOWNS } from './gatewayTowns';
import { indiana1840 } from './indiana1840';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// The Gateway to Chicago: the Old Northwest, 1847 to 1874.
//
// In January 1847 Chicago is a mud town of sixteen thousand with no railroad
// at all. The West is served by its rivers, its lakes and a handful of little
// local roads: the Madison road creeping toward Indianapolis, the two state
// roads across southern Michigan, the Little Miami and the Mad River in Ohio,
// and the State of Illinois's Northern Cross, worked with mules. East of the
// map, three great companies are pushing over the mountains: the New York and
// Erie toward Lake Erie at Dunkirk, the Pennsylvania toward Pittsburgh, and
// the Baltimore and Ohio toward Wheeling. A chain of small roads already runs
// from Albany to Buffalo.
//
// When the trunk lines come over the mountains they will need roads to carry
// their traffic on to Chicago and St. Louis, and they will lease, buy or build
// them. The local roads can be built to be bought, or to hold out, or to play
// one trunk line against another. By 1874 Chicago is the railroad capital of
// the world, and every road on the map belongs to somebody's system.
//
// Money is in dollars. People are reckoned for 1847 between the censuses of
// 1840 and 1850. The trunk lines' far ends stand at the east edge of the map;
// their track arrives on the dates it reached the Ohio and the lake.

const M = 1_000_000;
/** The share of each town's 1840s trade that goes by rail, as in Railroad Fever. */
const TRAFFIC = 0.3;

/** Railroad Fever towns kept on the wider map: every city, every town of 700 people, and the railroad towns of the fifties. */
const RAILROAD_TOWNS = [
  'union-city', 'kokomo', 'valparaiso', 'elkhart', 'warsaw', 'plymouth', 'hillsdale', 'coldwater-mi', 'white-pigeon', 'battle-creek',
  'crestline', 'galion', 'shelby-oh', 'upper-sandusky', 'kenton-oh', 'findlay', 'defiance', 'van-wert', 'sidney-oh',
  'mattoon', 'olney', 'effingham', 'joliet', 'elgin', 'aurora-il', 'kankakee', 'urbana-il', 'waukegan', 'morris-il', 'mishawaka', 'st-joseph-mi',
];
/** Fever towns of the Ohio and the Kentucky bluegrass too far from the Gateway's story to be stations: they stay on the map as villages. */
const LEFT_OUT = [
  'maysville', 'winchester-ky', 'paris-ky', 'cynthiana', 'georgetown-ky', 'versailles-ky', 'harrodsburg', 'bardstown', 'henderson-ky',
  'rising-sun', 'vevay', 'corydon', 'new-harmony', 'ripley-oh', 'new-richmond', 'wilmington-oh', 'hillsboro-oh', 'portsmouth-oh',
  'eaton-oh', 'greenville-oh', 'lebanon-oh', 'middletown-oh',
];
const FEVER_CENSUS = CENSUS['indiana-1840'] ?? {};

const fever: City[] = indiana1840.cities.filter((c) => !c.edge && (!c.town || c.population >= 700 || RAILROAD_TOWNS.includes(c.id)) && !LEFT_OUT.includes(c.id)).map((c) => {
  const row = FEVER_CENSUS[c.id];
  const grown = row ? between(row, [1840, 1850, 1860, 1870], 1847) / row[0]! : 1.3;
  const population = Math.max(50, Math.round((c.population * grown) / 100) * 100);
  return { ...c, population, ...(c.ships ? { ships: Object.fromEntries(Object.entries(c.ships).map(([k, v]) => [k, Math.round((v ?? 0) * Math.sqrt(grown))])) } : {}) };
});
const scaled = (c: City): City => (c.ships ? { ...c, ships: Object.fromEntries(Object.entries(c.ships).map(([k, v]) => [k, Math.round((v ?? 0) * TRAFFIC)])) } : c);

/** What a new road's own way into Chicago costs at the opening: lots along the river, a depot and a bridge over the Chicago River. */
const CHICAGO_ENTRANCE = 250_000;

const whole: City[] = [...fever, ...GATEWAY_TOWNS.map(scaled)];
/** The cut towns as they stood before the cut, for old saves. */
export const GATEWAY_CUT_CITIES: City[] = whole.filter((c) => GATEWAY_CUT.includes(c.id));
const folded = (c: City): City => {
  const joined = GATEWAY_CUT_CITIES.filter((t) => GATEWAY_FOLDED[t.id] === c.id);
  return joined.length ? { ...c, population: joined.reduce((n, t) => n + t.population, c.population) } : c;
};
const cities: City[] = whole.filter((c) => !GATEWAY_CUT.includes(c.id)).map(folded).map((c) => (c.id === 'chicago' ? { ...c, terminal: CHICAGO_ENTRANCE } : c));

const fromFever = (id: string, also: Partial<Baron>): Baron => ({ ...indiana1840.barons.find((b) => b.id === id)!, ...also });

const barons: Baron[] = [
  // The men you may play from the first day.
  {
    id: 'corning', name: 'Erastus Corning', born: 1794, color: '#1f5fa8', cash: 1_500_000,
    blurb: 'An Albany ironmonger and banker, president of the Utica and Schenectady and the man who sells every road west of Albany its rails. The chain of little roads from Albany to Buffalo is his to marshal, but what lies west of Buffalo is not yet anyone\'s.',
    aims: { aggression: 0.4, raiding: 0.6, building: 0.4, pooling: 0.8, targets: ['buffalo-state-line', 'cpa', 'cleveland-toledo', 'michigan-central'], summary: 'Means the grain of the West to come to Buffalo by rail along the lake shore, and go on to Albany by his roads.' },
    leaves: 1872, leavesMonth: 4,
    leavesText: 'Erastus Corning dies at Albany, the ironmonger who made the New York Central.',
  },
  {
    ...fromFever('forbes', {}), arrives: undefined, arrivesText: undefined, takesOver: undefined, cash: 1_500_000,
    blurb: 'A Boston China trader who has just bought the Michigan Central from the State of Michigan with his Boston friends. Careful, patient and rich, and certain the money of the future is in western railroads.',
    aims: { aggression: 0.3, raiding: 0.4, building: 0.7, pooling: 0.9, targets: ['cbq', 'burlington-missouri'], plans: [['michigan-central', 'kalamazoo', 'niles'], ['michigan-central', 'niles', 'michigan-city'], ['michigan-central', 'michigan-city', 'chicago']], summary: 'Carries the Michigan Central to Chicago, then buys the prairie roads that will feed it from the Mississippi.' },
  },
  {
    ...fromFever('thomson', {}), arrives: undefined, arrivesText: undefined, cash: 1_000_000,
    blurb: 'Chief engineer of the Pennsylvania Railroad, chartered last year to cross the Alleghenies from Harrisburg to Pittsburgh. A silent, methodical man who means his company to own its way to every city of the West.',
    aims: { aggression: 0.4, raiding: 0.9, building: 0.4, pooling: 0.6, targets: ['ohio-pennsylvania', 'ohio-indiana', 'fort-wayne-chicago', 'cleveland-pittsburgh', 'columbus-piqua', 'little-miami'], summary: 'Buys into every road between Pittsburgh and Chicago, and leases them when they fail.' },
  },
  {
    id: 'ogden', name: 'William B. Ogden', born: 1805, color: '#1f6f3f', cash: 400_000,
    blurb: 'Chicago\'s first mayor, a land dealer who came west to sell his brother-in-law\'s lots in 1835 and stayed. He means to revive the Galena and Chicago Union, chartered in 1836 and never built, by selling its stock to the farmers along the line.',
    aims: { aggression: 0.4, raiding: 0.6, building: 0.8, pooling: 0.6, targets: ['chicago-north-western', 'chicago-milwaukee', 'cedar-rapids-missouri'], plans: [['galena-chicago', 'chicago', 'elgin'], ['galena-chicago', 'elgin', 'rockford'], ['galena-chicago', 'rockford', 'freeport']], summary: 'Builds Chicago\'s first railroad west across the prairie, then gathers every road north and west of the city into one system.' },
  },
  fromFever('lanier', {}),
  {
    ...fromFever('litchfield', {}), arrives: undefined, arrivesText: undefined, takesOver: undefined,
    blurb: 'The eldest of the Litchfield brothers of Cazenovia, New York, who have just bought the Michigan Southern from the bankrupt State of Michigan. Hard, quick men who build with Wall Street money.',
    aims: {
      aggression: 0.8, raiding: 0.5, building: 0.9, pooling: 0.3, targets: ['erie-kalamazoo'],
      plans: [['michigan-southern', 'hillsdale', 'coldwater-mi'], ['michigan-southern', 'coldwater-mi', 'white-pigeon'], ['michigan-southern', 'white-pigeon', 'elkhart'], ['michigan-southern', 'elkhart', 'south-bend'], ['michigan-southern', 'south-bend', 'laporte'], ['michigan-southern', 'laporte', 'chicago']],
      summary: 'Races the Michigan Central to Chicago, through northern Indiana if Indiana will give a charter and through anything else if it will not.',
    },
  },
  // The Indiana men, as in Railroad Fever.
  fromFever('merrill', { takesOver: undefined }),
  fromFever('brough', {}),
  fromFever('rose', {}),
  fromFever('brooks', {}),
  fromFever('smith', {}),
  // The eastern men who come later.
  {
    id: 'drew', name: 'Daniel Drew', born: 1797, arrives: 1854, arrivesMonth: 3, color: '#8c1d4a', cash: 1_500_000,
    arrivesText: 'Daniel Drew, the drover turned steamboat man turned Wall Street operator, lends the New York and Erie a million and a half on its own bonds, and takes a seat on its board to see that he is paid.',
    blurb: 'A former cattle drover who made his money in Hudson River steamboats and deals in stocks from a broker\'s office in Wall Street. Pious, illiterate and never to be trusted with a short sale.',
    aims: { aggression: 0.5, raiding: 0.4, building: 0, pooling: 0.4, targets: ['erie'], summary: 'Lends to the Erie, sits on its board, and sells its stock short when he knows bad news is coming.' },
    takesOver: { railroad: 'erie', from: 'board', year: 1857, month: 6, text: 'Daniel Drew, who has lent the Erie more than a million dollars on its own bonds, becomes its treasurer and runs it from his broker\'s office.' },
  },
  {
    ...fromFever('garrett', {}),
    takesOver: { railroad: 'baltimore-ohio', from: 'board', year: 1858, month: 11, text: 'John W. Garrett is elected president of the Baltimore and Ohio, the youngest man ever to hold the office, and means to find it a way to Chicago and St. Louis.' },
  },
  {
    ...fromFever('vanderbilt', {}), arrivesMonth: 12,
    arrivesText: 'Commodore Vanderbilt, who has bought the Harlem and the Hudson River, cuts off the New York Central at Albany in the dead of winter until its directors give it to him. He turns his eyes west of Buffalo.',
    takesOver: { railroad: 'ny-central', from: 'corning', year: 1867, month: 12, text: 'Cornelius Vanderbilt is elected president of the New York Central. The Commodore owns the line from New York to Buffalo, and means to own it to Chicago.' },
  },
  {
    id: 'gould', name: 'Jay Gould', born: 1836, arrives: 1867, arrivesMonth: 10, color: '#232323', cash: 500_000,
    arrivesText: 'Jay Gould, a young speculator who has run a little Vermont railroad into the ground and out again, joins the board of the Erie with James Fisk beside him.',
    blurb: 'A surveyor and tanner from the Catskills, quiet, patient and ruthless. He means to use the Erie\'s printing press of stock to make war on everyone else.',
    aims: { aggression: 0.9, raiding: 0.8, building: 0.4, pooling: 0.2, targets: ['erie', 'atlantic-great-western'], summary: 'Takes the Erie, prints its stock by the hundred thousand shares, and buys the roads west that would carry its traffic to Chicago.' },
    takesOver: { railroad: 'erie', from: 'drew', year: 1868, month: 10, text: 'Jay Gould and James Fisk take the Erie from Daniel Drew, who is squeezed out of the stock he used to run.' },
  },
];

const lines1847: Railroad[] = [
  // The trunk lines, east of the map: their track comes over the edge on the dates it reached the West.
  {
    id: 'ny-central', name: 'Albany and Buffalo Railroads', short: 'Albany & Buffalo', gauge: 'standard', chartered: 1826, baron: 'corning',
    control: 'Erastus Corning of Albany, for the presidents of seven companies that work the line together', stock: 12 * M, bonds: 2 * M, insiders: 0.12, condition: 0.6,
    segments: [{ from: 'east-central', to: 'buffalo', miles: 298 }],
    blurb: 'Seven little companies end to end along the Erie Canal, from Albany through Utica, Syracuse and Rochester to Buffalo, with a ticket good over all of them. By law they may carry freight only when the canal is frozen, and pay the canal the toll when they do.',
  },
  {
    id: 'erie', name: 'New York and Erie Railroad', short: 'Erie', gauge: 'broad', chartered: 1832,
    control: 'Benjamin Loder and a New York board', stock: 6 * M, bonds: 3 * M, insiders: 0.08, condition: 0.85,
    segments: [],
    blurb: 'Chartered in 1832 to run from the Hudson to Lake Erie without touching another state, bankrupt in 1842, and building again with new money across the Southern Tier. Its six-foot gauge was chosen so that no other road\'s cars could run on it.',
  },
  {
    id: 'grand-trunk', name: 'Grand Trunk Railway of Canada', short: 'Grand Trunk', gauge: 'provincial', chartered: 1852,
    control: 'British shareholders through a London board, and the English contractors who build it', stock: 6 * M, bonds: 0, insiders: 0.1, condition: 0.85, costFactor: 1.05,
    segments: [],
    blurb: 'Montreal\'s road to the West, along the St. Lawrence and the north shore of the lake to Toronto and on to the St. Clair River, on the five-and-a-half-foot Canadian gauge. Its English owners mean to carry the trade of the Old Northwest to the St. Lawrence instead of New York.',
  },
  {
    id: 'pennsylvania', name: 'Pennsylvania Railroad', short: 'Pennsylvania', gauge: 'standard', chartered: 1846, baron: 'thomson',
    control: 'A Philadelphia board, with J. Edgar Thomson as its engineer', stock: 5 * M, bonds: 0, insiders: 0.1, condition: 0.9,
    segments: [],
    blurb: 'Chartered in April 1846 by Philadelphia merchants who watched the western trade go to New York by the Erie Canal and to Baltimore by the B. & O. It must cross the Alleghenies from Harrisburg to Pittsburgh before the Baltimore road reaches the Ohio, or lose its charter rights to it.',
  },
  {
    id: 'baltimore-ohio', name: 'Baltimore and Ohio Railroad', short: 'B. & O.', gauge: 'standard', chartered: 1827,
    control: 'Louis McLane, president, and the City of Baltimore, its largest stockholder', stock: 9 * M, bonds: 3 * M, insiders: 0.25, condition: 0.75,
    segments: [],
    blurb: 'The first common carrier railroad in America, at Cumberland since 1842, with the whole of the Alleghenies between it and the Ohio. Virginia will let it reach the river only at Wheeling, which the Baltimore men do not much want, but will take.',
  },
  // The local roads of the West.
  {
    id: 'madison-indianapolis', name: 'Madison and Indianapolis Railroad', short: 'Madison & Indianapolis', gauge: 'standard', chartered: 1836, baron: 'merrill',
    control: 'Samuel Merrill, president, for a company of Madison and Indianapolis men', stock: 1.2 * M, bonds: 0.1 * M, insiders: 0.15, condition: 0.6, costFactor: 1.3, localFactor: 1.2,
    segments: [{ from: 'madison', to: 'north-vernon', miles: 23 }, { from: 'north-vernon', to: 'columbus', miles: 22 }, { from: 'columbus', to: 'franklin', miles: 25 }],
    blurb: 'The state\'s railroad, taken over by a company in 1842 and carried from the Madison hill to Franklin. Twenty miles more will bring it into Indianapolis, and for five years it will be the only road to the capital of Indiana.',
  },
  {
    id: 'lawrenceburg-indianapolis', name: 'Lawrenceburg and Indianapolis Railroad', short: 'Lawrenceburg & Indianapolis', gauge: 'standard', chartered: 1832,
    control: 'A Lawrenceburg board of distillers and merchants', stock: 0.25 * M, bonds: 0, insiders: 0.2, condition: 0.7,
    segments: [],
    blurb: 'Chartered in 1832, the first railroad charter in Indiana, and graded in places. Not a rail is laid. Its stock is worth what the next man thinks it is.',
  },
  {
    id: 'erie-kalamazoo', name: 'Erie and Kalamazoo Railroad', short: 'Erie & Kalamazoo', gauge: 'standard', chartered: 1833,
    control: 'A Toledo and Adrian board, with the Erie and Kalamazoo Bank behind it', stock: 0.35 * M, bonds: 0.05 * M, insiders: 0.2, condition: 0.4, costFactor: 1.15,
    segments: [{ from: 'toledo', to: 'adrian', miles: 33 }],
    blurb: 'The first railroad west of the Alleghenies, from the Maumee to Adrian, on strap iron that curls up through the floors of the cars. The Michigan Southern wants it for the way into Toledo.',
  },
  {
    id: 'michigan-southern', name: 'Michigan Southern Railroad', short: 'Michigan Southern', gauge: 'standard', chartered: 1837, baron: 'litchfield',
    control: 'The Litchfield brothers of New York, who bought it from the State of Michigan in December', stock: 1.6 * M, bonds: 0.2 * M, insiders: 0.3, condition: 0.55,
    segments: [{ from: 'monroe', to: 'adrian', miles: 36 }, { from: 'adrian', to: 'hillsdale', miles: 32 }],
    blurb: 'Built by the State of Michigan from Monroe to Hillsdale and sold, half paid for, to the Litchfields for half a million. Its new owners mean to carry it round the bottom of Lake Michigan to Chicago.',
  },
  {
    id: 'michigan-central', name: 'Michigan Central Railroad', short: 'Michigan Central', gauge: 'standard', chartered: 1846, baron: 'forbes',
    control: 'John Murray Forbes and the Boston associates', stock: 2 * M, bonds: 0, insiders: 0.3, condition: 0.5, costFactor: 1.1,
    segments: [
      { from: 'detroit', to: 'ann-arbor', miles: 38 }, { from: 'ann-arbor', to: 'jackson-mi', miles: 38 },
      { from: 'jackson-mi', to: 'marshall-mi', miles: 32 }, { from: 'marshall-mi', to: 'battle-creek', miles: 13 }, { from: 'battle-creek', to: 'kalamazoo', miles: 22 },
    ],
    blurb: 'The State of Michigan\'s Central road from Detroit to Kalamazoo, bought in 1846 for two millions by Boston men who found it worn out, its strap iron loose and its engines held together with wire. They are relaying it with T-rail and mean to reach Lake Michigan.',
  },
  {
    id: 'detroit-pontiac', name: 'Detroit and Pontiac Railroad', short: 'Detroit & Pontiac', gauge: 'standard', chartered: 1834,
    control: 'A Detroit and Pontiac board', stock: 0.3 * M, bonds: 0.05 * M, insiders: 0.2, condition: 0.4, costFactor: 1.2,
    segments: [{ from: 'detroit', to: 'pontiac-mi', miles: 25 }],
    blurb: 'Twenty-five miles of strap iron from Detroit to Pontiac, worked with horses until 1843. Its people talk of carrying it across the state to Grand Haven on Lake Michigan.',
  },
  {
    id: 'little-miami', name: 'Little Miami Railroad', short: 'Little Miami', gauge: 'standard', chartered: 1836,
    control: 'A Cincinnati board', stock: 1.2 * M, bonds: 0.3 * M, insiders: 0.15, condition: 0.75,
    segments: [{ from: 'cincinnati', to: 'xenia', miles: 65 }, { from: 'xenia', to: 'springfield-oh', miles: 19 }],
    blurb: 'Cincinnati\'s road up the valley of the Little Miami to Xenia and Springfield, finished last year. At Springfield it meets the Mad River road from Sandusky, and between them they will be the first line from the Ohio to the lake.',
  },
  {
    id: 'mad-river', name: 'Mad River and Lake Erie Railroad', short: 'Mad River', gauge: 'standard', chartered: 1832,
    control: 'A Sandusky board', stock: 1.5 * M, bonds: 0.4 * M, insiders: 0.15, condition: 0.5, costFactor: 1.15,
    segments: [{ from: 'sandusky-oh', to: 'tiffin', miles: 36 }, { from: 'tiffin', to: 'kenton-oh', miles: 48 }],
    blurb: 'The first railroad in Ohio, building south from Sandusky Bay since 1835 a few miles a year. Its first engine, the Sandusky, was the first in America with a steam whistle. It means to reach Springfield and the Little Miami.',
  },
  {
    id: 'mansfield-sandusky', name: 'Mansfield and Sandusky City Railroad', short: 'Mansfield & Sandusky', gauge: 'standard', chartered: 1836,
    control: 'A Mansfield board, which leases the use of the Mad River\'s track out of Sandusky', stock: 0.6 * M, bonds: 0.1 * M, insiders: 0.2, condition: 0.55,
    segments: [{ from: 'sandusky-oh', to: 'mansfield', miles: 56 }],
    blurb: 'Fifty-six miles from the lake to Mansfield, opened last year. Its friends at Mount Vernon and Newark mean to carry it on to the Ohio Canal and the National Road.',
  },
  {
    id: 'northern-cross', name: 'Northern Cross Railroad', short: 'Northern Cross', gauge: 'standard', chartered: 1837,
    control: 'The State of Illinois, which cannot pay for its engines and works the line with mules', stock: 0.4 * M, bonds: 0, insiders: 0.05, condition: 0.3, costFactor: 1.4,
    segments: [{ from: 'meredosia', to: 'jacksonville-il', miles: 24 }, { from: 'jacksonville-il', to: 'springfield', miles: 33 }],
    blurb: 'The only railroad the Illinois internal improvement act of 1837 ever finished, strap iron from the Illinois River at Meredosia to Springfield. Its earnings do not pay its repairs, and the state means to sell it to whoever will bid.',
  },
  {
    id: 'galena-chicago', name: 'Galena and Chicago Union Railroad', short: 'Galena & Chicago', gauge: 'standard', chartered: 1836, baron: 'ogden',
    control: 'William B. Ogden and a Chicago board', stock: 0.35 * M, bonds: 0, insiders: 0.2, condition: 0.9,
    segments: [],
    blurb: 'Chartered in 1836 to run from Chicago to the lead mines at Galena, and never built. Its charter has just been bought back from eastern speculators by Chicago men, who mean to sell its stock to the farmers along the line, a few shares at a time.',
  },
  {
    id: 'louisville-lexington', name: 'Lexington and Ohio Railroad', short: 'Lexington & Ohio', gauge: 'standard', chartered: 1830,
    control: 'The Commonwealth of Kentucky and a Lexington board', stock: 0.6 * M, bonds: 0, insiders: 0.1, condition: 0.35, costFactor: 1.3,
    segments: [{ from: 'lexington-ky', to: 'frankfort-ky', miles: 28 }],
    blurb: 'The first railroad in the West, from Lexington to the Kentucky River at Frankfort, worn out and half worked by horses. It was meant to go on to Louisville and the Ohio, and Louisville men are talking of finishing it.',
  },
];

export const gateway1847: RailScenario = {
  id: 'gateway-1847',
  name: 'Gateway to Chicago',
  region: 'The Old Northwest',
  startYear: 1847,
  endYear: 1874,
  startingCash: 150_000,
  buildCost: 0.55,
  opening: 'Chicago has no railroad, the trunk lines are still east of the mountains, and the West is served by its rivers and a handful of little local roads.',
  cities: [...cities, ...edgeTownsOf('gateway-1847')],
  edgeLines: edgeLinesOf('gateway-1847'),
  railroads: lines1847,
  barons,
  census: 1847,
  bounds: { west: -94.0, east: -76.6, south: 36.95, north: 44.15 },
  sourceNote: 'Routes follow the roads as they were chartered and built between 1847 and 1874. Capital, in dollars, is approximate, chosen to show each company\'s size against the others. People are reckoned for 1847 from the censuses of 1840 and 1850.',
};
