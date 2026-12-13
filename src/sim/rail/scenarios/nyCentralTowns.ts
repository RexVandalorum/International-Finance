import type { City, Freight } from '../types';

// More places to build to on the New York Central's map, most of them beyond
// New York: the mill cities of New England, the Jersey towns across the
// Hudson, the coal, iron and lumber country of Pennsylvania, the Western
// Reserve of Ohio and the lake ports of Canada West. No road on the map
// reaches them in 1853. Each carries its people in 1850 and its census, in
// thousands, for 1850, 1860, 1870 and 1880.

type Extra = Partial<Pick<City, 'port' | 'water' | 'hilly' | 'industry' | 'draws'>>;
type Ships = Partial<Record<Freight, number>>;
type Row = [id: string, name: string, lat: number, lon: number, people: number, census: [number, number, number, number], note: string, ships: Ships, extra?: Extra];

const SEA: Extra = { port: 'sea' };
const LAKE: Extra = { port: 'lake', water: 'lakes' };
const CANAL: Extra = { water: 'canal' };

const NEW_JERSEY: Row[] = [
  ['newark', 'Newark', 40.735, -74.17, 38_900, [38.9, 71.9, 105.1, 136.5], 'Leather, hats, jewellery and carriages on the Passaic, with the Morris Canal at its back door and New York across the meadows.', { merchandise: 80, passengers: 90 }, { draws: { coal: 0.4 } }],
  ['paterson', 'Paterson', 40.92, -74.17, 11_300, [11.3, 19.6, 33.6, 51], 'The Great Falls of the Passaic turn the cotton mills, and Rogers builds locomotives for half the country.', { merchandise: 40, passengers: 25 }, { industry: 'iron' }],
  ['new-brunswick', 'New Brunswick', 40.49, -74.45, 10_000, [10, 11.3, 15.1, 17.2], 'Rutgers College and the India rubber works, where the Delaware and Raritan Canal meets tidewater.', { merchandise: 30, passengers: 25 }, CANAL],
  ['morristown', 'Morristown', 40.8, -74.48, 3_000, [3, 4, 5.7, 6.8], 'Washington\'s winter quarters, in the iron hills along the Morris Canal.', { merchandise: 10, grain: 10, passengers: 10 }, { hilly: true }],
];

