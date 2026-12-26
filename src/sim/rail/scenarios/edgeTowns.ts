import type { City, EdgeLine } from '../types';
import { between } from './gatewayTowns';

// The edge towns of each scenario: great cities just off its map that send
// and take traffic, drawn at the map's border in the direction of the real
// place, and the lines beyond the map that join them to the towns where those
// lines come in. See edgeTowns.ts for how they work.
//
// Each town carries its census, in thousands, for the scenario's census years
// (growthData.ts CENSUS_YEARS), and takes its people at the scenario's opening
// from them. The Gateway to Chicago's trunk-line ends (New York by the Erie,
// Albany, Philadelphia and Baltimore) stay in gatewayTowns.ts, where its
// revivals bring their track over the edge.

type Extra = Partial<Pick<City, 'ships' | 'draws' | 'west' | 'hilly'>>;
type Row = [id: string, name: string, state: string, lat: number, lon: number, census: number[], note: string, extra?: Extra];

interface EdgeSet {
  /** The year the scenario's populations stand at, and the census years of its table. */
  year: number;
  years: number[];
  /** What the scenario scales its towns' shipments by. */
  traffic?: number;
  rows: Row[];
  lines: EdgeLine[];
}

const SETS: Record<string, EdgeSet> = {
  'trunk-lines-1865': {
    year: 1860, years: [1860, 1870, 1880, 1890],
    rows: [
      ['edge-kansas-city', 'Kansas City', 'Missouri', 39.1, -91.45, [4.4, 32.3, 55.8, 132.7], 'Kansas City, at the bend of the Missouri, two hundred and eighty miles west of St. Louis by the Pacific Railroad of Missouri. The Kansas cattle trade and the Santa Fe trail start here.', { west: true, ships: { livestock: 160, grain: 120, passengers: 60 }, draws: { merchandise: 1.5, coal: 0.4 } }],
      ['edge-omaha', 'Omaha', 'Nebraska', 41.26, -91.45, [1.9, 16.1, 30.5, 140.5], 'Omaha and Council Bluffs, on the Missouri, where the Union Pacific starts west. The Chicago and North Western is building across Iowa to meet it.', { west: true, ships: { grain: 120, passengers: 120 }, draws: { merchandise: 1.8, livestock: 0.5 } }],
      ['edge-st-paul', 'St. Paul', 'Minnesota', 44.6, -91.45, [10.4, 20, 41.5, 133.2], 'St. Paul and the Falls of St. Anthony, the head of navigation on the Mississippi, with the wheat of Minnesota and the pine of its woods. Reached from Prairie du Chien by the river packets.', { west: true, ships: { grain: 200, passengers: 60 }, draws: { merchandise: 1.5 } }],
      ['edge-nashville', 'Nashville', 'Tennessee', 36.35, -86.78, [17, 25.9, 43.4, 76.2], 'Nashville and the South beyond it, a hundred and eighty-five miles from Louisville by the Louisville and Nashville, which carried the Union armies and is rich from it.', { ships: { merchandise: 60, livestock: 40, passengers: 120 }, draws: { merchandise: 1.5, coal: 0.5 } }],
      ['edge-quebec', 'Quebec', 'Canada', 46.05, -71.21, [51.1, 59.7, 62.4, 63.1], 'Quebec, the old capital and the timber port of the St. Lawrence, reached from Montreal by the Grand Trunk.', { ships: { merchandise: 60, passengers: 80 }, draws: { grain: 1.2 } }],
    ],
    lines: [
      { edge: 'edge-kansas-city', gate: 'east-st-louis', miles: 290, by: 'the Pacific Railroad of Missouri', gauge: 'broad', opens: [1865, 10], news: 'The Pacific Railroad of Missouri is finished to Kansas City, two hundred and ninety miles west of St. Louis, and the cattle and grain of Kansas come east by rail.' },
      { edge: 'edge-omaha', gate: 'chicago', miles: 490, road: 'chicago-north-western', opens: [1867, 1], news: 'The Chicago and North Western reaches Council Bluffs on the Missouri, opposite Omaha, the first railroad across Iowa. The Union Pacific\'s iron and men come west over it.' },
      { edge: 'edge-st-paul', gate: 'madison', miles: 290, by: 'the Prairie du Chien road and the river packets' },
      { edge: 'edge-nashville', gate: 'louisville', miles: 185, by: 'the Louisville and Nashville' },
      { edge: 'edge-quebec', gate: 'montreal', miles: 168, road: 'grand-trunk' },
    ],
  },
  'ny-central-1853': {
    year: 1850, years: [1850, 1860, 1870, 1880],
    rows: [
      ['edge-philadelphia', 'Philadelphia', 'Pennsylvania', 40.22, -75.17, [409, 566, 674, 847], 'Philadelphia, ninety miles from New York by the New Jersey Railroad and the Camden and Amboy, the largest manufacturing city in the country.', { ships: { merchandise: 450, coal: 200, passengers: 700 }, draws: { grain: 1.5, livestock: 1.5 } }],
      ['edge-chicago', 'Chicago', 'Illinois', 41.25, -82.35, [29.9, 112, 299, 503], 'Chicago and the West, three hundred and fifty miles beyond Cleveland by the roads along the lake shore. The grain of the prairies comes east this way when the lake is shut.', { west: true, ships: { grain: 500, livestock: 120, passengers: 250 }, draws: { merchandise: 2 } }],
      ['edge-montreal', 'Montreal', 'Canada', 45.22, -73.57, [57.7, 90.3, 107.2, 140.7], 'Montreal, head of ocean navigation on the St. Lawrence, sixty-five miles beyond St. Albans by the Vermont and Canada road and the Champlain and St. Lawrence.', { ships: { merchandise: 160, grain: 60, passengers: 150 }, draws: { grain: 1.5 } }],
    ],
    lines: [
      { edge: 'edge-philadelphia', gate: 'new-york', miles: 90, by: 'the New Jersey Railroad and the Camden and Amboy' },
      { edge: 'edge-chicago', gate: 'cleveland', miles: 357, by: 'the lake shore roads by Toledo', opens: [1853, 7], news: 'The road from Cleveland to Toledo is open, and with the Michigan Southern beyond it there is rail all the way from the lake at Cleveland to Chicago, three hundred and fifty-seven miles.' },
      { edge: 'edge-chicago', gate: 'niagara-falls', miles: 510, by: 'the Great Western of Canada and the Michigan Central', opens: [1854, 1], news: 'The Great Western Railway of Canada opens from the Suspension Bridge at Niagara to Windsor, across from Detroit, and with the Michigan Central it is a through line to Chicago.' },
      { edge: 'edge-montreal', gate: 'st-albans', miles: 65, by: 'the Vermont and Canada and the Champlain and St. Lawrence' },
    ],
  },
  'railway-mania-1844': {
    year: 1841, years: [1841, 1851, 1861, 1871], traffic: 0.3,
    rows: [
      ['edge-dublin', 'Dublin', 'Ireland', 53.35, -5.95, [233, 258, 254, 246], 'Dublin, across the Irish Sea, by the Liverpool steamers or the Holyhead mail packets to Kingstown. Irish cattle, corn and people come over to the English towns.', { ships: { livestock: 400, grain: 200, merchandise: 120, passengers: 500 }, draws: { merchandise: 1.5, coal: 1 } }],
      ['edge-paris', 'Paris', 'France', 50.25, 1.95, [935, 1053, 1696, 1852], 'Paris, by the Calais packets from Dover and the French roads beyond. The French are planning a Northern railway to the coast.', { ships: { merchandise: 200, passengers: 400 }, draws: { coal: 0.5, merchandise: 1 } }],
      ['edge-aberdeen', 'Aberdeen', 'Scotland', 56.85, -2.62, [63, 72, 74, 88], 'Aberdeen, the granite city, seventy miles up the coast from Dundee by the steamers. Its cattle and fish go south by sea.', { ships: { livestock: 120, merchandise: 60, passengers: 60 } }],
    ],
    lines: [
      { edge: 'edge-dublin', gate: 'liverpool', miles: 138, by: 'the Dublin steamers' },
      { edge: 'edge-dublin', gate: 'holyhead', miles: 70, by: 'the Holyhead mail packets' },
      { edge: 'edge-paris', gate: 'dover', miles: 210, by: 'the Calais packets and the French roads' },
      { edge: 'edge-aberdeen', gate: 'dundee', miles: 70, by: 'the Aberdeen steamers' },
    ],
  },
  'railway-interest-1848': {
    year: 1848, years: [1841, 1851, 1861, 1871, 1881, 1891, 1901, 1911], traffic: 0.3,
    rows: [
      ['edge-dublin', 'Dublin', 'Ireland', 53.35, -6.24, [233, 258, 254, 246, 250, 245, 291, 305], 'Dublin, by the Liverpool steamers or the Holyhead mail packets to Kingstown. The famine is not over. Those who can find the fare are crossing by the thousand, on the decks of the cattle boats.', { ships: { livestock: 400, grain: 160, merchandise: 120, passengers: 600 }, draws: { merchandise: 1.5, coal: 1.2 } }],
      ['edge-belfast', 'Belfast', 'Ireland', 54.6, -5.95, [75, 100, 122, 174, 208, 256, 349, 387], 'Belfast, with its linen mills and its new channel to the sea. The Fleetwood and Glasgow steamers come up to the quays.', { ships: { merchandise: 160, livestock: 120, passengers: 200 }, draws: { merchandise: 1, coal: 1.5 } }],
      ['edge-paris', 'Paris', 'France', 50.1, 1.95, [935, 1053, 1696, 1852, 2269, 2448, 2714, 2888], 'Paris, by the Channel packets. The Northern of France has just opened to Calais by way of Lille, and there is about to be a revolution.', { ships: { merchandise: 220, passengers: 450 }, draws: { coal: 0.6, merchandise: 1 } }],
    ],
    lines: [
      { edge: 'edge-dublin', gate: 'liverpool', miles: 138, by: 'the Dublin steamers' },
      { edge: 'edge-dublin', gate: 'holyhead', miles: 70, by: 'the Holyhead mail packets' },
      { edge: 'edge-belfast', gate: 'fleetwood', miles: 128, by: 'the Belfast steamers' },
      { edge: 'edge-belfast', gate: 'greenock', miles: 110, by: 'the Clyde steamers' },
      { edge: 'edge-belfast', gate: 'barrow', miles: 135, by: 'the Barrow steamers', opens: [1867, 9], news: 'The new docks at Barrow are opened by the Duke of Devonshire, and the Belfast steamers are to run from them.' },
      { edge: 'edge-belfast', gate: 'stranraer', miles: 62, by: 'the short sea steamers to Larne', opens: [1872, 7], news: 'The steamer Princess Louise begins to run between Stranraer and Larne, the shortest sea passage there is to Ireland.' },
      { edge: 'edge-dublin', gate: 'fishguard', miles: 155, by: 'the Rosslare steamers and the Irish roads', opens: [1906, 8], news: 'The new harbor at Fishguard is open. Three turbine steamers leave for Rosslare, and the Great Western sells tickets from Paddington to Killarney.' },
      { edge: 'edge-paris', gate: 'dover', miles: 210, by: 'the Calais packets and the French roads' },
      { edge: 'edge-paris', gate: 'newhaven', miles: 190, by: 'the Dieppe steamers', opens: [1849, 6], news: 'The French have finished their railway from Dieppe to Rouen, and there is a cheap way to Paris by Newhaven, for those who are not in a hurry and are never seasick.' },
    ],
  },
  'pacific-race-1864': {
    year: 1860, years: [1860, 1870, 1880, 1890],
    rows: [
      ['edge-new-york', 'New York', 'New York', 41.3, -86.6, [1109, 1420, 1892, 2484], 'New York and the seaboard, nine hundred and sixty miles east of Chicago by the lake shore lines and the Central, where the grain of the West is sold and its iron and goods are bought.', { ships: { merchandise: 900, passengers: 900 }, draws: { grain: 2, livestock: 1.5 } }],
    ],
    lines: [
      { edge: 'edge-new-york', gate: 'chicago', miles: 960, by: 'the lake shore lines and the New York Central' },
      { edge: 'edge-new-york', gate: 'st-louis', miles: 1060, by: 'the Ohio and Mississippi and the Baltimore and Ohio', gauge: 'broad' },
    ],
  },
  'south-1865': {
    year: 1865, years: [1860, 1870, 1880, 1890],
    rows: [
      ['edge-philadelphia', 'Philadelphia', 'Pennsylvania', 39.62, -76.95, [565, 674, 847, 1047], 'Philadelphia, ninety-eight miles from Baltimore by the Philadelphia, Wilmington and Baltimore, with its mills and its money.', { ships: { merchandise: 500, coal: 150, passengers: 600 }, draws: { merchandise: 1.5, grain: 1 } }],
      ['edge-new-york', 'New York', 'New York', 39.62, -75.4, [1109, 1420, 1892, 2484], 'New York, a hundred and eighty-six miles from Baltimore by rail, where the cotton is sold and the Southern roads borrow.', { ships: { merchandise: 900, passengers: 800 }, draws: { merchandise: 2, grain: 1 } }],
      ['edge-chicago', 'Chicago', 'Illinois', 39.6, -88.95, [112, 299, 503, 1100], 'Chicago and the Northwest, three hundred and sixty-five miles from Cairo by the Illinois Central. Its grain and pork go south, and the cotton goes north.', { west: true, ships: { grain: 300, livestock: 120, merchandise: 120, passengers: 150 }, draws: { merchandise: 1.5 } }],
      ['edge-monterrey', 'Monterrey', 'Mexico', 27.45, -98.85, [27, 30, 41, 56], 'Monterrey, the city of the Mexican north, a hundred and seventy miles beyond the Rio Grande at Laredo.', { ships: { merchandise: 40, livestock: 60, passengers: 40 }, draws: { merchandise: 1.5 } }],
    ],
    lines: [
      { edge: 'edge-philadelphia', gate: 'baltimore', miles: 98, by: 'the Philadelphia, Wilmington and Baltimore' },
      { edge: 'edge-new-york', gate: 'baltimore', miles: 186, by: 'the Philadelphia, Wilmington and Baltimore and the New Jersey roads' },
      { edge: 'edge-chicago', gate: 'columbus-ky', miles: 385, by: 'the Illinois Central from Cairo' },
      { edge: 'edge-monterrey', gate: 'san-antonio', miles: 320, by: 'the International and Great Northern and the Mexican National', opens: [1882, 9], news: 'The Mexican National opens from Laredo to Monterrey, and with the International and Great Northern to the Rio Grande there is rail from San Antonio into Mexico.' },
    ],
  },
  'indiana-1840': {
    year: 1840, years: [1840, 1850, 1860, 1870], traffic: 0.3,
    rows: [
      ['edge-new-york', 'New York', 'New York', 41.25, -82.4, [349, 612, 1080, 1338], 'New York and the seaboard, six hundred and eighty miles east by the lake shore. Till the railroads come it is reached by the lake boats and the Erie Canal.', { ships: { merchandise: 400, passengers: 300 }, draws: { grain: 1.5, livestock: 1 } }],
      ['edge-baltimore', 'Baltimore', 'Maryland', 39.9, -82.4, [102, 169, 212, 267], 'Baltimore, by the Baltimore and Ohio, which has its eye on the Ohio and the West beyond it.', { hilly: true, ships: { merchandise: 150, passengers: 120 }, draws: { grain: 0.6, livestock: 0.4 } }],
      ['edge-st-louis', 'St. Louis', 'Missouri', 38.63, -88.95, [16.5, 77.9, 161, 270], 'St. Louis, the river city below the mouth of the Missouri, and the gateway to the West.', { west: true, ships: { merchandise: 120, grain: 80, passengers: 120 }, draws: { merchandise: 1 } }],
      ['edge-nashville', 'Nashville', 'Tennessee', 37.62, -86.78, [6.9, 10.2, 17, 25.9], 'Nashville on the Cumberland, the capital of Tennessee and the cotton and tobacco country around it.', { ships: { merchandise: 40, livestock: 30, passengers: 40 }, draws: { merchandise: 1.2 } }],
    ],
    lines: [
      { edge: 'edge-new-york', gate: 'sandusky-oh', miles: 680, by: 'the lake shore roads and the New York Central', opens: [1853, 7], news: 'The last link of the lake shore roads is open from Sandusky to Cleveland, and there is rail all the way from Lake Erie to Buffalo, Albany and New York.' },
      { edge: 'edge-baltimore', gate: 'columbus-oh', miles: 516, by: 'the Central Ohio and the Baltimore and Ohio', opens: [1854, 11], news: 'The Central Ohio is finished from Columbus to the Ohio at Bellaire, across from the Baltimore and Ohio at Wheeling. Freight goes through to Baltimore by rail.' },
      { edge: 'edge-st-louis', gate: 'mattoon', miles: 135, by: 'the Terre Haute and Alton', opens: [1856, 3], news: 'The Terre Haute and Alton is open across the prairie from Mattoon to Alton, on the Mississippi above St. Louis.' },
      { edge: 'edge-st-louis', gate: 'olney', miles: 120, by: 'the western end of the Ohio and Mississippi', opens: [1857, 6], news: 'The Ohio and Mississippi is finished to the river opposite St. Louis.' },
      { edge: 'edge-nashville', gate: 'louisville', miles: 185, by: 'the Louisville and Nashville', opens: [1859, 11], news: 'The Louisville and Nashville is open over Muldraugh\'s Hill to Nashville, a hundred and eighty-five miles.' },
    ],
  },
  'gateway-1847': {
    year: 1847, years: [1840, 1850, 1860, 1870], traffic: 0.3,
    rows: [
      ['edge-nashville', 'Nashville', 'Tennessee', 36.85, -86.78, [6.9, 10.2, 17, 25.9], 'Nashville on the Cumberland, the capital of Tennessee and the cotton and tobacco country around it.', { ships: { merchandise: 40, livestock: 30, passengers: 40 }, draws: { merchandise: 1.2 } }],
      ['edge-kansas-city', 'Kansas City', 'Missouri', 39.1, -94.15, [0.4, 2.5, 4.4, 32.3], 'The Town of Kansas, at the bend of the Missouri, where the Santa Fe trade and the emigrants for Kansas and the Pacific leave the river.', { west: true, ships: { livestock: 60, grain: 40, passengers: 30 }, draws: { merchandise: 1.5 } }],
      ['edge-omaha', 'Omaha', 'Nebraska', 41.26, -94.15, [0.2, 2, 4.2, 27], 'Council Bluffs and Omaha, facing each other over the Missouri, where the Union Pacific is to start west.', { west: true, ships: { grain: 40, passengers: 40 }, draws: { merchandise: 1.5 } }],
    ],
    lines: [
      { edge: 'edge-nashville', gate: 'louisville', miles: 185, by: 'the Louisville and Nashville', opens: [1859, 11], news: 'The Louisville and Nashville is open over Muldraugh\'s Hill to Nashville, a hundred and eighty-five miles.' },
      { edge: 'edge-kansas-city', gate: 'st-louis', miles: 283, by: 'the Pacific Railroad of Missouri', gauge: 'broad', opens: [1865, 10], news: 'The Pacific Railroad of Missouri is finished to Kansas City, and the cattle and grain of Kansas come east by rail.' },
      { edge: 'edge-omaha', gate: 'des-moines', miles: 140, by: 'the Rock Island', opens: [1869, 5], news: 'The Rock Island reaches Council Bluffs from Des Moines, in the month the Union Pacific meets the Central Pacific in Utah. Freight for California goes by rail from the Missouri.' },
    ],
  },
  // The empire is off the map, and is reached by the night boats.
  'japan-1881': {
    year: 1881, years: [1880, 1890, 1910, 1930],
    rows: [
      ['edge-busan', 'Busan', 'Korea', 35.12, 129.05, [5, 9, 80, 146], 'The nearest port of Korea, eleven hours from Shimonoseki by the night boat. The railroad to Seoul begins on the quay.', { ships: { merchandise: 25, grain: 60, passengers: 25 }, draws: { merchandise: 1.3 } }],
      ['edge-dalian', 'Dalian', 'Manchuria', 36.6, 128.95, [1, 2, 45, 280], 'The port the Russians built and lost, and the head of the South Manchuria Railway. Beans, coal and iron go out over the longest pier in the East.', { ships: { merchandise: 90, passengers: 15 }, draws: { merchandise: 1.3 } }],
    ],
    lines: [
      { edge: 'edge-busan', gate: 'jp-shimonoseki', miles: 149, by: 'the Busan ferries', opens: [1905, 9], news: 'The night boats between Shimonoseki and Busan meet the trains at both ends. Freight for Korea goes on one waybill.' },
      { edge: 'edge-dalian', gate: 'jp-moji', miles: 614, by: 'the Dalian mail steamers', opens: [1907, 4], news: 'The South Manchuria Railway has begun to work the line the Russians left. The mail steamers from Moji meet its trains at Dalian, and bean cake comes back in them for the rice fields.' },
    ],
  },
};

const round = (n: number) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : Math.max(50, Math.round(n / 100) * 100));

/** A scenario's edge towns, as cities of its map, with their people at its opening. */
export function edgeTownsOf(scenarioId: string): City[] {
  const set = SETS[scenarioId];
  if (!set) return [];
  const k = set.traffic ?? 1;
  return set.rows.map(([id, name, state, lat, lon, census, note, extra]) => {
    const { ships, ...rest } = extra ?? {};
    return {
      id, name, state, lat, lon, population: round(between(census, set.years, set.year) * 1000), note, edge: true, ...rest,
      ships: Object.fromEntries(Object.entries(ships ?? {}).map(([f, v]) => [f, Math.round((v ?? 0) * k)])),
    };
  });
}

/** A scenario's lines beyond the map to its edge towns. */
export function edgeLinesOf(scenarioId: string): EdgeLine[] {
  return SETS[scenarioId]?.lines ?? [];
}

/** The edge towns' census, in thousands, by scenario: for growthData's tables. */
export const EDGE_CENSUS: Record<string, Record<string, number[]>> = Object.fromEntries(
  Object.entries(SETS).map(([id, set]) => [id, Object.fromEntries(set.rows.map((r) => [r[0], r[5]]))]),
);
