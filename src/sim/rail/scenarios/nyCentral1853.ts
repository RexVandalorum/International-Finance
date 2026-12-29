import type { Baron, City, Consolidation, Railroad, RailScenario } from '../types';
import { NYC_MORE_TOWNS } from './nyCentralTowns';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// The New York Central: New York State, 1853 to 1869.
//
// In January 1853 a traveller from Albany to Buffalo rides the cars of seven
// companies in a day and a half, and changes trains at every one of their
// terminals. The roads were chartered one at a time in the 1830s, each by
// its own town, and the legislature kept them from carrying freight while
// the Erie Canal wanted it. Now the canal tolls on railroad freight are gone,
// the Hudson River Railroad runs to Albany, and the Erie has reached Lake
// Erie at Dunkirk. Erastus Corning of Albany, who sells the roads their iron,
// and Dean Richmond of Buffalo mean to join them all into one company. The
// Consolidation Act passes in April, and every shareholder is paid a premium
// to come in: the great watering of the Central, and the start of the trunk
// line wars. The scenario runs on through the panic of 1857, the war, and
// Vanderbilt's capture of the Central, to the second consolidation, with
// the Hudson River, in November 1869.
//
// Populations are rounded from the census of 1850. Mileages are close to the
// lines as they ran. Capital and the consolidation premiums are approximate,
// meant to give each company its right size against the others and the
// right share of the new stock, not to match any one annual report.

const M = 1_000_000;

export const NY_CENTRAL_1853 = 'ny-central-1853';