const PENNSYLVANIA: Row[] = [
  ['pittsburgh', 'Pittsburgh', 40.44, -80.0, 46_600, [46.6, 49.2, 86.1, 156.4], 'Iron, glass and coal smoke at the head of the Ohio. The Pennsylvania Railroad is coming over the mountains to it this year.', { coal: 600, merchandise: 200, passengers: 200 }, { industry: 'iron', hilly: true, port: 'river', water: 'ohio', draws: { livestock: 0.4 } }],
  ['pottsville', 'Pottsville', 40.69, -76.2, 7_500, [7.5, 9.4, 12.4, 13.3], 'The Schuylkill anthracite, the mines\' capital and its taverns.', { coal: 400, passengers: 15 }, { industry: 'coal', hilly: true }],
  ['mauch-chunk', 'Mauch Chunk', 40.86, -75.74, 2_500, [2.5, 2.7, 3.8, 3.8], 'The Lehigh Coal and Navigation Company\'s gravity railroad brings the anthracite down Summit Hill to the canal boats.', { coal: 300, passengers: 5 }, { industry: 'coal', hilly: true, water: 'canal' }],
  ['easton', 'Easton', 40.69, -75.22, 8_000, [8, 8.9, 10.9, 11.9], 'Where the Lehigh Canal meets the Delaware, and the coal boats go on to New York.', { coal: 60, merchandise: 25, passengers: 15 }, CANAL],
  ['allentown', 'Allentown', 40.6, -75.49, 3_800, [3.8, 8, 13.9, 18.1], 'Pennsylvania German farms and the new anthracite furnaces of the Lehigh Crane company.', { merchandise: 15, grain: 20, passengers: 10 }, { industry: 'iron', water: 'canal' }],
  ['honesdale', 'Honesdale', 41.58, -75.25, 2_300, [2.3, 2.7, 2.5, 2.6], 'The head of the Delaware and Hudson Canal, where the gravity road from Carbondale tips its coal into the boats.', { coal: 100, passengers: 5 }, { hilly: true, water: 'canal' }],
  ['sunbury', 'Sunbury', 40.86, -76.79, 1_200, [1.2, 2.5, 3.1, 4.1], 'At the forks of the Susquehanna, on the canal and the road the Sunbury and Erie means to build to the lake.', { grain: 15, passengers: 5 }, CANAL],
  ['williamsport', 'Williamsport', 41.24, -77.0, 1_600, [1.6, 5.7, 16, 18.9], 'Sawmills on the West Branch, and a boom being built to catch the logs.', { merchandise: 20, passengers: 10 }, { industry: 'lumber', hilly: true, water: 'canal' }],
  ['lock-haven', 'Lock Haven', 41.14, -77.45, 900, [0.9, 1.8, 7, 5.8], 'A canal and lumber town on the West Branch, up among the hemlocks.', { merchandise: 10, passengers: 5 }, { industry: 'lumber', hilly: true, water: 'canal' }],
  ['bellefonte', 'Bellefonte', 40.91, -77.78, 1_200, [1.2, 1.8, 2.7, 3], 'Charcoal iron furnaces in the Bald Eagle valley.', { merchandise: 15, passengers: 5 }, { industry: 'iron', hilly: true }],
  ['altoona', 'Altoona', 40.52, -78.4, 200, [0.2, 3.6, 10.6, 19.7], 'Laid out by the Pennsylvania Railroad for its shops, at the foot of the mountain it climbs to Pittsburgh.', { merchandise: 10, passengers: 10 }, { industry: 'iron', hilly: true }],
  ['titusville', 'Titusville', 41.63, -79.67, 400, [0.4, 0.9, 8.6, 9], 'A lumber village on Oil Creek, where the farmers skim a little rock oil off the water and sell it as medicine.', { merchandise: 5, passengers: 5 }, { industry: 'lumber', hilly: true }],
  ['new-castle', 'New Castle', 41.0, -80.35, 1_600, [1.6, 4.3, 6.2, 8.4], 'Iron furnaces on the Beaver and Erie Canal, north of the Ohio.', { merchandise: 15, coal: 20, passengers: 5 }, { industry: 'iron', water: 'canal' }],
];

const OHIO: Row[] = [
  ['youngstown', 'Youngstown', 41.1, -80.65, 2_800, [2.8, 2.8, 8.1, 15.4], 'Blast furnaces on the Mahoning, burning the block coal dug beside them.', { merchandise: 20, coal: 60, passengers: 10 }, { industry: 'iron', water: 'canal' }],
  ['ashtabula', 'Ashtabula', 41.87, -80.79, 1_300, [1.3, 1.5, 1.9, 4.4], 'A lake harbour on the road from Erie to Cleveland.', { grain: 20, passengers: 5 }, LAKE],
  ['painesville', 'Painesville', 41.72, -81.25, 2_600, [2.6, 2.6, 3.7, 3.8], 'The Lake County seat, among the nurseries and the Western Reserve dairies.', { grain: 20, livestock: 15, passengers: 10 }],
  ['canton', 'Canton', 40.8, -81.38, 2_600, [2.6, 4, 8.7, 12.3], 'The Stark County seat, with wheat farms around it and reapers made in its shops.', { grain: 30, merchandise: 10, passengers: 10 }],
  ['wooster', 'Wooster', 40.8, -81.94, 2_800, [2.8, 3.6, 5.4, 5.8], 'The Wayne County seat, in rich wheat country on the Killbuck.', { grain: 30, livestock: 15, passengers: 10 }],
  ['steubenville', 'Steubenville', 40.36, -80.63, 6_100, [6.1, 6.2, 8.1, 12.1], 'Woollen mills, glass and coal on the Ohio below Wheeling.', { coal: 60, merchandise: 20, passengers: 15 }, { port: 'river', water: 'ohio' }],
];

const CONNECTICUT: Row[] = [
  ['bridgeport', 'Bridgeport', 41.18, -73.19, 7_600, [7.6, 13.3, 19, 27.6], 'Carriages, saddles and sewing machines, and Mr. Barnum\'s house.', { merchandise: 30, passengers: 25 }, SEA],
  ['stamford', 'Stamford', 41.05, -73.54, 5_000, [5, 7.2, 9.7, 11.3], 'A Sound town on the New Haven road, filling with New York men\'s country houses.', { merchandise: 15, passengers: 20 }, SEA],
  ['meriden', 'Meriden', 41.54, -72.81, 3_600, [3.6, 7.4, 10.5, 18.3], 'Britannia ware and silver plate, on the road between Hartford and New Haven.', { merchandise: 25, passengers: 10 }],
  ['middletown-ct', 'Middletown', 41.56, -72.65, 8_400, [8.4, 7, 11.1, 11.7], 'A Connecticut River port of sea captains\' houses and the Wesleyan college.', { merchandise: 20, passengers: 15 }, { port: 'river', water: 'river' }],
];

const RHODE_ISLAND: Row[] = [
  ['providence', 'Providence', 41.82, -71.41, 41_500, [41.5, 50.7, 68.9, 104.9], 'Jewellery, screws, steam engines and the Browns\' cotton mills, at the head of Narragansett Bay. Its own road runs to Boston and Stonington.', { merchandise: 130, passengers: 120 }, { ...SEA, draws: { coal: 0.5, grain: 1 } }],
];

const MASSACHUSETTS: Row[] = [
  ['lowell', 'Lowell', 42.64, -71.32, 33_400, [33.4, 36.8, 40.9, 59.5], 'The mill city on the Merrimack, the biggest cotton works in the country, run by Boston money.', { merchandise: 120, passengers: 50 }, { draws: { coal: 0.5 } }],
  ['lawrence', 'Lawrence', 42.7, -71.16, 8_300, [8.3, 17.6, 28.9, 39.2], 'A new mill city built from nothing by the Essex Company, with the great dam across the Merrimack.', { merchandise: 50, passengers: 20 }, { draws: { coal: 0.3 } }],
  ['salem', 'Salem', 42.52, -70.9, 20_300, [20.3, 22.3, 24.1, 27.6], 'The old East India port, its wharves quieter now, with tanneries and a cotton mill.', { merchandise: 40, passengers: 40 }, SEA],
  ['fall-river', 'Fall River', 41.7, -71.15, 11_500, [11.5, 14, 26.8, 48.9], 'Print works and cotton mills on the falls, and the night boats to New York.', { merchandise: 50, passengers: 40 }, { ...SEA, draws: { coal: 0.3 } }],
  ['new-bedford', 'New Bedford', 41.64, -70.93, 16_400, [16.4, 22.3, 21.3, 26.8], 'The richest whaling port in the world, and whale oil for every lamp in the country.', { merchandise: 50, passengers: 25 }, SEA],
  ['taunton', 'Taunton', 41.9, -71.09, 10_400, [10.4, 15.4, 18.6, 21.2], 'Locomotive works, britannia ware and the Taunton River\'s iron.', { merchandise: 30, passengers: 15 }, { industry: 'iron' }],
  ['fitchburg', 'Fitchburg', 42.58, -71.8, 5_100, [5.1, 7.8, 11.3, 12.4], 'Paper and machine shops on the Nashua, where the road from Boston turns west for the Hoosac.', { merchandise: 20, passengers: 15 }, { hilly: true }],
  ['greenfield', 'Greenfield', 42.59, -72.6, 2_600, [2.6, 3.2, 3.6, 3.9], 'Cutlery works up the Connecticut valley, where the Troy and Greenfield road is to start for the Hoosac Mountain.', { merchandise: 10, grain: 10, passengers: 10 }],
  ['north-adams', 'North Adams', 42.7, -73.11, 6_900, [6.9, 6.9, 12.1, 10.2], 'Cotton and print mills in the Hoosac valley, at the west end of the tunnel the state is digging through the mountain.', { merchandise: 25, passengers: 10 }, { hilly: true }],
];