const listed: City[] = [
  // New York and the Hudson
  { id: 'new-york', name: 'New York', state: 'New York', lat: 40.71, lon: -74.01, population: 650_000, port: 'sea', note: 'With Brooklyn and Williamsburg. The port that takes the western trade, by the canal and the Hudson boats in summer and by whatever railroad can carry it in winter.', ships: { merchandise: 520, passengers: 1500 }, draws: { grain: 6, livestock: 5, coal: 3 }, water: 'river' },
  { id: 'newburgh', name: 'Newburgh', state: 'New York', lat: 41.5, lon: -74.01, population: 11_400, port: 'river', note: 'A Hudson river town of whaling money and flour mills. Homer Ramsdell\'s town, and the Erie\'s branch comes down to the river here.', ships: { merchandise: 25, passengers: 40 }, water: 'river' },
  { id: 'poughkeepsie', name: 'Poughkeepsie', state: 'New York', lat: 41.7, lon: -73.92, population: 13_900, port: 'river', note: 'Breweries, carriage shops and a busy landing on the Hudson River Railroad.', ships: { merchandise: 25, passengers: 45 }, water: 'river' },
  { id: 'hudson', name: 'Hudson', state: 'New York', lat: 42.25, lon: -73.79, population: 6_300, port: 'river', note: 'An old whaling port on the east bank, where the Hudson River Railroad stops on the way to Albany.', ships: { merchandise: 15, passengers: 20 }, water: 'river' },
  { id: 'albany', name: 'Albany', state: 'New York', lat: 42.65, lon: -73.75, population: 50_800, port: 'river', note: 'The capital, where the canal meets the Hudson. The Albany Regency runs the state from here, and Erastus Corning runs the Albany Regency\'s railroads. The Hudson River and Western roads stop on the far bank at Greenbush, and a ferry carries everything across.', ships: { merchandise: 50, passengers: 220 }, draws: { grain: 4, livestock: 3, merchandise: 1.5 }, water: 'canal' },
  { id: 'troy', industry: 'iron', name: 'Troy', state: 'New York', lat: 42.73, lon: -73.69, population: 28_800, port: 'river', note: 'Collar factories, stove foundries and the Burden iron works, at the head of the Hudson sloops. The city built its own railroad to Schenectady and has never had a penny back from it.', ships: { merchandise: 45, passengers: 80 }, draws: { coal: 0.5 }, water: 'canal' },
  { id: 'chatham', name: 'Chatham', state: 'New York', lat: 42.36, lon: -73.6, population: 2_000, note: 'Chatham Four Corners, where the Harlem\'s rails from New York meet the Western Railroad\'s line from Boston to Albany.', ships: { grain: 10, livestock: 10, passengers: 10 } },
  { id: 'saratoga', name: 'Saratoga Springs', state: 'New York', lat: 43.08, lon: -73.78, population: 4_700, note: 'The springs, the hotels and, in August, the whole of society.', ships: { passengers: 80 } },
  // The Mohawk valley and the Central's road west
  { id: 'schenectady', name: 'Schenectady', state: 'New York', lat: 42.81, lon: -73.94, population: 8_900, note: 'Union College, the locomotive works, and a junction of four railroads, none of which will sell a through ticket on the others.', ships: { merchandise: 20, passengers: 40 }, water: 'canal' },
  { id: 'utica', name: 'Utica', state: 'New York', lat: 43.1, lon: -75.23, population: 17_600, note: 'Woolen mills and the Mohawk valley dairies, and the end of the Utica and Schenectady, the richest of the little roads.', ships: { merchandise: 30, livestock: 20, passengers: 60 }, water: 'canal' },
  { id: 'rome', name: 'Rome', state: 'New York', lat: 43.21, lon: -75.46, population: 7_900, note: 'Where the canal was begun in 1817. The Watertown road leaves the line west here for the north country.', ships: { grain: 10, livestock: 10, passengers: 20 }, water: 'canal' },
  { id: 'syracuse', industry: 'salt', name: 'Syracuse', state: 'New York', lat: 43.05, lon: -76.15, population: 22_300, note: 'The salt springs, the canal, and the junction of the Auburn road with the line to Utica.', ships: { merchandise: 35, passengers: 90 }, water: 'canal' },
  { id: 'auburn', name: 'Auburn', state: 'New York', lat: 42.93, lon: -76.56, population: 9_500, note: 'The state prison, Governor Seward\'s house, and the reason the road west from Syracuse goes nowhere near the canal.', ships: { merchandise: 20, grain: 20, passengers: 25 } },
  { id: 'geneva', name: 'Geneva', state: 'New York', lat: 42.87, lon: -76.98, population: 4_500, note: 'On Seneca Lake, among the nurseries and the wheat farms.', ships: { grain: 30, passengers: 15 } },
  { id: 'canandaigua', name: 'Canandaigua', state: 'New York', lat: 42.89, lon: -77.28, population: 6_000, note: 'A county town of fine houses, where the Elmira road comes up from the south to meet the Auburn road.', ships: { grain: 30, passengers: 15 } },
  { id: 'rochester', name: 'Rochester', state: 'New York', lat: 43.16, lon: -77.61, population: 36_400, note: 'The Flour City, milling the Genesee wheat at the falls. Three railroads end here, each at its own station.', ships: { merchandise: 50, grain: 30, passengers: 130 }, draws: { grain: 1.0 }, water: 'canal' },
  { id: 'batavia', name: 'Batavia', state: 'New York', lat: 43.0, lon: -78.19, population: 4_500, note: 'The Holland Land Company\'s old office town, on the Tonawanda road.', ships: { grain: 30, livestock: 10, passengers: 15 } },
  { id: 'attica', name: 'Attica', state: 'New York', lat: 42.86, lon: -78.28, population: 2_000, note: 'A village where the Erie\'s broad gauge from Hornellsville runs into the Buffalo roads\' narrow one, and everything is shifted between cars.', ships: { grain: 15, passengers: 10 } },
  { id: 'lockport', name: 'Lockport', state: 'New York', lat: 43.17, lon: -78.69, population: 12_300, note: 'Flour mills on the great flight of canal locks.', ships: { grain: 40, merchandise: 15, passengers: 25 }, water: 'canal' },
  { id: 'niagara-falls', name: 'Niagara Falls', state: 'New York', lat: 43.09, lon: -79.06, population: 3_000, note: 'The Falls, and the gorge Roebling is bridging for the railroad. When the bridge is done the Great Western of Canada will hand its Detroit traffic over here.', ships: { passengers: 70 } },
  { id: 'buffalo', name: 'Buffalo', state: 'New York', lat: 42.89, lon: -78.88, population: 42_300, port: 'lake', note: 'The lake port where the grain of the West comes off the propellers into the elevators, and goes on by canal, by the Central roads, or by the Erie.', ships: { grain: 520, merchandise: 60, passengers: 220 }, draws: { coal: 0.8 }, water: 'lakes' },
  // The north country
  { id: 'oswego', name: 'Oswego', state: 'New York', lat: 43.46, lon: -76.51, population: 12_200, port: 'lake', note: 'Lake Ontario\'s grain port, taking the Welland Canal trade, with its own canal and railroad to Syracuse.', ships: { grain: 140, merchandise: 15, passengers: 30 }, water: 'lakes' },
  { id: 'watertown', name: 'Watertown', state: 'New York', lat: 43.97, lon: -75.91, population: 7_200, note: 'Mills on the Black River, and the market of the north country dairies.', ships: { livestock: 20, grain: 15, passengers: 20 } },
  // The Southern Tier and the Erie
  { id: 'port-jervis', hilly: true, name: 'Port Jervis', state: 'New York', lat: 41.38, lon: -74.69, population: 2_500, note: 'Where the Erie meets the Delaware and the Delaware and Hudson Canal, and starts its climb along the river.', ships: { coal: 120, passengers: 15 } },
  { id: 'binghamton', hilly: true, name: 'Binghamton', state: 'New York', lat: 42.1, lon: -75.91, population: 6_000, note: 'Where the Chenango meets the Susquehanna. The Lackawanna road is building up from the Scranton coal to meet the Erie at Great Bend.', ships: { coal: 80, grain: 15, passengers: 25 } },
  { id: 'elmira', hilly: true, name: 'Elmira', state: 'New York', lat: 42.09, lon: -76.81, population: 8_200, note: 'Coal from Pennsylvania comes north here, by the Chemung Canal and the road to Canandaigua.', ships: { coal: 160, passengers: 25 } },
  { id: 'corning', hilly: true, name: 'Corning', state: 'New York', lat: 42.14, lon: -77.05, population: 3_000, note: 'Named for Erastus Corning, who bought the land and laid out the town. Coal from Blossburg comes in here.', ships: { coal: 120, passengers: 10 } },
  { id: 'hornellsville', hilly: true, name: 'Hornellsville', state: 'New York', lat: 42.33, lon: -77.66, population: 2_000, note: 'An Erie junction in the hills, where the Buffalo branch leaves the main line for Dunkirk.', ships: { passengers: 10 } },
  { id: 'dunkirk', name: 'Dunkirk', state: 'New York', lat: 42.48, lon: -79.33, population: 2_500, port: 'lake', note: 'The Erie\'s lake terminus, chosen because nobody else had a claim on it. A fine harbor on paper.', ships: { grain: 40, passengers: 25 }, water: 'lakes' },
  // Along the lake to Ohio
  { id: 'erie', name: 'Erie', state: 'Pennsylvania', lat: 42.13, lon: -80.09, population: 5_900, port: 'lake', note: 'Where the six-foot gauge from the east meets the four-foot-ten of Ohio, and the town means to keep it that way. Every passenger and every barrel changes cars here, and spends money doing it.', ships: { merchandise: 15, grain: 20, passengers: 40 }, water: 'lakes' },
  { id: 'cleveland', name: 'Cleveland', state: 'Ohio', lat: 41.5, lon: -81.69, population: 17_000, port: 'lake', note: 'The Ohio Canal and the new railroads to Columbus and Cincinnati. The western trade the New York roads are reaching for.', ships: { grain: 160, merchandise: 40, livestock: 20, passengers: 90 }, west: true, water: 'lakes' },
  // New England
  { id: 'boston', name: 'Boston', state: 'Massachusetts', lat: 42.36, lon: -71.06, population: 137_000, port: 'sea', note: 'The money behind the Western Railroad, which was built over the Berkshires to take the trade of the Erie Canal away from New York at Albany.', ships: { merchandise: 420, passengers: 1100 }, draws: { grain: 4, livestock: 3, coal: 1 } },
  { id: 'worcester', name: 'Worcester', state: 'Massachusetts', lat: 42.26, lon: -71.8, population: 17_000, note: 'Wire mills and machine shops, and the change of cars from the Boston and Worcester to the Western.', ships: { merchandise: 50, passengers: 50 } },
  { id: 'springfield-ma', name: 'Springfield', state: 'Massachusetts', lat: 42.1, lon: -72.59, population: 11_800, note: 'The national armory, and the crossing of the Connecticut.', ships: { merchandise: 35, passengers: 50 } },
  { id: 'pittsfield', hilly: true, name: 'Pittsfield', state: 'Massachusetts', lat: 42.45, lon: -73.25, population: 5_900, note: 'Woolen and paper mills in the Berkshires, at the top of the Western\'s long grades.', ships: { merchandise: 20, passengers: 15 } },
  { id: 'hartford', name: 'Hartford', state: 'Connecticut', lat: 41.76, lon: -72.68, population: 13_600, note: 'The insurance companies and Colt\'s new armory.', ships: { merchandise: 40, passengers: 60 } },
  { id: 'new-haven', name: 'New Haven', state: 'Connecticut', lat: 41.31, lon: -72.93, population: 20_300, port: 'sea', note: 'Carriage works, clocks and Yale College. The New Haven road runs its trains into New York over the Harlem\'s rails.', ships: { merchandise: 45, passengers: 90 } },
  // Towns no railroad reaches in 1853
  { id: 'ithaca', town: true, hilly: true, name: 'Ithaca', state: 'New York', lat: 42.44, lon: -76.5, population: 4_000, note: 'At the head of Cayuga Lake, with a steamboat to the canal and an old horse railroad down the hill to Owego.', ships: { grain: 20, passengers: 10 } },
  { id: 'ogdensburg', town: true, name: 'Ogdensburg', state: 'New York', lat: 44.69, lon: -75.49, population: 7_000, port: 'lake', note: 'On the St. Lawrence. The Northern Railroad runs east from here to Lake Champlain, and the town wants one south to the Central.', ships: { grain: 40, merchandise: 10, passengers: 15 }, water: 'lakes' },
  { id: 'scranton', town: true, industry: 'coal', hilly: true, name: 'Scranton', state: 'Pennsylvania', lat: 41.41, lon: -75.66, population: 3_000, note: 'The Scrantons\' iron furnaces and the Lackawanna anthracite, waiting for a railroad north to the Erie and the lakes.', ships: { coal: 500, passengers: 10 } },
  { id: 'kingston', town: true, name: 'Kingston', state: 'New York', lat: 41.93, lon: -74.0, population: 6_000, port: 'river', note: 'Where the Delaware and Hudson Canal brings the anthracite down to the Hudson.', ships: { coal: 200, passengers: 15 }, water: 'river' },
  { id: 'cooperstown', town: true, name: 'Cooperstown', state: 'New York', lat: 42.7, lon: -74.92, population: 1_500, note: 'Fenimore Cooper\'s village, at the foot of Otsego Lake, in good dairy and hop country.', ships: { livestock: 15, grain: 10, passengers: 5 } },
  { id: 'jamestown', town: true, name: 'Jamestown', state: 'New York', lat: 42.1, lon: -79.24, population: 2_500, note: 'Furniture and woolen mills at the foot of Chautauqua Lake.', ships: { merchandise: 10, passengers: 5 } },
  // More towns off the lines: the North Country, the lakes and the coal fields.
  { id: 'glens-falls', town: true, water: 'canal', name: 'Glens Falls', state: 'New York', lat: 43.31, lon: -73.64, population: 3_400, note: 'Lumber off the Hudson at the falls, and the feeder canal to Lake Champlain.', ships: { merchandise: 10, passengers: 10 } },
  { id: 'plattsburgh', town: true, port: 'lake', water: 'lakes', name: 'Plattsburgh', state: 'New York', lat: 44.7, lon: -73.45, population: 5_600, note: 'On Lake Champlain, where the steamboats run to Whitehall and to Canada.', ships: { merchandise: 15, grain: 20, passengers: 20 } },
  { id: 'potsdam', town: true, name: 'Potsdam', state: 'New York', lat: 44.67, lon: -74.98, population: 2_800, note: 'St. Lawrence County farms and the Raquette River mills.', ships: { grain: 20, livestock: 15, passengers: 10 } },
  { id: 'cortland', town: true, hilly: true, name: 'Cortland', state: 'New York', lat: 42.6, lon: -76.18, population: 2_500, note: 'A Tioughnioga valley village between Syracuse and Binghamton.', ships: { grain: 15, livestock: 15, passengers: 10 } },
  { id: 'norwich-ny', town: true, water: 'canal', hilly: true, name: 'Norwich', state: 'New York', lat: 42.53, lon: -75.52, population: 3_500, note: 'On the Chenango Canal, in dairy country between Utica and Binghamton.', ships: { grain: 15, livestock: 20, passengers: 10 } },
  { id: 'penn-yan', town: true, name: 'Penn Yan', state: 'New York', lat: 42.66, lon: -77.05, population: 3_800, note: 'At the foot of Keuka Lake, with grapes on the hillsides and a canal to Seneca Lake.', ships: { grain: 30, passengers: 10 } },
  { id: 'bath-ny', town: true, hilly: true, name: 'Bath', state: 'New York', lat: 42.34, lon: -77.32, population: 2_000, note: 'The seat of Steuben County, in the hills above the Cohocton.', ships: { grain: 15, livestock: 15, passengers: 10 } },
  { id: 'dansville', town: true, water: 'canal', name: 'Dansville', state: 'New York', lat: 42.56, lon: -77.7, population: 3_500, note: 'The head of the Genesee Valley Canal branch, with flour and paper mills.', ships: { grain: 30, passengers: 10 } },
  { id: 'geneseo', town: true, name: 'Geneseo', state: 'New York', lat: 42.8, lon: -77.82, population: 2_000, note: 'The Wadsworths\' great farms in the Genesee valley.', ships: { grain: 30, livestock: 15, passengers: 5 } },
  { id: 'malone', town: true, name: 'Malone', state: 'New York', lat: 44.85, lon: -74.29, population: 5_000, note: 'The Franklin County seat on the Salmon River, on the Northern Railroad\'s way to Lake Champlain, with iron in the hills to the south.', ships: { grain: 15, livestock: 20, passengers: 10 } },
  { id: 'delhi-ny', town: true, hilly: true, name: 'Delhi', state: 'New York', lat: 42.28, lon: -74.92, population: 1_500, note: 'The seat of Delaware County, high in the anti-rent country.', ships: { livestock: 15, passengers: 5 } },
  { id: 'oneonta', town: true, hilly: true, name: 'Oneonta', state: 'New York', lat: 42.45, lon: -75.06, population: 1_000, note: 'A Susquehanna valley village on the way any road from Albany to Binghamton must take.', ships: { grain: 10, livestock: 15, passengers: 5 } },
  { id: 'carbondale', town: true, industry: 'coal', hilly: true, name: 'Carbondale', state: 'Pennsylvania', lat: 41.57, lon: -75.5, population: 4_900, note: 'The Delaware and Hudson\'s mines at the head of the Lackawanna valley.', ships: { coal: 200, passengers: 10 } },
  { id: 'wilkes-barre', town: true, industry: 'coal', water: 'canal', name: 'Wilkes-Barre', state: 'Pennsylvania', lat: 41.25, lon: -75.88, population: 2_700, note: 'The Wyoming valley anthracite and the North Branch Canal.', ships: { coal: 150, merchandise: 10, passengers: 10 } },
  { id: 'towanda', town: true, water: 'canal', hilly: true, name: 'Towanda', state: 'Pennsylvania', lat: 41.77, lon: -76.44, population: 1_500, note: 'A Susquehanna landing below the Barclay coal mines.', ships: { coal: 30, passengers: 5 } },
  { id: 'meadville', town: true, water: 'canal', name: 'Meadville', state: 'Pennsylvania', lat: 41.64, lon: -80.15, population: 2_600, note: 'On French Creek, where a road from the Erie at Salamanca to Ohio would pass.', ships: { grain: 15, passengers: 10 } },
  { id: 'warren-pa', town: true, water: 'river', hilly: true, name: 'Warren', state: 'Pennsylvania', lat: 41.84, lon: -79.15, population: 1_000, note: 'Pine rafts on the Allegheny, floating down to Pittsburgh.', ships: { merchandise: 5, passengers: 5 } },
  { id: 'new-london', town: true, port: 'sea', name: 'New London', state: 'Connecticut', lat: 41.36, lon: -72.1, population: 8_900, note: 'Whaling ships and the Sound steamers at the mouth of the Thames.', ships: { merchandise: 30, passengers: 40 } },
  { id: 'danbury', town: true, hilly: true, name: 'Danbury', state: 'Connecticut', lat: 41.39, lon: -73.45, population: 5_000, note: 'Hats for the whole country, made in the hills north of Norwalk.', ships: { merchandise: 30, passengers: 10 } },
  { id: 'waterbury', town: true, hilly: true, name: 'Waterbury', state: 'Connecticut', lat: 41.56, lon: -73.05, population: 5_100, note: 'The brass mills of the Naugatuck.', ships: { merchandise: 30, passengers: 10 } },
  { id: 'northampton-ma', town: true, water: 'river', name: 'Northampton', state: 'Massachusetts', lat: 42.32, lon: -72.63, population: 5_300, note: 'The Connecticut valley meadows and silk mills, north of Springfield.', ships: { grain: 20, merchandise: 15, passengers: 15 } },
  { id: 'akron', town: true, water: 'canal', name: 'Akron', state: 'Ohio', lat: 41.08, lon: -81.52, population: 3_300, note: 'At the summit of the Ohio Canal, with its flour mills and stoneware.', ships: { grain: 30, merchandise: 15, passengers: 10 } },
];