const VERMONT: Row[] = [
  ['burlington-vt', 'Burlington', 44.48, -73.21, 7_600, [7.6, 7.7, 14.4, 11.4], 'Lumber from Canada comes down Lake Champlain to the planing mills here.', { merchandise: 30, passengers: 15 }, LAKE],
  ['rutland', 'Rutland', 43.61, -72.97, 3_700, [3.7, 7.6, 9.8, 12.1], 'Marble quarries in the Otter Creek valley, and the junction of the Vermont roads.', { merchandise: 25, passengers: 10 }, { hilly: true }],
  ['bennington', 'Bennington', 42.88, -73.2, 4_000, [4, 4.4, 5.8, 6.3], 'The battle town, with paper mills and the pottery.', { merchandise: 10, passengers: 10 }, { hilly: true }],
  ['brattleboro', 'Brattleboro', 42.85, -72.56, 3_800, [3.8, 3.9, 4.9, 5.9], 'Organs, paper and a water cure on the Connecticut.', { merchandise: 10, passengers: 15 }, { hilly: true }],
  ['st-albans', 'St. Albans', 44.81, -73.08, 3_600, [3.6, 4.3, 7, 7.2], 'The Vermont Central\'s shops and the butter country by Lake Champlain, a few miles from Canada.', { livestock: 20, merchandise: 10, passengers: 10 }],
  ['montpelier', 'Montpelier', 44.26, -72.58, 2_300, [2.3, 2.4, 3, 3.2], 'The Vermont capital, in the Winooski valley.', { livestock: 10, passengers: 10 }, { hilly: true }],
];

const NEW_HAMPSHIRE: Row[] = [
  ['manchester', 'Manchester', 42.99, -71.46, 13_900, [13.9, 20.1, 23.5, 32.6], 'The Amoskeag mills on the Merrimack, laid out by Boston men as a second Lowell.', { merchandise: 50, passengers: 20 }, { draws: { coal: 0.3 } }],
  ['concord-nh', 'Concord', 43.21, -71.54, 8_600, [8.6, 10.9, 12.2, 13.8], 'The capital of New Hampshire, where the Abbot-Downing coaches are built.', { merchandise: 20, passengers: 20 }],
  ['nashua', 'Nashua', 42.77, -71.47, 5_800, [5.8, 10.1, 10.5, 13.4], 'Cotton mills where the Nashua meets the Merrimack.', { merchandise: 20, passengers: 10 }],
  ['keene', 'Keene', 42.93, -72.28, 3_400, [3.4, 4.3, 6, 6.8], 'The Cheshire County seat, with glass works and a road through to Bellows Falls.', { merchandise: 10, passengers: 10 }, { hilly: true }],
  ['portsmouth-nh', 'Portsmouth', 43.07, -70.76, 9_700, [9.7, 9.3, 9.2, 9.7], 'The navy yard and an old shipping town at the mouth of the Piscataqua.', { merchandise: 25, passengers: 20 }, SEA],
];