// The towns beyond New York, and a few more in it, kept in their own file.
const cities: City[] = [...listed, ...NYC_MORE_TOWNS];

const barons: Baron[] = [
  {
    id: 'corning', name: 'Erastus Corning', born: 1794, color: '#1f5fa8', cash: 2_500_000,
    blurb: 'An Albany ironmonger and banker, mayor once and congressman soon. President of the Utica and Schenectady, and the man who sells the roads west of Albany their rails, their spikes and their wheels.',
    aims: { aggression: 0.4, raiding: 0.6, building: 0.4, pooling: 0.8, targets: ['albany-schenectady', 'syracuse-utica', 'rochester-syracuse', 'lockport-niagara', 'schenectady-troy', 'buffalo-state-line', 'oswego-syracuse'], plans: [['utica-schenectady', 'syracuse', 'rochester']], summary: 'Means to join the roads from Albany to Buffalo into one company, run it from Albany, and sell it its iron.' },
    leaves: 1864, leavesMonth: 7, heir: 'richmond',
    leavesText: 'Erastus Corning gives up the presidency of the Central, worn out and outvoted by the New York shareholders over his iron contracts. Dean Richmond takes the chair.',
  },
  {
    id: 'richmond', name: 'Dean Richmond', born: 1804, color: '#2f8fd8', cash: 1_200_000,
    blurb: 'Salt at Syracuse, then grain and lake boats at Buffalo. He sits on the Buffalo and Rochester board and speaks for the western end of the line. Rough, shrewd and a power in the Democratic party.',
    aims: { aggression: 0.5, raiding: 0.4, building: 0.3, pooling: 0.6, targets: ['buffalo-state-line', 'buffalo-niagara', 'lockport-niagara'], summary: 'Wants the lake trade at Buffalo carried east by his road and no one else\'s.' },
    leaves: 1866, leavesMonth: 8,
    leavesText: 'Dean Richmond dies at Samuel Tilden\'s house in New York. The Central\'s directors are left without a leader, and Wall Street knows it.',
  },
  {
    id: 'sage', name: 'Russell Sage', born: 1816, color: '#5b7d2a', cash: 500_000,
    blurb: 'A Troy grocer, alderman and Whig congressman-to-be. The city of Troy built the Schenectady and Troy road and has lost money on it every year. Mr. Sage sits on its committee and has friends in Albany who would buy it.',
    aims: { aggression: 0.3, raiding: 0.5, building: 0.1, pooling: 0.5, targets: ['troy-greenbush', 'rensselaer-saratoga'], summary: 'Sells what the city owns to the men who will pay him for it, and lends the money out again at a high rate.' },
  },
  {
    id: 'ramsdell', name: 'Homer Ramsdell', born: 1810, color: '#a33b2a', cash: 600_000,
    blurb: 'A Newburgh merchant who takes the Erie\'s presidency in 1853, with the road finished to the lake, two years of dividends behind it, and more debt than any company in America.',
    aims: { aggression: 0.6, raiding: 0.3, building: 0.6, pooling: 0.3, targets: ['buffalo-nyc', 'erie-northeast'], plans: [['buffalo-nyc', 'attica', 'buffalo']], summary: 'Pushes the Erie into Buffalo and cuts rates to fill its broad-gauge cars.' },
    leaves: 1857, leavesMonth: 5,
    leavesText: 'Homer Ramsdell leaves the Erie\'s chair, with the road\'s floating debt in the millions and its stock at thirty. The board takes over.',
  },
  {
    id: 'schuyler', name: 'Robert Schuyler', born: 1798, color: '#7a3db0', cash: 400_000,
    blurb: 'Of the great Albany family, president of the New York and New Haven and its transfer agent too, who keeps the stock book himself. The most respected railroad man in New York.',
    aims: { aggression: 0.2, raiding: 0.2, building: 0.1, pooling: 0.7, targets: ['hartford-new-haven'], summary: 'Keeps up appearances. What he does with the transfer book is his own affair.' },
    leaves: 1854, leavesMonth: 7,
    leavesText: 'Robert Schuyler resigns the presidency of the New Haven and sails for Canada. He has issued some twenty thousand shares of the company\'s stock to himself, sold them, and spent the money.',
  },
  {
    id: 'drew', name: 'Daniel Drew', born: 1797, color: '#8c1d4a', cash: 1_500_000,
    blurb: 'A former cattle drover who made his money in Hudson River steamboats and now deals in stocks from a broker\'s office in Wall Street. He has bought into the Erie, and lends it money.',
    aims: { aggression: 0.5, raiding: 0.4, building: 0, pooling: 0.4, targets: ['erie'], summary: 'Lends to the Erie, sits on its board, and sells its stock short when he knows bad news is coming.' },
    takesOver: { railroad: 'erie', from: 'board', year: 1857, month: 6, text: 'Daniel Drew, who has lent the Erie more than a million dollars on its own bonds, becomes its treasurer and runs it from his broker\'s office.' },
  },
  {
    id: 'vanderbilt', name: 'Cornelius Vanderbilt', born: 1794, arrives: 1857, color: '#1747a6', cash: 10_000_000,
    blurb: 'The Commodore, the richest steamboat man in America, who has carried the gold-seekers across Nicaragua. He is beginning to buy railroad shares.',
    aims: { aggression: 0.8, raiding: 0.9, building: 0.1, pooling: 0.5, targets: ['harlem', 'hudson-river', 'utica-schenectady'], summary: 'Buys the Harlem and the Hudson River, then starves the Central of its winter freight until it is his.' },
    takesOver: [
      { railroad: 'harlem', from: 'board', year: 1863, month: 5, text: 'Cornelius Vanderbilt corners the Harlem. The aldermen who sold it short to break him buy their shares back from him at a hundred and seventy-nine, and the Commodore takes the president\'s chair.' },
      { railroad: 'hudson-river', from: 'board', year: 1864, month: 6, text: 'Vanderbilt takes the Hudson River Railroad, after a second corner in Harlem breaks the legislature that tried to break him. Both roads from New York to Albany are his.' },
      { railroad: 'utica-schenectady', from: 'board', year: 1867, month: 12, text: 'Vanderbilt is elected president of the New York Central. In January he stopped his trains at East Albany and would not take the Central\'s freight across the river, and the Central\'s shareholders gave in before the spring.' },
    ],
  },
  {
    id: 'gould', name: 'Jay Gould', born: 1836, arrives: 1867, color: '#232323', cash: 500_000,
    blurb: 'A young speculator from the Catskills, once a surveyor and a tanner, who has run a little Vermont railroad and joins the Erie board. Quiet, patient and ruthless.',
    aims: { aggression: 0.9, raiding: 0.8, building: 0.4, pooling: 0.2, targets: ['erie', 'buffalo-nyc'], summary: 'Takes the Erie and uses it to make war on everyone else. Breaks pools when it suits him.' },
    takesOver: { railroad: 'erie', from: 'drew', year: 1868, month: 10, text: 'Jay Gould and James Fisk take the Erie from Daniel Drew, who is squeezed out of the stock he used to run.' },
  },
];

const lines1853: Railroad[] = [
  // The seven roads with track between Albany and Buffalo, that the Consolidation Act will join.
  {
    id: 'albany-schenectady', name: 'Albany and Schenectady Railroad', short: 'Albany & Schenectady', gauge: 'standard', chartered: 1826,
    control: 'An Albany board, friendly to Erastus Corning', stock: 1.7 * M, bonds: 0.4 * M, insiders: 0.12, condition: 0.6, localFactor: 1.4,
    segments: [{ from: 'albany', to: 'schenectady', miles: 17 }],
    blurb: 'The old Mohawk and Hudson, the first railroad in the state, which once hauled its cars up the hill out of Albany by a stationary engine. Every ton for the West starts on it.',
  },
  {
    id: 'schenectady-troy', name: 'Schenectady and Troy Railroad', short: 'Schenectady & Troy', gauge: 'standard', chartered: 1836,
    control: 'The City of Troy, which owns it, through a committee that Russell Sage sits on', baron: 'sage', stock: 0.65 * M, bonds: 0.3 * M, insiders: 0.4, condition: 0.5,
    segments: [{ from: 'troy', to: 'schenectady', miles: 21 }],
    blurb: 'Built by the city of Troy with its own bonds, to keep the western trade from going round by Albany. It has never paid.',
  },
  {
    id: 'utica-schenectady', name: 'Utica and Schenectady Railroad', short: 'Utica & Schenectady', gauge: 'standard', chartered: 1833,
    control: 'Erastus Corning, president since it opened in 1836', baron: 'corning', stock: 4.5 * M, bonds: 0.3 * M, insiders: 0.22, condition: 0.8, localFactor: 1.3,
    segments: [
      // Amsterdam has grown into a town of its own: the stretch is broken there, and old saves know the whole.
      { from: 'schenectady', to: 'amsterdam', miles: 16, double: true, whole: [['schenectady', 'utica']] },
      { from: 'amsterdam', to: 'utica', miles: 62, double: true, whole: [['schenectady', 'utica']], via: [[-74.37, 42.95], [-74.58, 42.91], [-74.68, 43.0], [-74.86, 43.04], [-74.99, 43.03]] },
    ],
    blurb: 'Up the Mohawk beside the canal. Forbidden to carry freight until 1844 and made to pay the canal\'s tolls on it until 1851, it has paid ten percent on its passengers alone.',
  },
  {
    id: 'syracuse-utica', name: 'Syracuse and Utica Railroad', short: 'Syracuse & Utica', gauge: 'standard', chartered: 1836,
    control: 'A board of Syracuse and Utica men', stock: 2.8 * M, bonds: 0.3 * M, insiders: 0.12, condition: 0.7,
    segments: [
      { from: 'utica', to: 'rome', miles: 15 },
      { from: 'rome', to: 'syracuse', miles: 38, via: [[-75.65, 43.09], [-75.75, 43.08], [-75.87, 43.05]] },
    ],
    blurb: 'Runs by way of Rome to the salt works. Rich, short and well kept, its shareholders will want a good price to come in.',
  },
  {
    id: 'rochester-syracuse', name: 'Rochester and Syracuse Railroad', short: 'Rochester & Syracuse', gauge: 'standard', chartered: 1850,
    control: 'A board of Auburn and Rochester men', stock: 5.6 * M, bonds: 0.7 * M, insiders: 0.1, condition: 0.6, costFactor: 1.05,
    segments: [
      { from: 'syracuse', to: 'auburn', miles: 26 },
      { from: 'auburn', to: 'geneva', miles: 25, via: [[-76.8, 42.91]] },
      { from: 'geneva', to: 'canandaigua', miles: 22 },
      { from: 'canandaigua', to: 'rochester', miles: 29, via: [[-77.41, 42.98]] },
    ],
    blurb: 'The Auburn and Syracuse and the Auburn and Rochester, joined in 1850. It wanders south through the county towns, twenty-four miles longer than a straight line, and the Direct road across the flats is being built to cut it off.',
  },
  {
    id: 'buffalo-rochester', name: 'Buffalo and Rochester Railroad', short: 'Buffalo & Rochester', gauge: 'standard', chartered: 1850,
    control: 'Dean Richmond and the Buffalo directors', baron: 'richmond', stock: 3.0 * M, bonds: 0.7 * M, insiders: 0.18, condition: 0.7,
    segments: [
      { from: 'rochester', to: 'batavia', miles: 32, via: [[-77.94, 43.08]] },
      { from: 'batavia', to: 'buffalo', miles: 36, via: [[-78.4, 42.96], [-78.49, 42.9], [-78.67, 42.9]] },
      { from: 'batavia', to: 'attica', miles: 11 },
    ],
    blurb: 'The Tonawanda road and the Attica and Buffalo, joined, with a new cut-off from Batavia straight into Buffalo. It carries the lake trade east from the elevators.',
  },
  {
    id: 'lockport-niagara', name: 'Rochester, Lockport and Niagara Falls Railroad', short: 'Lockport & Niagara', gauge: 'standard', chartered: 1850,
    control: 'A Rochester and Lockport board', stock: 2.0 * M, bonds: 0.6 * M, insiders: 0.1, condition: 0.75,
    segments: [
      { from: 'rochester', to: 'lockport', miles: 56, via: [[-77.8, 43.19], [-77.94, 43.21], [-78.03, 43.23], [-78.19, 43.25], [-78.39, 43.22], [-78.48, 43.21]] },
      { from: 'lockport', to: 'niagara-falls', miles: 20 },
    ],
    blurb: 'The Ridge road, opened in 1852 along the old lake shore to the Falls, where the suspension bridge to Canada is going up.',
  },
  // The roads from New York to Albany
  {
    id: 'hudson-river', name: 'Hudson River Railroad', short: 'Hudson River', gauge: 'standard', chartered: 1846,
    control: 'A board of New York merchants, with James Boorman among them', stock: 4.5 * M, bonds: 7.0 * M, insiders: 0.1, condition: 0.8, costFactor: 1.05,
    segments: [
      // Peekskill has grown into a town of its own: the first stretch is broken there.
      { from: 'new-york', to: 'peekskill', miles: 43, opened: 1851, whole: [['new-york', 'poughkeepsie']], via: [[-73.9, 40.93], [-73.86, 41.08], [-73.86, 41.16]] },
      { from: 'peekskill', to: 'poughkeepsie', miles: 32, opened: 1851, whole: [['new-york', 'poughkeepsie']], via: [[-73.95, 41.42], [-73.96, 41.52]] },
      { from: 'poughkeepsie', to: 'hudson', miles: 41, opened: 1851.5, via: [[-73.93, 41.85], [-73.91, 42.06]] },
      { from: 'hudson', to: 'albany', miles: 28, opened: 1851.8, via: [[-73.78, 42.39], [-73.75, 42.53]] },
    ],
    blurb: 'Along the east bank of the river from Chambers Street to Greenbush, opposite Albany, finished in October 1851. Built on borrowed money against the steamboats, it has yet to pay a dividend, but it runs when the river freezes.',
  },
  {
    id: 'harlem', name: 'New York and Harlem Railroad', short: 'Harlem', gauge: 'standard', chartered: 1831,
    control: 'A board of New York men, who borrow to pay dividends', stock: 5.7 * M, bonds: 2.0 * M, insiders: 0.08, condition: 0.5, localFactor: 1.5,
    segments: [{ from: 'new-york', to: 'chatham', miles: 131, opened: 1852, via: [[-73.88, 40.85], [-73.76, 41.03], [-73.71, 41.2], [-73.62, 41.4], [-73.6, 41.56], [-73.58, 41.74], [-73.51, 41.95]] }],
    blurb: 'Horse cars down Fourth Avenue to the City Hall, and steam north through the Westchester and Dutchess farms to Chatham, where it meets the Western for Albany. Always poor, often watered, and the only railroad into Manhattan below the Harlem River from the east.',
  },
  {
    id: 'troy-greenbush', name: 'Troy and Greenbush Railroad', short: 'Troy & Greenbush', gauge: 'standard', chartered: 1845,
    control: 'A Troy board, which leases it to the Hudson River', stock: 0.28 * M, bonds: 0.05 * M, insiders: 0.15, condition: 0.7,
    segments: [{ from: 'troy', to: 'albany', miles: 6 }],
    blurb: 'Six miles up the east bank from Greenbush to Troy, carrying the Hudson River\'s trains on to the collar city.',
  },
  // North of the Mohawk
  {
    id: 'rensselaer-saratoga', name: 'Rensselaer and Saratoga Railroad', short: 'Rensselaer & Saratoga', gauge: 'standard', chartered: 1832,
    control: 'A Troy board', stock: 0.9 * M, bonds: 0.2 * M, insiders: 0.12, condition: 0.6,
    segments: [{ from: 'troy', to: 'saratoga', miles: 32, via: [[-73.69, 42.9], [-73.85, 43.0]] }],
    blurb: 'From Troy to the springs by Ballston, with the summer\'s visitors and the Vermont trade.',
  },
  {
    id: 'saratoga-schenectady', name: 'Saratoga and Schenectady Railroad', short: 'Saratoga & Schenectady', gauge: 'standard', chartered: 1831,
    control: 'A Schenectady board', stock: 0.3 * M, bonds: 0.1 * M, insiders: 0.15, condition: 0.5,
    segments: [{ from: 'schenectady', to: 'saratoga', miles: 22 }],
    blurb: 'One of the oldest roads in the country, worn out, and leased to the Rensselaer and Saratoga for what it can get.',
  },
  {
    id: 'watertown-rome', name: 'Watertown and Rome Railroad', short: 'Watertown & Rome', gauge: 'standard', chartered: 1832,
    control: 'A Watertown board', stock: 1.3 * M, bonds: 0.3 * M, insiders: 0.12, condition: 0.7,
    segments: [{ from: 'rome', to: 'watertown', miles: 72, opened: 1851, via: [[-75.75, 43.34], [-76.13, 43.57], [-76.02, 43.81]] }],
    blurb: 'Chartered in 1832 and finished in 1851. Butter, cheese and lumber from the north country, and in time the steamers at Cape Vincent.',
  },
  {
    id: 'oswego-syracuse', name: 'Oswego and Syracuse Railroad', short: 'Oswego & Syracuse', gauge: 'standard', chartered: 1839,
    control: 'An Oswego board', stock: 0.5 * M, bonds: 0.15 * M, insiders: 0.12, condition: 0.65,
    segments: [{ from: 'syracuse', to: 'oswego', miles: 35, via: [[-76.33, 43.16], [-76.42, 43.32]] }],
    blurb: 'Brings the Lake Ontario grain down to the Central roads at Syracuse, against the Oswego Canal.',
  },
  // West of Buffalo
  {
    id: 'buffalo-niagara', name: 'Buffalo and Niagara Falls Railroad', short: 'Buffalo & Niagara', gauge: 'standard', chartered: 1834,
    control: 'A Buffalo board', stock: 0.5 * M, bonds: 0.1 * M, insiders: 0.12, condition: 0.6,
    segments: [{ from: 'buffalo', to: 'niagara-falls', miles: 22, via: [[-78.88, 43.02]] }],
    blurb: 'Down the river to the Falls, for the tourists and, when the bridge is done, the Canadian trade.',
  },
  {
    id: 'buffalo-state-line', name: 'Buffalo and State Line Railroad', short: 'Buffalo & State Line', gauge: 'standard', chartered: 1849,
    control: 'A Buffalo board friendly to Dean Richmond', stock: 1.6 * M, bonds: 0.4 * M, insiders: 0.12, condition: 0.8,
    segments: [{ from: 'buffalo', to: 'dunkirk', miles: 40, opened: 1852.1, via: [[-79.03, 42.64], [-79.17, 42.54]] }],
    blurb: 'Along the lake shore toward Ohio, opened in February 1852. It hands its passengers to the Erie and North East at the Pennsylvania line.',
  },
  {
    id: 'erie-northeast', name: 'Erie and North East Railroad', short: 'Erie & North East', gauge: 'broad', chartered: 1842,
    control: 'An Erie board, who mean to keep the break of gauge in their town', stock: 0.8 * M, bonds: 0.4 * M, insiders: 0.2, condition: 0.7,
    segments: [{ from: 'dunkirk', to: 'erie', miles: 48, opened: 1852, via: [[-79.58, 42.32], [-79.83, 42.22]] }],
    blurb: 'The link from the state line into Erie, laid to the six-foot gauge so that nothing could run through from Buffalo to Ohio without stopping in Erie.',
  },
  {
    id: 'cpa', name: 'Cleveland, Painesville and Ashtabula Railroad', short: 'Cleveland & Erie', gauge: 'standard', chartered: 1848,
    control: 'Cleveland directors', stock: 2.0 * M, bonds: 0.4 * M, insiders: 0.12, condition: 0.8,
    segments: [{ from: 'erie', to: 'cleveland', miles: 95, opened: 1852.9 }],
    blurb: 'A short, rich lake shore road, opened in November 1852 to the Ohio gauge. With the roads east of Erie it makes a line from Cleveland to Buffalo, broken in Erie.',
  },
  // The Erie and its Buffalo branch
  {
    id: 'erie', name: 'New York and Erie Railroad', short: 'Erie', gauge: 'broad', chartered: 1832,
    control: 'Benjamin Loder\'s board, with Homer Ramsdell of Newburgh about to take the chair', baron: 'ramsdell', stock: 10.0 * M, bonds: 12.0 * M, insiders: 0.1, condition: 0.6, costFactor: 1.1, localFactor: 1.4,
    segments: [
      // Out by the Ramapo valley at Suffern, and up to the Hudson at Newburgh.
      { from: 'new-york', to: 'newburgh', miles: 60, via: [[-74.06, 40.93], [-74.15, 41.11], [-74.19, 41.33]] },
      { from: 'newburgh', to: 'port-jervis', miles: 30, via: [[-74.32, 41.4], [-74.53, 41.47]] },
      // Up the Delaware by Narrowsburg and Callicoon to Hancock, over the hill to Deposit, and down the Susquehanna.
      { from: 'port-jervis', to: 'binghamton', miles: 125, via: [[-75.06, 41.61], [-75.06, 41.77], [-75.28, 41.95], [-75.43, 42.06], [-75.6, 41.94], [-75.74, 41.97]] },
      // Owego has grown into a town of its own: the stretch is broken there.
      { from: 'binghamton', to: 'owego', miles: 22, whole: [['binghamton', 'elmira']] },
      { from: 'owego', to: 'elmira', miles: 35, whole: [['binghamton', 'elmira']], via: [[-76.45, 42.03], [-76.53, 42.01]] },
      { from: 'elmira', to: 'corning', miles: 17 },
      { from: 'corning', to: 'hornellsville', miles: 42, via: [[-77.23, 42.1], [-77.45, 42.2]] },
      // Up the Canisteo and down the Allegheny by Olean and Salamanca, then over the hills to the lake.
      { from: 'hornellsville', to: 'dunkirk', miles: 128, opened: 1851.4, via: [[-77.8, 42.16], [-77.95, 42.12], [-78.28, 42.22], [-78.43, 42.08], [-78.72, 42.16], [-78.87, 42.33], [-79.18, 42.47]] },
    ],
    blurb: 'Four hundred and sixty miles from the Hudson to Lake Erie, opened in May 1851 with Daniel Webster riding a rocking chair on a flatcar. Built to a six-foot gauge so no other road could use its cars, through the hills of the Southern Tier where the Central\'s towns would not have it.',
  },
  {
    id: 'buffalo-nyc', name: 'Buffalo and New York City Railroad', short: 'Buffalo & New York City', gauge: 'broad', chartered: 1851,
    control: 'An Erie board in all but name', stock: 1.5 * M, bonds: 0.8 * M, insiders: 0.15, condition: 0.7,
    segments: [{ from: 'hornellsville', to: 'attica', miles: 60, opened: 1852.6, via: [[-77.78, 42.46], [-78.04, 42.57], [-78.13, 42.74]] }],
    blurb: 'The Erie\'s road to Buffalo, as far as Attica, on the broad gauge. Its friends want the rest of the way, and their own rails into the city.',
  },
  // New England
  {
    id: 'western', name: 'Western Railroad', short: 'Western', gauge: 'standard', chartered: 1833,
    control: 'A Boston board, with the Commonwealth of Massachusetts as its largest creditor', stock: 5.2 * M, bonds: 5.0 * M, insiders: 0.1, condition: 0.75, costFactor: 1.1,
    segments: [
      { from: 'worcester', to: 'springfield-ma', miles: 54, double: true, via: [[-72.1, 42.21], [-72.33, 42.16]] },
      { from: 'springfield-ma', to: 'pittsfield', miles: 51, via: [[-72.75, 42.12], [-72.98, 42.28]] },
      { from: 'pittsfield', to: 'chatham', miles: 25, via: [[-73.37, 42.33]] },
      { from: 'chatham', to: 'albany', miles: 26 },
    ],
    blurb: 'Boston\'s road over the Berkshires to the Hudson, finished in 1841 to take the canal trade away from New York. With the Albany and West Stockbridge, which it leases.',
  },
  {
    id: 'boston-worcester', name: 'Boston and Worcester Railroad', short: 'Boston & Worcester', gauge: 'standard', chartered: 1831,
    control: 'A Boston board, jealous of the Western', stock: 4.5 * M, bonds: 0.6 * M, insiders: 0.1, condition: 0.8, localFactor: 1.4,
    segments: [{ from: 'boston', to: 'worcester', miles: 44, double: true, via: [[-71.35, 42.28], [-71.42, 42.28], [-71.62, 42.27]] }],
    blurb: 'The first link of the Boston road west, and a rich one. It quarrels with the Western over every through rate.',
  },
  {
    id: 'hartford-new-haven', name: 'Hartford and New Haven Railroad', short: 'Hartford & New Haven', gauge: 'standard', chartered: 1833,
    control: 'A Hartford board', stock: 2.3 * M, bonds: 0.5 * M, insiders: 0.1, condition: 0.75,
    segments: [
      { from: 'new-haven', to: 'hartford', miles: 36 },
      { from: 'hartford', to: 'springfield-ma', miles: 26, via: [[-72.63, 41.93]] },
    ],
    blurb: 'Up the Connecticut valley from the Sound to the Western at Springfield.',
  },
  {
    id: 'new-haven', name: 'New York and New Haven Railroad', short: 'New Haven', gauge: 'standard', chartered: 1844,
    control: 'Robert Schuyler, president and transfer agent', baron: 'schuyler', stock: 3.0 * M, bonds: 2.0 * M, insiders: 0.15, condition: 0.75, localFactor: 1.3,
    segments: [{ from: 'new-york', to: 'new-haven', miles: 76, opened: 1849 }],
    blurb: 'Along the Sound shore, running into New York over the Harlem\'s rails from Williams Bridge. Popular, well run, and a favorite of widows and trustees.',
  },
];