const CANADA: Row[] = [
  ['toronto', 'Toronto', 43.65, -79.38, 30_800, [30.8, 44.8, 56.1, 86.4], 'The wholesale and banking town of Canada West. The Northern road is building up to Lake Huron, and the Grand Trunk is coming from Montreal.', { merchandise: 90, grain: 80, passengers: 120 }, LAKE],
  ['hamilton', 'Hamilton', 43.25, -79.87, 14_100, [14.1, 19.1, 26.7, 35.9], 'At the head of Lake Ontario, where Sir Allan MacNab\'s Great Western is to start for Detroit.', { merchandise: 40, grain: 50, passengers: 40 }, LAKE],
  ['st-catharines', 'St. Catharines', 43.16, -79.24, 4_400, [4.4, 6.3, 7.9, 9.6], 'Mills and shipyards on the Welland Canal, which carries the lake trade around the Falls.', { grain: 30, merchandise: 10, passengers: 10 }, CANAL],
  ['brantford', 'Brantford', 43.14, -80.26, 3_900, [3.9, 6.3, 8.1, 9.6], 'Joseph Brant\'s ford on the Grand River, with stove foundries and a canal to Lake Erie.', { grain: 25, merchandise: 10, passengers: 10 }],
  ['london-on', 'London', 42.98, -81.25, 7_000, [7, 11.6, 15.8, 19.7], 'The market of the western peninsula of Canada West, on the Thames.', { grain: 40, livestock: 15, passengers: 20 }],
  ['guelph', 'Guelph', 43.55, -80.25, 1_900, [1.9, 5.1, 6.9, 9.9], 'The Canada Company\'s town on the Speed, among wheat farms and Scotch settlers.', { grain: 25, livestock: 10, passengers: 5 }],
  ['cobourg', 'Cobourg', 43.96, -78.17, 3_900, [3.9, 5, 4.4, 5], 'A Lake Ontario harbour that is building a railroad north to Peterborough and a fine town hall it cannot pay for.', { grain: 30, passengers: 10 }, LAKE],
  ['belleville', 'Belleville', 44.16, -77.38, 4_600, [4.6, 6.3, 7.3, 9.5], 'Lumber and flour on the Bay of Quinte.', { grain: 25, merchandise: 10, passengers: 10 }, LAKE],
];

const NEW_YORK: Row[] = [
  ['whitehall', 'Whitehall', 43.56, -73.4, 3_800, [3.8, 4.3, 5.2, 4.3], 'The head of Lake Champlain and the Champlain Canal, where the steamboats from Canada meet the canal boats for Troy.', { merchandise: 10, grain: 10, passengers: 10 }, CANAL],
  ['monticello', 'Monticello', 41.66, -74.69, 1_000, [1, 1.2, 1.3, 1.4], 'The Sullivan County seat, among the tanneries in the hemlock hills.', { merchandise: 5, passengers: 5 }, { hilly: true }],
  ['carthage', 'Carthage', 43.98, -75.61, 1_000, [1, 1.3, 1.6, 2], 'Iron forges on the Black River, at the head of its steamboats.', { merchandise: 10, passengers: 5 }, { industry: 'iron' }],
];

const ROWS: [string, Row[]][] = [
  ['New Jersey', NEW_JERSEY], ['Pennsylvania', PENNSYLVANIA], ['Ohio', OHIO], ['Connecticut', CONNECTICUT],
  ['Rhode Island', RHODE_ISLAND], ['Massachusetts', MASSACHUSETTS], ['Vermont', VERMONT], ['New Hampshire', NEW_HAMPSHIRE],
  ['Canada', CANADA], ['New York', NEW_YORK],
];

/** The added towns, as cities of the map: towns a line may be built to. */
export const NYC_MORE_TOWNS: City[] = ROWS.flatMap(([state, rows]) => rows.map(([id, name, lat, lon, population, , note, ships, extra]) => ({
  id, town: true, name, state, lat, lon, population, note, ships, ...extra,
})));

/** Their census, in thousands, for 1850, 1860, 1870 and 1880. */
export const NYC_MORE_CENSUS: Record<string, number[]> = Object.fromEntries(ROWS.flatMap(([, rows]) => rows.map((r) => [r[0], r[5]])));