/** The ten companies joined in 1853, with the premium each one's shareholders were paid to come in. */
const consolidations: Consolidation[] = [
  {
    id: 'ny-central', year: 1853, month: 7, into: 'utica-schenectady',
    name: 'New York Central Railroad', short: 'NY Central',
    premiumIn: 'bonds', bondRate: 0.06, rateIndex: 0.96,
    members: [
      { railroad: 'utica-schenectady', premium: 0.55 },
      { railroad: 'syracuse-utica', premium: 0.5 },
      { railroad: 'rochester-syracuse', premium: 0.37 },
      { railroad: 'buffalo-rochester', premium: 0.25 },
      { railroad: 'albany-schenectady', premium: 0.17 },
      { railroad: 'lockport-niagara', premium: 0.1 },
      { railroad: 'schenectady-troy', premium: 0 },
    ],
    paper: 'The Mohawk Valley, the Syracuse and Utica Direct and the Buffalo and Lockport, three companies with charters and no rails, come in too, at a price their promoters will not discuss.',
    announce: {
      year: 1853, month: 4,
      text: 'The Consolidation Act passes the legislature. The roads from Albany to Buffalo may join into one company, the New York Central, if their shareholders agree by July. Erastus Corning\'s committee publishes the terms. Every share comes in at par for a share of the new stock, and on top of it a premium in six percent bonds of the Central. The fat roads ask the most.',
    },
    text: 'The New York Central Railroad is organized, with Erastus Corning president and John V. L. Pruyn its counsel. Ten companies and five hundred and forty miles become one, and the premiums add some nine million dollars of bonds that no one paid in a dollar for. Fares are held to two cents a mile by the Act.',
  },
  {
    id: 'ny-central-hudson', year: 1869, month: 11, into: 'utica-schenectady',
    name: 'New York Central and Hudson River Railroad', short: 'NY Central & Hudson',
    premiumIn: 'stock', sameController: true,
    members: [
      { railroad: 'utica-schenectady', premium: 0.8 },
      { railroad: 'hudson-river', premium: 0.85 },
    ],
    text: 'The New York Central and the Hudson River are joined into one company, the New York Central and Hudson River Railroad. Central shareholders receive eighty dollars of new scrip for every hundred they hold and Hudson River shareholders eighty-five, some forty-four millions of water, on which the joined road will be expected to pay eight percent.',
  },
];

export const nyCentral1853: RailScenario = {
  id: NY_CENTRAL_1853,
  name: 'The New York Central',
  region: 'New York',
  startYear: 1853,
  endYear: 1869,
  startingCash: 200_000,
  opening: 'Seven little railroads run from Albany to Buffalo, and the men who own them are talking of joining them into one.',
  cities: [...cities, ...edgeTownsOf('ny-central-1853')],
  edgeLines: edgeLinesOf('ny-central-1853'),
  railroads: lines1853,
  barons,
  consolidations,
  census: 1850,
  bounds: { west: -82.2, east: -70.6, south: 40.3, north: 45.1 },
  sourceNote: 'Routes and mileages follow the lines as they stood in January 1853. Capital and the consolidation premiums are approximate, chosen to show each company\'s size against the others and its share of the new Central stock.',
};
