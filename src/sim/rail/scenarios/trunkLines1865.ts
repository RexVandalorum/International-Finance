import type { Baron, City, Railroad, RailScenario, Segment } from '../types';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// The trunk line wars: New York to Chicago, 1865 to 1880.
// Mileages are close to the period figures. Populations are rounded from the
// 1860 census. Capital is approximate and meant to give each company the right
// size relative to the others, not to match any one annual report.

const M = 1_000_000;

const cities: City[] = [
  { id: 'new-york', name: 'New York', state: 'New York', lat: 40.71, lon: -74.01, population: 1_080_000, port: 'sea', note: 'With Brooklyn and Jersey City. The prize every trunk line fights to reach.', ships: { merchandise: 880, iron: 40, passengers: 2600 }, draws: { grain: 6, livestock: 5, coal: 3 }, water: 'river' },
  { id: 'albany', name: 'Albany', state: 'New York', lat: 42.65, lon: -73.75, population: 62_000, port: 'river', note: 'Where the Hudson meets the Central, and the gateway to Boston and New England. Whoever holds the bridge here holds the through traffic.', ships: { merchandise: 60, passengers: 250 }, draws: { grain: 4, livestock: 3, merchandise: 1.5 }, water: 'canal' },
  { id: 'syracuse', industry: 'salt', name: 'Syracuse', state: 'New York', lat: 43.05, lon: -76.15, population: 28_000, note: 'Salt works and the Erie Canal.', ships: { merchandise: 40, passengers: 120 }, water: 'canal' },
  { id: 'rochester', name: 'Rochester', state: 'New York', lat: 43.16, lon: -77.61, population: 48_000, note: 'Flour mills on the Genesee.', ships: { merchandise: 70, passengers: 180 }, draws: { grain: 1.0 }, water: 'canal' },
  { id: 'buffalo', name: 'Buffalo', state: 'New York', lat: 42.89, lon: -78.88, population: 81_000, port: 'lake', note: 'The lake port where western grain meets the eastern railroads and the canal.', ships: { merchandise: 75, iron: 15, passengers: 300 }, draws: { grain: 0.6, coal: 0.8 }, water: 'lakes' },
  { id: 'binghamton', industry: 'coal', hilly: true, name: 'Binghamton', state: 'New York', lat: 42.1, lon: -75.91, population: 8_000, note: 'Anthracite from the Scranton mines reaches the Erie here.', ships: { coal: 700, passengers: 50 } },
  { id: 'elmira', industry: 'coal', hilly: true, name: 'Elmira', state: 'New York', lat: 42.09, lon: -76.81, population: 9_000, note: 'Coal from Pennsylvania comes north here.', ships: { coal: 500, passengers: 50 } },
  { id: 'hornellsville', hilly: true, name: 'Hornellsville', state: 'New York', lat: 42.33, lon: -77.66, population: 3_000, note: 'An Erie junction town, where the line splits for Buffalo and Dunkirk.', ships: { passengers: 20 } },
  { id: 'dunkirk', name: 'Dunkirk', state: 'New York', lat: 42.48, lon: -79.33, population: 5_000, port: 'lake', note: 'The Erie\'s original lake terminus.', ships: { passengers: 25 }, water: 'lakes' },
  { id: 'erie', name: 'Erie', state: 'Pennsylvania', lat: 42.13, lon: -80.09, population: 9_000, port: 'lake', note: 'Famous for the gauge war of 1853, when townspeople tore up track to keep the break of gauge in town.', ships: { merchandise: 25, iron: 40, passengers: 60 }, draws: { coal: 0.4 }, water: 'lakes' },
  { id: 'cleveland', name: 'Cleveland', state: 'Ohio', lat: 41.5, lon: -81.69, population: 43_000, port: 'lake', note: 'Oil refining is just starting here.', ships: { merchandise: 75, grain: 80, iron: 120, passengers: 200 }, draws: { coal: 0.8 }, water: 'lakes' },
  { id: 'toledo', name: 'Toledo', state: 'Ohio', lat: 41.65, lon: -83.54, population: 14_000, port: 'lake', ships: { grain: 420, passengers: 70 }, west: true, water: 'lakes' },
  { id: 'detroit', name: 'Detroit', state: 'Michigan', lat: 42.33, lon: -83.05, population: 46_000, port: 'lake', note: 'A ferry crosses to Windsor and the Great Western of Canada.', ships: { grain: 160, merchandise: 40, passengers: 180 }, west: true, water: 'lakes' },
  { id: 'chicago', industry: 'stockyards', name: 'Chicago', state: 'Illinois', lat: 41.88, lon: -87.63, population: 112_000, port: 'lake', note: 'The fastest-growing city in the country, and the gateway to western grain and cattle.', ships: { grain: 1400, livestock: 330, merchandise: 90, passengers: 450 }, draws: { coal: 0.6, merchandise: 2 }, west: true, water: 'lakes' },
  { id: 'fort-wayne', name: 'Fort Wayne', state: 'Indiana', lat: 41.08, lon: -85.14, population: 10_000, ships: { grain: 110, livestock: 30, passengers: 50 }, west: true },
  { id: 'philadelphia', name: 'Philadelphia', state: 'Pennsylvania', lat: 39.95, lon: -75.17, population: 565_000, port: 'sea', note: 'Home of the Pennsylvania Railroad and the largest manufacturing city in the country.', ships: { merchandise: 590, iron: 80, passengers: 1500 }, draws: { grain: 2, livestock: 2.5, coal: 2 } },
  { id: 'harrisburg', industry: 'coal', hilly: true, name: 'Harrisburg', state: 'Pennsylvania', lat: 40.27, lon: -76.88, population: 13_000, ships: { coal: 700, merchandise: 15, iron: 110, passengers: 70 } },
  { id: 'pittsburgh', industry: 'iron', hilly: true, name: 'Pittsburgh', state: 'Pennsylvania', lat: 40.44, lon: -80.0, population: 78_000, port: 'river', note: 'With Allegheny. Iron, glass and coal, at the head of the Ohio.', ships: { coal: 900, merchandise: 200, iron: 130, passengers: 300 }, draws: { livestock: 0.4, iron: 0.8 }, water: 'ohio' },
  { id: 'trenton', name: 'Trenton', state: 'New Jersey', lat: 40.22, lon: -74.76, population: 17_000, port: 'river', note: 'The capital of New Jersey at the falls of the Delaware, with Roebling\'s wire-rope works and the potteries.', ships: { merchandise: 40, passengers: 50 } },
  { id: 'wilmington', name: 'Wilmington', state: 'Delaware', lat: 39.74, lon: -75.55, population: 21_000, port: 'sea', note: 'Du Pont powder mills on the Brandywine, and the iron ships and railroad cars of Harlan and Hollingsworth.', ships: { merchandise: 50, passengers: 60 } },
  { id: 'baltimore', name: 'Baltimore', state: 'Maryland', lat: 39.29, lon: -76.61, population: 212_000, port: 'sea', note: 'Home of the Baltimore and Ohio, the oldest railroad in the country.', ships: { merchandise: 240, iron: 35, passengers: 600 }, draws: { grain: 2, livestock: 1.2, coal: 1.5 } },
  { id: 'cumberland', industry: 'coal', hilly: true, name: 'Cumberland', state: 'Maryland', lat: 39.65, lon: -78.76, population: 7_300, note: 'Coal from the Cumberland field goes east from here to Baltimore by the B&O.', ships: { coal: 900, passengers: 30 } },
  { id: 'wheeling', industry: 'coal', hilly: true, name: 'Wheeling', state: 'West Virginia', lat: 40.06, lon: -80.72, population: 14_000, port: 'river', ships: { coal: 350, passengers: 60 }, water: 'ohio' },
  { id: 'columbus', name: 'Columbus', state: 'Ohio', lat: 39.96, lon: -83.0, population: 18_500, ships: { grain: 120, livestock: 20, passengers: 100 }, west: true },
  { id: 'cincinnati', industry: 'stockyards', name: 'Cincinnati', state: 'Ohio', lat: 39.1, lon: -84.51, population: 161_000, port: 'river', note: 'Porkopolis, the meat-packing capital of the West.', ships: { grain: 160, livestock: 140, merchandise: 145, iron: 30, passengers: 500 }, west: true, water: 'ohio' },
  { id: 'indianapolis', name: 'Indianapolis', state: 'Indiana', lat: 39.77, lon: -86.16, population: 18_600, ships: { grain: 170, livestock: 60, passengers: 90 }, west: true },
  { id: 'st-louis', farBank: 'Mississippi River', name: 'St. Louis', state: 'Missouri', lat: 38.63, lon: -90.3, population: 161_000, port: 'river', note: 'The river city that hopes to beat Chicago to the western trade. No bridge crosses the Mississippi yet. The eastern roads end at East St. Louis, and the ferry carries everything over.', ships: { grain: 380, livestock: 110, merchandise: 60, passengers: 450 }, west: true, water: 'ohio' },
  // Small towns no trunk line reaches in 1865, for building to.
  { id: 'titusville', town: true, industry: 'oil', hilly: true, name: 'Titusville', state: 'Pennsylvania', lat: 41.63, lon: -79.67, population: 2_000, note: 'Oil Creek. Drake struck oil here in 1859, and the valley is a forest of derricks. The oil goes out by wagon and barge for want of a railroad.', ships: { merchandise: 220, passengers: 30 }, draws: { coal: 0.3 } },
  { id: 'scranton', town: true, industry: 'coal', hilly: true, name: 'Scranton', state: 'Pennsylvania', lat: 41.41, lon: -75.66, population: 9_200, note: 'Anthracite from the Lackawanna valley, and the Scrantons\' iron works.', ships: { coal: 900, iron: 60, passengers: 40 }, draws: { iron: 0.3 } },
  { id: 'williamsport', town: true, industry: 'lumber', hilly: true, name: 'Williamsport', state: 'Pennsylvania', lat: 41.24, lon: -77.0, population: 5_700, note: 'Sawmills on the West Branch of the Susquehanna, fed by log drives from the hemlock forests.', ships: { merchandise: 90, passengers: 30 } },
  { id: 'youngstown', town: true, industry: 'iron', name: 'Youngstown', state: 'Ohio', lat: 41.1, lon: -80.65, population: 2_800, note: 'Blast furnaces on the Mahoning, burning the local block coal.', ships: { merchandise: 15, coal: 120, iron: 75, passengers: 20 }, draws: { coal: 0.6, iron: 0.8 } },
  { id: 'akron', town: true, name: 'Akron', state: 'Ohio', lat: 41.08, lon: -81.52, population: 3_500, note: 'Mills and potteries on the Ohio and Erie Canal.', ships: { merchandise: 30, grain: 20, passengers: 25 } },
  { id: 'sandusky', town: true, name: 'Sandusky', state: 'Ohio', lat: 41.45, lon: -82.71, population: 8_400, port: 'lake', note: 'A lake port with a good harbor and an eye on the Toledo trade.', ships: { grain: 60, passengers: 30 }, water: 'lakes' },
  { id: 'oswego', town: true, name: 'Oswego', state: 'New York', lat: 43.46, lon: -76.51, population: 16_800, port: 'lake', note: 'Lake Ontario\'s grain port, with its own canal to the Erie.', ships: { merchandise: 30, passengers: 40 }, draws: { grain: 0.5 }, water: 'lakes' },
  { id: 'kalamazoo', town: true, name: 'Kalamazoo', state: 'Michigan', lat: 42.29, lon: -85.59, population: 6_000, ships: { grain: 90, passengers: 30 }, west: true },
  { id: 'lansing', town: true, name: 'Lansing', state: 'Michigan', lat: 42.73, lon: -84.55, population: 3_000, note: 'The new state capital, in the woods.', ships: { grain: 40, passengers: 20 }, west: true },
  { id: 'lafayette', town: true, name: 'Lafayette', state: 'Indiana', lat: 40.42, lon: -86.88, population: 9_400, note: 'On the Wabash and Erie Canal.', ships: { grain: 110, livestock: 20, passengers: 30 }, west: true },
  { id: 'springfield', town: true, name: 'Springfield', state: 'Illinois', lat: 39.8, lon: -89.65, population: 9_300, note: 'Lincoln\'s town, in the corn country.', ships: { grain: 130, livestock: 30, passengers: 40 }, west: true },
  { id: 'peoria', town: true, name: 'Peoria', state: 'Illinois', lat: 40.69, lon: -89.59, population: 14_000, note: 'Distilleries and grain on the Illinois River.', ships: { grain: 160, livestock: 30, passengers: 40 }, west: true },
  // Towns on the map in 1865: some on a line already, most waiting for one.
  { id: 'utica', town: true, name: 'Utica', state: 'New York', lat: 43.1, lon: -75.23, population: 22_500, note: 'Woolen mills and the Mohawk valley dairies.', ships: { merchandise: 40, livestock: 20, passengers: 40 } },
  { id: 'schenectady', town: true, name: 'Schenectady', state: 'New York', lat: 42.81, lon: -73.94, population: 9_600, note: 'Locomotive works and broom-corn on the Mohawk flats.', ships: { merchandise: 30, passengers: 30 } },
  { id: 'poughkeepsie', town: true, name: 'Poughkeepsie', state: 'New York', lat: 41.7, lon: -73.92, population: 14_700, port: 'river', note: 'A Hudson river town of breweries and carriage shops.', ships: { merchandise: 25, passengers: 35 }, water: 'river' },
  { id: 'ithaca', town: true, hilly: true, name: 'Ithaca', state: 'New York', lat: 42.44, lon: -76.5, population: 6_800, note: 'At the head of Cayuga Lake. Ezra Cornell is founding a university here.', ships: { grain: 30, passengers: 20 } },
  { id: 'lockport', town: true, name: 'Lockport', state: 'New York', lat: 43.17, lon: -78.69, population: 13_500, note: 'Flour mills on the Erie Canal locks.', ships: { grain: 40, merchandise: 20, passengers: 25 } },
  { id: 'lancaster', town: true, name: 'Lancaster', state: 'Pennsylvania', lat: 40.04, lon: -76.31, population: 17_600, note: 'The richest farm county in the country.', ships: { grain: 80, livestock: 30, passengers: 35 } },
  { id: 'reading', town: true, industry: 'iron', name: 'Reading', state: 'Pennsylvania', lat: 40.34, lon: -75.93, population: 23_200, note: 'Iron furnaces on the Schuylkill, and the Reading Railroad\'s coal trade.', ships: { merchandise: 25, coal: 200, iron: 130, passengers: 35 }, draws: { coal: 0.5, iron: 0.6 } },
  { id: 'altoona', town: true, industry: 'iron', hilly: true, name: 'Altoona', state: 'Pennsylvania', lat: 40.52, lon: -78.4, population: 3_600, note: 'The Pennsylvania Railroad\'s shops, at the foot of the Horseshoe Curve.', ships: { merchandise: 15, iron: 25, passengers: 20 }, draws: { coal: 0.4, iron: 0.4 } },
  { id: 'johnstown', town: true, industry: 'iron', hilly: true, name: 'Johnstown', state: 'Pennsylvania', lat: 40.33, lon: -78.92, population: 4_200, note: 'The Cambria Iron Works, rolling rails for half the country.', ships: { merchandise: 10, iron: 60, passengers: 15 }, draws: { coal: 0.6, iron: 0.6 } },
  { id: 'meadville', town: true, name: 'Meadville', state: 'Pennsylvania', lat: 41.64, lon: -80.15, population: 3_800, note: 'Close to the oil regions, and filling with oil men.', ships: { grain: 20, passengers: 20 } },
  { id: 'wilkes-barre', town: true, industry: 'coal', hilly: true, name: 'Wilkes-Barre', state: 'Pennsylvania', lat: 41.25, lon: -75.88, population: 4_300, note: 'Anthracite from the Wyoming valley.', ships: { coal: 600, passengers: 20 } },
  { id: 'steubenville', town: true, industry: 'coal', name: 'Steubenville', state: 'Ohio', lat: 40.36, lon: -80.63, population: 6_200, port: 'river', note: 'Coal and woolen mills on the upper Ohio.', ships: { coal: 200, merchandise: 20, passengers: 15 }, water: 'ohio' },
  { id: 'zanesville', town: true, name: 'Zanesville', state: 'Ohio', lat: 39.94, lon: -82.01, population: 9_200, note: 'Potteries and flour mills on the Muskingum.', ships: { merchandise: 30, grain: 40, passengers: 20 } },
  { id: 'dayton', town: true, name: 'Dayton', state: 'Ohio', lat: 39.76, lon: -84.19, population: 20_100, note: 'Car works, paper mills and the Miami canal.', ships: { merchandise: 50, grain: 60, livestock: 20, passengers: 40 }, west: true },
  { id: 'mansfield', town: true, name: 'Mansfield', state: 'Ohio', lat: 40.76, lon: -82.52, population: 4_600, ships: { grain: 50, livestock: 15, passengers: 15 } },
  { id: 'lima', town: true, name: 'Lima', state: 'Ohio', lat: 40.74, lon: -84.1, population: 2_700, ships: { grain: 40, livestock: 10, passengers: 10 }, west: true },
  { id: 'chillicothe', town: true, name: 'Chillicothe', state: 'Ohio', lat: 39.33, lon: -82.98, population: 7_600, note: 'Ohio\'s first capital, in the Scioto corn and hog country.', ships: { grain: 50, livestock: 30, passengers: 15 } },
  { id: 'terre-haute', town: true, industry: 'coal', name: 'Terre Haute', state: 'Indiana', lat: 39.47, lon: -87.41, population: 8_600, note: 'Block coal and distilleries on the Wabash.', ships: { coal: 150, grain: 60, passengers: 20 }, west: true },
  { id: 'evansville', town: true, name: 'Evansville', state: 'Indiana', lat: 37.97, lon: -87.57, population: 11_500, port: 'river', note: 'The Ohio river trade with the South.', ships: { grain: 60, merchandise: 25, passengers: 20 }, west: true, water: 'ohio' },
  { id: 'richmond-in', town: true, name: 'Richmond', state: 'Indiana', lat: 39.83, lon: -84.89, population: 6_600, note: 'A Quaker town on the National Road.', ships: { grain: 50, livestock: 20, passengers: 15 }, west: true },
  { id: 'south-bend', town: true, name: 'South Bend', state: 'Indiana', lat: 41.68, lon: -86.25, population: 3_800, note: 'The Studebaker brothers build wagons here.', ships: { merchandise: 20, grain: 40, passengers: 15 }, west: true },
  { id: 'vincennes', town: true, name: 'Vincennes', state: 'Indiana', lat: 38.68, lon: -87.53, population: 3_900, ships: { grain: 50, livestock: 10, passengers: 10 }, west: true },
  { id: 'joliet', town: true, name: 'Joliet', state: 'Illinois', lat: 41.53, lon: -88.08, population: 7_100, note: 'Limestone quarries and the state prison, on the canal to Chicago.', ships: { merchandise: 30, grain: 30, passengers: 15 }, west: true },
  { id: 'bloomington', town: true, name: 'Bloomington', state: 'Illinois', lat: 40.48, lon: -88.99, population: 7_000, note: 'Corn and cattle on the open prairie.', ships: { grain: 120, livestock: 40, passengers: 15 }, west: true },
  { id: 'galesburg', town: true, name: 'Galesburg', state: 'Illinois', lat: 40.95, lon: -90.37, population: 4_900, ships: { grain: 100, livestock: 30, passengers: 10 }, west: true },
  { id: 'jackson', town: true, name: 'Jackson', state: 'Michigan', lat: 42.25, lon: -84.4, population: 4_800, note: 'The state prison and the Michigan Central\'s shops.', ships: { grain: 40, passengers: 15 }, west: true },
  { id: 'ann-arbor', town: true, name: 'Ann Arbor', state: 'Michigan', lat: 42.28, lon: -83.74, population: 5_100, note: 'The state university.', ships: { grain: 40, passengers: 20 }, west: true },
  { id: 'frederick', town: true, name: 'Frederick', state: 'Maryland', lat: 39.41, lon: -77.41, population: 8_100, note: 'Wheat country on the B&O\'s road west.', ships: { grain: 60, livestock: 15, passengers: 15 } },
  { id: 'hagerstown', town: true, hilly: true, name: 'Hagerstown', state: 'Maryland', lat: 39.64, lon: -77.72, population: 4_100, ships: { grain: 50, livestock: 15, passengers: 10 } },
  { id: 'parkersburg', town: true, industry: 'oil', name: 'Parkersburg', state: 'West Virginia', lat: 39.27, lon: -81.56, population: 2_500, port: 'river', note: 'Oil from Burning Springs, floated down the Little Kanawha.', ships: { merchandise: 80, passengers: 10 }, water: 'ohio' },
  // New England, and the roads into Boston.
  { id: 'boston', name: 'Boston', state: 'Massachusetts', lat: 42.36, lon: -71.06, population: 178_000, port: 'sea', note: 'The money behind half the western roads, and a port that wants the western grain trade for itself.', ships: { merchandise: 650, passengers: 1800 }, draws: { grain: 4, livestock: 3, coal: 1 } },
  { id: 'providence', name: 'Providence', state: 'Rhode Island', lat: 41.82, lon: -71.41, population: 51_000, port: 'sea', note: 'Jewelry, cotton mills and the Sound steamers to New York.', ships: { merchandise: 180, passengers: 250 }, draws: { coal: 1 } },
  { id: 'new-haven', name: 'New Haven', state: 'Connecticut', lat: 41.31, lon: -72.93, population: 39_000, port: 'sea', note: 'Carriage works, clocks and Yale College.', ships: { merchandise: 70, passengers: 120 } },
  { id: 'hartford', name: 'Hartford', state: 'Connecticut', lat: 41.76, lon: -72.68, population: 29_000, note: 'The insurance companies and Colt\'s armory.', ships: { merchandise: 70, passengers: 90 } },
  { id: 'portland', name: 'Portland', state: 'Maine', lat: 43.66, lon: -70.26, population: 26_000, port: 'sea', note: 'Canada\'s winter port. When the St. Lawrence freezes, the Grand Trunk brings the grain here.', ships: { merchandise: 100, passengers: 120 }, draws: { grain: 1.2 } },
  { id: 'worcester', town: true, name: 'Worcester', state: 'Massachusetts', lat: 42.26, lon: -71.8, population: 25_000, note: 'Wire mills and machine shops in the middle of the state.', ships: { merchandise: 80, passengers: 60 } },
  { id: 'springfield-ma', town: true, name: 'Springfield', state: 'Massachusetts', lat: 42.1, lon: -72.59, population: 15_200, note: 'The national armory, and the crossing of the Connecticut.', ships: { merchandise: 50, passengers: 60 } },
  { id: 'pittsfield', town: true, hilly: true, name: 'Pittsfield', state: 'Massachusetts', lat: 42.45, lon: -73.25, population: 8_000, note: 'Woolen and paper mills in the Berkshires.', ships: { merchandise: 30, passengers: 15 } },
  { id: 'lowell', town: true, name: 'Lowell', state: 'Massachusetts', lat: 42.64, lon: -71.32, population: 36_800, note: 'The mill city on the Merrimack, the biggest cotton works in the country.', ships: { merchandise: 140, passengers: 50 }, draws: { coal: 0.5 } },
  { id: 'concord-nh', town: true, name: 'Concord', state: 'New Hampshire', lat: 43.21, lon: -71.54, population: 10_900, note: 'The state capital, where the Concord coaches are built.', ships: { merchandise: 25, passengers: 25 } },
  { id: 'bridgeport', town: true, name: 'Bridgeport', state: 'Connecticut', lat: 41.18, lon: -73.19, population: 13_300, port: 'sea', note: 'Sewing machines, carriages and P. T. Barnum.', ships: { merchandise: 50, passengers: 35 } },
  { id: 'new-london', town: true, name: 'New London', state: 'Connecticut', lat: 41.36, lon: -72.1, population: 10_100, port: 'sea', note: 'A whaling port, where the Thames ferry breaks the shore line.', ships: { merchandise: 20, passengers: 35 } },
  { id: 'burlington-vt', town: true, name: 'Burlington', state: 'Vermont', lat: 44.48, lon: -73.21, population: 7_700, port: 'lake', note: 'Lumber from Canada comes down Lake Champlain to the planing mills here.', ships: { merchandise: 50, passengers: 15 } },
  // Canada.
  { id: 'montreal', name: 'Montreal', state: 'Canada', lat: 45.5, lon: -73.57, population: 90_000, port: 'sea', note: 'Head of ocean navigation on the St. Lawrence, and home of the Grand Trunk.', ships: { merchandise: 260, grain: 120, passengers: 350 }, draws: { grain: 2, coal: 0.6 }, water: 'lakes' },
  { id: 'toronto', name: 'Toronto', state: 'Canada', lat: 43.65, lon: -79.38, population: 45_000, port: 'lake', note: 'The capital of Canada West, and its wholesale and banking town.', ships: { merchandise: 110, grain: 90, passengers: 180 }, water: 'lakes' },
  { id: 'hamilton', town: true, name: 'Hamilton', state: 'Canada', lat: 43.25, lon: -79.87, population: 19_000, port: 'lake', note: 'The Great Western\'s shops, at the head of Lake Ontario.', ships: { merchandise: 50, grain: 50, passengers: 50 }, water: 'lakes' },
  { id: 'london-on', town: true, name: 'London', state: 'Canada', lat: 42.98, lon: -81.25, population: 11_500, note: 'The market town of the western peninsula\'s wheat country.', ships: { grain: 80, passengers: 30 } },
  { id: 'kingston', town: true, name: 'Kingston', state: 'Canada', lat: 44.23, lon: -76.48, population: 13_700, port: 'lake', note: 'The old garrison town where Lake Ontario empties into the St. Lawrence.', ships: { merchandise: 30, passengers: 35 }, water: 'lakes' },
  { id: 'sarnia', town: true, name: 'Sarnia', state: 'Canada', lat: 42.97, lon: -82.4, population: 2_500, port: 'lake', note: 'Grand Trunk cars cross the St. Clair River here by ferry to Port Huron.', ships: { grain: 30, merchandise: 20, passengers: 10 }, water: 'lakes' },
  // Virginia, wrecked by the war.
  { id: 'richmond-va', industry: 'iron', name: 'Richmond', state: 'Virginia', lat: 37.54, lon: -77.44, population: 38_000, port: 'river', note: 'The fallen Confederate capital. Half the business district burned in April. The Tredegar works survived, short of money and orders.', ships: { merchandise: 125, coal: 60, iron: 18, passengers: 150 }, draws: { grain: 0.8 } },
  { id: 'norfolk', town: true, name: 'Norfolk', state: 'Virginia', lat: 36.85, lon: -76.29, population: 14_600, port: 'sea', note: 'A deep harbor on Hampton Roads, with dreams of shipping the western trade.', ships: { merchandise: 50, passengers: 40 }, draws: { grain: 0.4, coal: 0.5 } },
  { id: 'petersburg', town: true, name: 'Petersburg', state: 'Virginia', lat: 37.23, lon: -77.4, population: 18_300, note: 'Tobacco factories and cotton mills, battered by ten months of siege.', ships: { merchandise: 60, passengers: 30 } },
  { id: 'lynchburg', town: true, hilly: true, name: 'Lynchburg', state: 'Virginia', lat: 37.41, lon: -79.14, population: 6_900, note: 'The tobacco market of the Piedmont, on the James.', ships: { merchandise: 60, passengers: 20 } },
  { id: 'charlottesville', town: true, name: 'Charlottesville', state: 'Virginia', lat: 38.03, lon: -78.48, population: 3_000, note: 'Mr. Jefferson\'s university, where the Virginia Central crosses the Orange and Alexandria.', ships: { grain: 30, passengers: 15 } },
  { id: 'staunton', town: true, hilly: true, name: 'Staunton', state: 'Virginia', lat: 38.15, lon: -79.07, population: 4_000, note: 'The Shenandoah Valley\'s wheat and cattle market.', ships: { grain: 50, livestock: 20, passengers: 10 } },
  { id: 'jacksons-river', town: true, hilly: true, name: "Jackson's River", state: 'Virginia', lat: 37.82, lon: -79.82, population: 300, note: 'The Virginia Central\'s railhead at the foot of the Alleghanies, where Clifton Forge will grow. Beyond it the Covington and Ohio is graded part of the way to the Kanawha and then abandoned.', ships: { livestock: 10, passengers: 5 } },
  { id: 'lewisburg', town: true, hilly: true, name: 'Lewisburg', state: 'West Virginia', lat: 37.8, lon: -80.45, population: 900, note: 'The Greenbrier County seat on the old James River and Kanawha turnpike, halfway from Staunton to the Kanawha salt works. White Sulphur Springs is nine miles east.', ships: { livestock: 15, grain: 10, passengers: 5 } },
  { id: 'fredericksburg', town: true, name: 'Fredericksburg', state: 'Virginia', lat: 38.3, lon: -77.46, population: 5_000, note: 'Shelled to ruins in the war, on the Rappahannock.', ships: { grain: 30, passengers: 15 } },
  { id: 'alexandria', name: 'Washington, D.C.', state: 'District of Columbia', lat: 38.89, lon: -77.03, population: 109_000, port: 'river', note: 'The capital, with Georgetown and Alexandria across the Potomac. It makes little but laws, and every railroad president has business there. The B&O\'s Washington branch is the only line in from the north.', ships: { merchandise: 70, passengers: 420 } },
  // West Virginia and Kentucky.
  { id: 'grafton', town: true, hilly: true, name: 'Grafton', state: 'West Virginia', lat: 39.34, lon: -80.02, population: 1_500, note: 'The B&O junction where the Parkersburg branch leaves the main line to Wheeling.', ships: { coal: 80, passengers: 10 } },
  { id: 'charleston-wv', town: true, industry: 'salt', hilly: true, name: 'Charleston', state: 'West Virginia', lat: 38.35, lon: -81.63, population: 1_500, port: 'river', note: 'The Kanawha salt works, on top of the richest coal in the country. No railroad yet.', ships: { coal: 120, merchandise: 30, passengers: 10 } },
  { id: 'louisville', farBank: 'Ohio River', name: 'Louisville', state: 'Kentucky', lat: 38.225, lon: -85.77, population: 68_000, port: 'river', note: 'At the Falls of the Ohio, with tobacco, whiskey and pork, and the gateway to the South.', ships: { merchandise: 180, livestock: 70, grain: 80, passengers: 250 }, draws: { coal: 0.6 }, west: true, water: 'ohio' },
  { id: 'lexington-ky', town: true, name: 'Lexington', state: 'Kentucky', lat: 38.05, lon: -84.5, population: 9_500, note: 'Horses, hemp and the Bluegrass.', ships: { livestock: 50, grain: 50, passengers: 25 }, west: true },
  // Wisconsin and western Michigan.
  { id: 'milwaukee', name: 'Milwaukee', state: 'Wisconsin', lat: 43.04, lon: -87.91, population: 45_000, port: 'lake', note: 'The greatest wheat port in the world, they say in Milwaukee, and they may be right.', ships: { grain: 700, merchandise: 60, passengers: 140 }, draws: { coal: 0.4 }, west: true, water: 'lakes' },
  { id: 'madison', town: true, name: 'Madison', state: 'Wisconsin', lat: 43.07, lon: -89.4, population: 6_600, note: 'The state capital, between the lakes.', ships: { grain: 80, livestock: 15, passengers: 20 }, west: true },
  { id: 'grand-rapids', town: true, industry: 'lumber', name: 'Grand Rapids', state: 'Michigan', lat: 42.96, lon: -85.67, population: 8_100, note: 'Sawmills and furniture factories on the Grand River.', ships: { merchandise: 60, passengers: 20 }, west: true },
  { id: 'grand-haven', town: true, industry: 'lumber', name: 'Grand Haven', state: 'Michigan', lat: 43.06, lon: -86.23, population: 2_300, port: 'lake', note: 'Sawmills at the mouth of the Grand, where the Detroit and Milwaukee ends at the lake. Its steamers cross to Milwaukee every night, eighty miles of open water.', ships: { merchandise: 30, passengers: 20 }, west: true, water: 'lakes' },
  // Villages of the old map grown big enough to build to: Troy, and the hill country, Indiana, Illinois and Canada West.
  { id: 'troy', town: true, industry: 'iron', name: 'Troy', state: 'New York', lat: 42.73, lon: -73.69, population: 39_200, port: 'river', note: 'The collar city at the head of the Hudson tide, across from the Erie and Champlain canals. The Burden works make horseshoes by the million, and the first Bessemer steel in America is blown here this year.', ships: { merchandise: 60, iron: 40, passengers: 120 }, draws: { coal: 0.5, iron: 0.4 }, water: 'canal' },
  { id: 'pottsville', town: true, industry: 'coal', hilly: true, name: 'Pottsville', state: 'Pennsylvania', lat: 40.69, lon: -76.2, population: 9_400, note: 'The capital of the Schuylkill anthracite field. The Reading carries its coal down the valley to Philadelphia.', ships: { coal: 800, passengers: 25 } },
  { id: 'mauch-chunk', town: true, industry: 'coal', hilly: true, name: 'Mauch Chunk', state: 'Pennsylvania', lat: 40.86, lon: -75.74, population: 2_700, note: 'The Lehigh Coal and Navigation company\'s town in the gorge of the Lehigh. Coal comes down from Summit Hill on the switchback.', ships: { coal: 500, passengers: 10 } },
  { id: 'connellsville', town: true, industry: 'coal', hilly: true, name: 'Connellsville', state: 'Pennsylvania', lat: 40.02, lon: -79.59, population: 1_300, note: 'Beehive coke ovens on the Youghiogheny, burning the best coking coal in the country for the Pittsburgh furnaces.', ships: { coal: 150, passengers: 10 } },
  { id: 'martinsburg', town: true, hilly: true, name: 'Martinsburg', state: 'West Virginia', lat: 39.46, lon: -77.96, population: 3_400, note: 'The B&O\'s shops in the Shenandoah valley, burned by Jackson\'s men in the war and rebuilt.', ships: { grain: 30, passengers: 15 } },
  { id: 'ironton', town: true, industry: 'iron', hilly: true, name: 'Ironton', state: 'Ohio', lat: 38.54, lon: -82.68, population: 3_700, port: 'river', note: 'The Hanging Rock iron furnaces, smelting charcoal iron in the hills along the Ohio.', ships: { merchandise: 15, iron: 55, passengers: 10 }, draws: { coal: 0.4 }, water: 'ohio' },
  { id: 'madison-in', town: true, hilly: true, name: 'Madison', state: 'Indiana', lat: 38.74, lon: -85.38, population: 8_100, port: 'river', note: 'Pork packers on the Ohio. The Madison and Indianapolis climbs out of town up the steepest incline on any railroad in the country.', ships: { livestock: 40, grain: 30, passengers: 15 }, west: true, water: 'ohio' },
  { id: 'logansport', town: true, name: 'Logansport', state: 'Indiana', lat: 40.75, lon: -86.36, population: 4_300, note: 'Where the Eel River meets the Wabash and the canal, and the Toledo, Wabash and Western crosses the roads to Chicago.', ships: { grain: 70, livestock: 20, passengers: 15 }, west: true },
  { id: 'michigan-city', town: true, name: 'Michigan City', state: 'Indiana', lat: 41.71, lon: -86.9, population: 3_300, port: 'lake', note: 'Indiana\'s one harbor on the lake, where the Michigan Central meets the road up from New Albany. The dunes blow sand into the streets.', ships: { grain: 40, passengers: 15 }, west: true, water: 'lakes' },
  { id: 'alton', town: true, name: 'Alton', state: 'Illinois', lat: 38.89, lon: -90.18, population: 6_300, port: 'river', note: 'The river town above St. Louis where the Chicago and Alton meets the steamboats. Lovejoy was killed here defending his press.', ships: { grain: 60, passengers: 20 }, west: true, water: 'ohio' },
  { id: 'east-st-louis', town: true, name: 'East St. Louis', state: 'Illinois', lat: 38.62, lon: -90.15, population: 2_000, port: 'river', note: 'Illinoistown, on the bottoms across from St. Louis, where the eastern roads end. The Wiggins Ferry Company has the monopoly of carrying their cars and passengers over the river, and means to keep it.', ships: { merchandise: 40, livestock: 20, passengers: 20 }, west: true, water: 'ohio' },
  { id: 'rockford', town: true, name: 'Rockford', state: 'Illinois', lat: 42.27, lon: -89.09, population: 7_000, note: 'Reapers and flour mills on the Rock River, on the Galena road west from Chicago.', ships: { grain: 80, merchandise: 20, passengers: 20 }, west: true },
  { id: 'aurora-il', town: true, name: 'Aurora', state: 'Illinois', lat: 41.76, lon: -88.32, population: 6_000, note: 'The Burlington\'s shops on the Fox River.', ships: { grain: 50, passengers: 15 }, west: true },
  { id: 'rock-island', town: true, name: 'Rock Island', state: 'Illinois', lat: 41.51, lon: -90.58, population: 5_100, port: 'river', note: 'The Rock Island road crossed the Mississippi here in 1856 by the first bridge over the river, and the steamboat men went to law to have it torn down.', ships: { grain: 70, passengers: 15 }, west: true, water: 'ohio' },
  { id: 'decatur-il', town: true, name: 'Decatur', state: 'Illinois', lat: 39.84, lon: -88.95, population: 3_800, note: 'Where the Illinois Central crosses the Great Western on the Sangamon prairie.', ships: { grain: 90, livestock: 25, passengers: 10 }, west: true },
  { id: 'ottawa', town: true, industry: 'lumber', name: 'Ottawa', state: 'Canada', lat: 45.42, lon: -75.7, population: 14_700, note: 'The lumber town on the Ottawa River that the Queen chose for the capital. The Parliament buildings are going up on the hill, and the mills at the Chaudière cut more pine than any in the world.', ships: { merchandise: 120, passengers: 30 } },
  { id: 'st-catharines', town: true, name: 'St. Catharines', state: 'Canada', lat: 43.16, lon: -79.24, population: 6_300, port: 'lake', note: 'Shipyards and mills on the Welland Canal, which carries the upper lakes\' grain round Niagara.', ships: { grain: 40, passengers: 20 }, water: 'lakes' },
  { id: 'brantford', town: true, name: 'Brantford', state: 'Canada', lat: 43.14, lon: -80.26, population: 6_300, note: 'Stove foundries and plow works on the Grand River, on the Buffalo and Lake Huron.', ships: { merchandise: 30, grain: 40, passengers: 15 } },
  { id: 'guelph', town: true, name: 'Guelph', state: 'Canada', lat: 43.55, lon: -80.25, population: 5_100, note: 'A Grand Trunk town in the best wheat country in Canada West.', ships: { grain: 50, passengers: 15 } },
];

const barons: Baron[] = [
  { id: 'vanderbilt', leaves: 1877, leavesMonth: 1, heir: 'wh-vanderbilt', leavesText: 'Cornelius Vanderbilt dies at 82, the richest man in America. His son William takes over the New York Central lines.', aims: { aggression: 0.8, raiding: 0.9, building: 0.1, pooling: 0.5, targets: ['ny-central', 'buffalo-state-line', 'cpa', 'cleveland-toledo', 'michigan-southern', 'michigan-central'], summary: 'Wants one company from New York to Chicago, and will buy it a road at a time. Answers a rate cut with a deeper one.' }, cash: 12_000_000, name: 'Cornelius Vanderbilt', born: 1794, color: '#1747a6', blurb: 'The Commodore. Made his fortune in steamboats and is now buying railroads. Holds the Hudson River and the Harlem, and wants the Central.' },
  { id: 'richmond', aims: { aggression: 0.3, raiding: 0, building: 0, pooling: 0.7, summary: 'Holds the Central together and keeps its traffic flowing to the Hudson boats.' }, leaves: 1866, leavesMonth: 8, leavesText: 'Dean Richmond dies at Samuel Tilden\'s house in New York. The Central\'s directors are left without a leader.', cash: 1_500_000, name: 'Dean Richmond', born: 1804, color: '#2f8fd8', blurb: 'President of the New York Central and the leader of its Buffalo and Albany directors. In poor health.' },
  { id: 'drew', leaves: 1876, leavesMonth: 3, leavesText: 'Daniel Drew files for bankruptcy. His speculations have finally caught up with him.', broke: { spared: 'Daniel Drew meets his notes in full. The Street had him down as a bankrupt this month, and the old drover is seen counting his change at the Exchange as usual.', dies: 1879, month: 9, text: 'Daniel Drew dies in New York at 82. He leaves money to his seminary, and a great many stories.' }, aims: { aggression: 0.5, raiding: 0.1, building: 0, pooling: 0.4, summary: 'Runs the Erie for his own speculations. Cares more about its share price than its trains.' }, cash: 3_000_000, name: 'Daniel Drew', born: 1797, color: '#8c1d4a', blurb: 'A former cattle drover who treats the Erie as his private trading account. The most feared bear on Wall Street.' },
  { id: 'thomson', leaves: 1874, leavesMonth: 5, heir: 'scott', leavesText: 'J. Edgar Thomson dies in Philadelphia. Tom Scott becomes president of the Pennsylvania.', aims: { aggression: 0.4, raiding: 0.6, building: 0.8, pooling: 0.7, targets: ['fort-wayne', 'cleveland-pittsburgh', 'columbus-indianapolis', 'camden-amboy'], plans: [['pennsylvania', 'pittsburgh', 'columbus'], ['pennsylvania', 'pittsburgh', 'wheeling']], summary: 'Means to carry the Pennsylvania to Chicago and St. Louis on lines it owns or leases, and to reach New York.' }, cash: 5_000_000, name: 'J. Edgar Thomson', born: 1808, color: '#21862f', blurb: 'President of the Pennsylvania Railroad, an engineer who builds a well-run line. His vice president Tom Scott does the politics.' },
  { id: 'garrett', aims: { aggression: 0.6, raiding: 0.5, building: 0.8, pooling: 0.3, targets: ['central-ohio', 'columbus-indianapolis'], plans: [['baltimore-ohio', 'cumberland', 'pittsburgh'], ['central-ohio', 'columbus', 'fort-wayne'], ['central-ohio', 'fort-wayne', 'chicago']], summary: 'Pushes the B&O west to Chicago and into Pittsburgh, and fights anyone who cuts into Baltimore\'s trade.' }, cash: 3_000_000, name: 'John W. Garrett', born: 1820, color: '#d08a00', blurb: 'President of the Baltimore and Ohio. Kept it running for the Union through the war and means to push it west.' },
  { id: 'lockwood', leaves: 1869, leavesMonth: 10, leavesText: 'LeGrand Lockwood is ruined in the gold panic and has to give up his railroad stocks.', broke: { spared: 'LeGrand Lockwood comes through the gold panic with his doors open. Half the houses on Broad Street did not.', dies: 1872, month: 2, text: 'LeGrand Lockwood dies in New York at 51, of pneumonia. His railroad stocks go to the sitting board.' }, aims: { aggression: 0.3, raiding: 0.1, building: 0, pooling: 0.6, summary: 'Holds the Michigan Southern on borrowed money and needs its dividends.' }, cash: 2_000_000, name: 'LeGrand Lockwood', born: 1820, color: '#7a3db0', blurb: 'A Wall Street banker with the controlling interest in the Michigan Southern. Lives large and borrows heavily.' },
  { id: 'forbes', aims: { aggression: 0.2, raiding: 0.2, building: 0.3, pooling: 0.9, plans: [['michigan-central', 'detroit', 'toledo']], summary: 'Runs the Michigan Central carefully and would rather pool than fight.' }, cash: 3_000_000, name: 'John Murray Forbes', born: 1813, color: '#0b8f8a', blurb: 'A Boston merchant who backs the Michigan Central with careful New England money.' },
  { id: 'gould', aims: { aggression: 0.9, raiding: 0.8, building: 0.4, pooling: 0.2, targets: ['erie', 'ohio-mississippi', 'cleveland-toledo'], plans: [['erie', 'dunkirk', 'cleveland']], summary: 'Takes the Erie and uses it to make war on everyone else. Breaks pools when it suits him.' }, takesOver: { railroad: 'erie', from: 'drew', year: 1868, month: 10, text: 'Jay Gould and James Fisk take the Erie from Daniel Drew, who is squeezed out of the stock he used to run.' }, cash: 500_000, name: 'Jay Gould', born: 1836, arrives: 1867, color: '#232323', blurb: 'A young speculator who will join the Erie board. Quiet, patient and ruthless.' },
  { id: 'fisk', leaves: 1872, leavesMonth: 1, heir: 'gould', leavesText: 'James Fisk is shot dead by Edward Stokes on the stairs of the Grand Central Hotel, over the actress Josie Mansfield.', aims: { aggression: 0.5, raiding: 0, building: 0, pooling: 0.2, summary: 'Gould\'s partner and showman. Works the press and the Erie\'s opera house offices.' }, cash: 300_000, name: 'James Fisk', born: 1835, arrives: 1867, color: '#232323', blurb: 'Jubilee Jim, a showman and stock operator who will join Gould on the Erie.' },
  { id: 'scott', heirOf: 'thomson', arrives: 1874, cash: 1_000_000, name: 'Thomas A. Scott', born: 1823, color: '#21862f', blurb: 'The Pennsylvania\'s political fixer, now its president. Overreaches with the Texas and Pacific.', aims: { aggression: 0.6, raiding: 0.6, building: 0.6, pooling: 0.6, targets: ['fort-wayne', 'cleveland-pittsburgh', 'columbus-indianapolis'], plans: [['pennsylvania', 'pittsburgh', 'wheeling']], summary: 'Carries on Thomson\'s plans with more politics and less caution.' } },
  { id: 'wh-vanderbilt', heirOf: 'vanderbilt', arrives: 1877, cash: 2_000_000, name: 'William H. Vanderbilt', born: 1821, color: '#1747a6', blurb: 'The Commodore\'s son, long thought a dullard, who turns out to run railroads well.', aims: { aggression: 0.5, raiding: 0.6, building: 0.2, pooling: 0.8, targets: ['michigan-central', 'cleveland-toledo', 'michigan-southern'], summary: 'Holds his father\'s empire together and prefers pools to wars.' } },
];

const lines1865: Railroad[] = [
  {
    id: 'hudson-river', name: 'Hudson River Railroad', short: 'Hudson River', gauge: 'standard', chartered: 1846,
    control: 'Cornelius Vanderbilt, president since 1864', baron: 'vanderbilt', stock: 7.0 * M, bonds: 6.4 * M, insiders: 0.38, condition: 0.75,
    segments: [{ from: 'new-york', to: 'albany', miles: 144, double: true, via: [[-73.93, 41.0], [-73.92, 41.29], [-73.95, 41.55], [-73.79, 42.25], [-73.74, 42.5]] }],
    blurb: 'Runs up the east bank of the Hudson. Its only rival for winter traffic is the Harlem, since the river freezes.',
  },
  {
    id: 'harlem', name: 'New York and Harlem Railroad', short: 'Harlem', gauge: 'standard', chartered: 1831,
    control: 'Cornelius Vanderbilt, after cornering its stock in 1863 and 1864', baron: 'vanderbilt', stock: 6.0 * M, bonds: 5.5 * M, insiders: 0.45, condition: 0.65,
    segments: [{ from: 'new-york', to: 'albany', miles: 153, via: [[-73.76, 41.03], [-73.71, 41.2], [-73.62, 41.4], [-73.6, 41.56], [-73.58, 41.74], [-73.51, 41.95], [-73.6, 42.36]] }],
    blurb: 'Runs inland from New York to meet the Albany roads. Owns the only rail entrance to Manhattan below the Harlem River.',
  },
  {
    id: 'ny-central', name: 'New York Central Railroad', short: 'NY Central', gauge: 'standard', chartered: 1853,
    control: 'Dean Richmond and the Buffalo and Albany directors', baron: 'richmond', stock: 24.6 * M, bonds: 14.5 * M, insiders: 0.14, condition: 0.75, costFactor: 0.95, localFactor: 2,
    segments: [
      { from: 'albany', to: 'syracuse', miles: 148, double: true, via: [[-74.19, 42.94], [-74.86, 43.04], [-75.46, 43.21]] },
      { from: 'syracuse', to: 'rochester', miles: 81, double: true, via: [[-76.99, 43.06], [-77.23, 43.06]] },
      { from: 'rochester', to: 'buffalo', miles: 69, double: true, via: [[-78.19, 43.0]] },
    ],
    blurb: 'Ten small roads joined in 1853 into the water-level route across New York. Hands its eastbound freight to Hudson steamboats in summer and to Vanderbilt\'s lines in winter.',
  },
  {
    id: 'erie', name: 'Erie Railway', short: 'Erie', gauge: 'broad', chartered: 1832,
    control: 'A board led by Robert Berdell, with Daniel Drew as treasurer and chief speculator', baron: 'drew', stock: 24.9 * M, bonds: 19.8 * M, insiders: 0.1, condition: 0.5, costFactor: 1.2, localFactor: 1.5,
    segments: [
      { from: 'new-york', to: 'binghamton', miles: 215, via: [[-74.17, 40.92], [-74.15, 41.12], [-74.42, 41.45], [-74.69, 41.37], [-75.06, 41.61], [-75.28, 41.95], [-75.42, 42.06], [-75.6, 41.94]] },
      { from: 'binghamton', to: 'elmira', miles: 57, via: [[-76.26, 42.1], [-76.54, 42.0]] },
      { from: 'elmira', to: 'hornellsville', miles: 59, via: [[-77.05, 42.14], [-77.3, 42.1]] },
      { from: 'hornellsville', to: 'buffalo', miles: 91, via: [[-78.04, 42.56], [-78.28, 42.86]] },
      { from: 'hornellsville', to: 'dunkirk', miles: 128, via: [[-77.95, 42.12], [-78.43, 42.08], [-78.72, 42.16], [-79.1, 42.36]] },
    ],
    blurb: 'Built to a six-foot gauge so no other road could use its cars. Steep, poorly kept and heavily watered, but the shortest line from New York to the lakes.',
  },
  {
    id: 'buffalo-state-line', name: 'Buffalo and State Line Railroad', short: 'Buffalo & State Line', gauge: 'standard', chartered: 1849,
    control: 'A board friendly to the New York Central', stock: 4.0 * M, bonds: 1.8 * M, insiders: 0.12,
    segments: [
      { from: 'buffalo', to: 'dunkirk', miles: 40, via: [[-79.03, 42.73], [-79.17, 42.55]] },
      { from: 'dunkirk', to: 'erie', miles: 48, via: [[-79.58, 42.32], [-79.83, 42.22]] },
    ],
    blurb: 'With the Erie and North East, the first link along the south shore of Lake Erie, joining Buffalo to the Ohio lines.',
  },
  {
    id: 'cpa', name: 'Cleveland, Painesville and Ashtabula Railroad', short: 'Cleveland & Erie', gauge: 'standard', chartered: 1848,
    control: 'Cleveland directors', stock: 5.0 * M, bonds: 1.5 * M, insiders: 0.12,
    segments: [{ from: 'erie', to: 'cleveland', miles: 95, via: [[-80.31, 42.03], [-80.79, 41.87], [-81.25, 41.72]] }],
    blurb: 'A short, rich lake shore road that pays large dividends on the through traffic it carries.',
  },
  {
    id: 'cleveland-toledo', name: 'Cleveland and Toledo Railroad', short: 'Cleveland & Toledo', gauge: 'standard', chartered: 1853,
    control: 'Cleveland and New York shareholders', stock: 5.0 * M, bonds: 2.5 * M, insiders: 0.1,
    segments: [{ from: 'cleveland', to: 'toledo', miles: 113, via: [[-82.11, 41.37], [-82.55, 41.39], [-82.94, 41.51]] }],
    blurb: 'Carries the lake shore route on from Cleveland to Toledo.',
  },
  {
    id: 'michigan-southern', name: 'Michigan Southern and Northern Indiana Railroad', short: 'Michigan Southern', gauge: 'standard', chartered: 1855,
    control: 'LeGrand Lockwood holds the controlling interest', baron: 'lockwood', stock: 9.0 * M, bonds: 9.5 * M, insiders: 0.25, condition: 0.65,
    segments: [
      { from: 'toledo', to: 'chicago', miles: 243, via: [[-84.04, 41.9], [-84.63, 41.92], [-85.0, 41.94], [-85.64, 41.8], [-85.98, 41.68], [-86.72, 41.61], [-87.3, 41.6]] },
      { from: 'toledo', to: 'detroit', miles: 62, via: [[-83.4, 41.92]] },
    ],
    blurb: 'The last link of the lake shore route into Chicago. Leases the Detroit, Monroe and Toledo.',
  },
  {
    id: 'michigan-central', name: 'Michigan Central Railroad', short: 'Michigan Central', gauge: 'standard', chartered: 1846,
    control: 'Boston investors led by John Murray Forbes', baron: 'forbes', stock: 8.5 * M, bonds: 6.0 * M, insiders: 0.28, condition: 0.75,
    segments: [{ from: 'detroit', to: 'chicago', miles: 284, via: [[-83.61, 42.24], [-84.96, 42.27], [-85.18, 42.32], [-86.25, 41.83], [-86.9, 41.71], [-87.3, 41.62]] }],
    blurb: 'Bought from the state of Michigan in 1846 and run on conservative Boston lines. Meets the Great Western of Canada at Detroit.',
  },
  {
    id: 'great-western-canada', name: 'Great Western Railway of Canada', short: 'Great Western', gauge: 'provincial', chartered: 1845,
    control: 'British shareholders, through a board in London', stock: 20.0 * M, bonds: 8.0 * M, insiders: 0.15, condition: 0.6,
    segments: [
      { from: 'buffalo', to: 'hamilton', miles: 50, via: [[-79.06, 43.11], [-79.5, 43.2]] },
      { from: 'hamilton', to: 'london-on', miles: 76, via: [[-80.26, 43.14], [-80.75, 43.13]] },
      { from: 'london-on', to: 'detroit', miles: 110, via: [[-81.7, 42.75], [-82.18, 42.4], [-83.0, 42.31]] },
      { from: 'hamilton', to: 'toronto', miles: 39 },
    ],
    blurb: 'A short cut across Canada West from the Niagara bridge to Windsor, on the five-and-a-half-foot Canadian gauge, with a branch to Toronto.',
  },
  {
    id: 'pennsylvania', name: 'Pennsylvania Railroad', short: 'Pennsylvania', gauge: 'standard', chartered: 1846,
    control: 'J. Edgar Thomson, president, with Tom Scott as vice president', baron: 'thomson', stock: 26.0 * M, bonds: 18.0 * M, insiders: 0.18, condition: 0.85, costFactor: 0.9,
    segments: [
      { from: 'philadelphia', to: 'harrisburg', miles: 105, double: true },
      { from: 'harrisburg', to: 'pittsburgh', miles: 249, double: true, via: [[-77.03, 40.4], [-77.57, 40.6], [-78.01, 40.48], [-78.24, 40.67], [-79.38, 40.32], [-79.54, 40.3]] },
    ],
    blurb: 'Crosses the Alleghenies by the Horseshoe Curve. The best-engineered and best-managed road in the country.',
  },
  {
    id: 'fort-wayne', name: 'Pittsburgh, Fort Wayne and Chicago Railway', short: 'Fort Wayne', gauge: 'standard', chartered: 1856,
    control: 'George W. Cass and a board of New York and Pittsburgh men', stock: 11.5 * M, bonds: 15.0 * M, insiders: 0.1, condition: 0.65,
    segments: [
      { from: 'pittsburgh', to: 'fort-wayne', miles: 320, via: [[-80.29, 40.71], [-81.1, 40.92], [-81.38, 40.8], [-81.94, 40.8], [-82.74, 40.79], [-82.98, 40.81], [-83.28, 40.83], [-84.58, 40.87]] },
      { from: 'fort-wayne', to: 'chicago', miles: 148, via: [[-85.85, 41.24], [-86.31, 41.34], [-87.06, 41.47], [-87.4, 41.6]] },
    ],
    blurb: 'Carries the Pennsylvania\'s traffic on to Chicago. Reorganized after its 1859 bankruptcy and heavily bonded.',
  },
  {
    id: 'baltimore-ohio', name: 'Baltimore and Ohio Railroad', short: 'B&O', gauge: 'standard', chartered: 1827,
    control: 'John W. Garrett, president, with the city of Baltimore and the state of Maryland as large shareholders', baron: 'garrett', stock: 14.0 * M, bonds: 10.0 * M, insiders: 0.4, condition: 0.55,
    segments: [
      { from: 'baltimore', to: 'cumberland', miles: 178, via: [[-76.8, 39.27], [-77.2, 39.34], [-77.54, 39.27], [-77.74, 39.32], [-77.96, 39.46], [-78.46, 39.53]] },
      { from: 'cumberland', to: 'grafton', miles: 101, via: [[-79.2, 39.45], [-79.65, 39.4]] },
      { from: 'grafton', to: 'wheeling', miles: 100, via: [[-80.15, 39.6], [-80.5, 39.85]] },
      { from: 'grafton', to: 'parkersburg', miles: 104, via: [[-80.34, 39.28], [-80.9, 39.25]] },
      { from: 'baltimore', to: 'alexandria', miles: 40, via: [[-76.72, 39.22]] },
    ],
    blurb: 'The first common carrier railroad in America. Fought over all through the war and now rebuilding its bridges.',
  },
  {
    id: 'central-ohio', name: 'Central Ohio Railroad', short: 'Central Ohio', gauge: 'standard', chartered: 1847,
    control: 'An Ohio board, much in debt and courted by the B&O', stock: 2.6 * M, bonds: 2.9 * M, insiders: 0.1, condition: 0.55,
    segments: [{ from: 'wheeling', to: 'columbus', miles: 137, via: [[-80.75, 40.02], [-81.59, 40.03], [-82.4, 40.06]] }],
    blurb: 'Carries the B&O\'s traffic from the Ohio River to Columbus. Too weak to stand alone for long.',
  },
  {
    id: 'northern-central', name: 'Northern Central Railway', short: 'Northern Central', gauge: 'standard', chartered: 1854,
    control: 'Pennsylvania Railroad interests, with Simon Cameron on the board', baron: 'thomson', stock: 5.0 * M, bonds: 5.5 * M, insiders: 0.35,
    segments: [
      { from: 'baltimore', to: 'harrisburg', miles: 85, via: [[-76.64, 39.6], [-76.73, 39.96]] },
      { from: 'harrisburg', to: 'elmira', miles: 180, via: [[-76.79, 40.86], [-76.84, 41.6], [-76.79, 41.79]] },
    ],
    blurb: 'Brings Pennsylvania coal north to Elmira and gives the Pennsylvania a back door into Baltimore.',
  },
  {
    id: 'camden-amboy', name: 'Camden and Amboy Railroad', short: 'Camden & Amboy', gauge: 'standard', chartered: 1830,
    control: 'The Stevens family, under a monopoly granted by New Jersey', stock: 11.0 * M, bonds: 10.0 * M, insiders: 0.3, condition: 0.75, rateIndex: 1.15,
    segments: [
      { from: 'philadelphia', to: 'trenton', miles: 30, double: true },
      { from: 'trenton', to: 'new-york', miles: 60, double: true, via: [[-74.45, 40.49], [-74.17, 40.73]] },
    ],
    blurb: 'Holds a legal monopoly of rail traffic across New Jersey between New York and Philadelphia, and charges for it.',
  },
  {
    id: 'pwb', name: 'Philadelphia, Wilmington and Baltimore Railroad', short: 'Phila. & Baltimore', gauge: 'standard', chartered: 1836,
    control: 'Boston and Philadelphia shareholders', stock: 7.5 * M, bonds: 2.0 * M, insiders: 0.12, condition: 0.75,
    segments: [
      { from: 'philadelphia', to: 'wilmington', miles: 27, double: true },
      { from: 'wilmington', to: 'baltimore', miles: 71, double: true, via: [[-75.83, 39.61], [-76.09, 39.55]] },
    ],
    blurb: 'The link between the North and Washington, busy and profitable after carrying the armies through the war.',
  },
  {
    id: 'cleveland-pittsburgh', name: 'Cleveland and Pittsburgh Railroad', short: 'Cleveland & Pitts.', gauge: 'standard', chartered: 1836,
    control: 'Cleveland and Pittsburgh directors', stock: 5.5 * M, bonds: 4.0 * M, insiders: 0.1,
    segments: [{ from: 'cleveland', to: 'pittsburgh', miles: 150, via: [[-81.44, 41.24], [-81.24, 41.16], [-81.1, 40.92], [-80.65, 40.6], [-80.29, 40.71]] }],
    blurb: 'Brings lake ore and grain to Pittsburgh, and coal back to the lake.',
  },
  {
    id: 'ccc', name: 'Cleveland, Columbus and Cincinnati Railroad', short: 'Cleveland & Columbus', gauge: 'standard', chartered: 1845,
    control: 'Cleveland directors', stock: 5.0 * M, bonds: 0.8 * M, insiders: 0.12,
    segments: [{ from: 'cleveland', to: 'columbus', miles: 138, via: [[-82.22, 41.17], [-82.66, 40.88], [-82.74, 40.79], [-83.07, 40.3]] }],
    blurb: 'A cheaply built, lightly bonded road that pays a steady dividend.',
  },
  {
    id: 'little-miami', name: 'Little Miami Railroad', short: 'Little Miami', gauge: 'standard', chartered: 1836,
    control: 'Cincinnati directors', stock: 3.6 * M, bonds: 1.4 * M, insiders: 0.12,
    segments: [{ from: 'columbus', to: 'cincinnati', miles: 120, via: [[-83.45, 39.89], [-83.93, 39.68], [-84.13, 39.35], [-84.26, 39.27]] }],
    blurb: 'Joins Cincinnati to Columbus with the Columbus and Xenia.',
  },
  {
    id: 'columbus-indianapolis', name: 'Columbus and Indianapolis Central Railway', short: 'Columbus & Indianapolis', gauge: 'standard', chartered: 1864,
    control: 'A local board', stock: 4.5 * M, bonds: 5.0 * M, insiders: 0.08, condition: 0.6,
    segments: [{ from: 'columbus', to: 'indianapolis', miles: 188, via: [[-83.75, 40.11], [-84.24, 40.14], [-84.43, 40.13], [-85.17, 39.81], [-85.53, 39.8]] }],
    blurb: 'A new combination of Ohio and Indiana lines heading west from Columbus.',
  },
  {
    id: 'indianapolis-cincinnati', name: 'Indianapolis and Cincinnati Railroad', short: 'Indianapolis & Cincinnati', gauge: 'standard', chartered: 1853,
    control: 'A local board', stock: 1.9 * M, bonds: 2.0 * M, insiders: 0.1,
    segments: [{ from: 'cincinnati', to: 'indianapolis', miles: 110, via: [[-84.85, 39.09], [-85.48, 39.34], [-85.78, 39.52]] }],
    blurb: 'Joins Cincinnati to the Indiana capital.',
  },
  {
    id: 'terre-haute-alton', name: 'Terre Haute, Alton and St. Louis Railroad', short: 'Terre Haute & St. Louis', gauge: 'standard', chartered: 1854,
    control: 'A board of eastern bondholders', stock: 4.0 * M, bonds: 6.0 * M, insiders: 0.08,
    segments: [{ from: 'indianapolis', to: 'east-st-louis', miles: 262, via: [[-86.86, 39.64], [-87.7, 39.61], [-88.37, 39.48], [-89.08, 39.39], [-90.18, 38.89]] }],
    blurb: 'With the Terre Haute and Richmond, the through route from Indianapolis to the Mississippi.',
  },
  {
    id: 'ohio-mississippi', name: 'Ohio and Mississippi Railroad', short: 'Ohio & Mississippi', gauge: 'broad', chartered: 1848,
    control: 'Bondholders in New York and London, after years in receivership', stock: 20.0 * M, bonds: 12.0 * M, insiders: 0.06, condition: 0.5,
    segments: [{ from: 'cincinnati', to: 'east-st-louis', miles: 340, via: [[-84.85, 39.09], [-85.62, 39.0], [-85.89, 38.96], [-86.47, 38.73], [-88.08, 38.73], [-88.95, 38.63], [-89.92, 38.6]] }],
    blurb: 'Built on the six-foot gauge to match the Erie. A direct line to the river opposite St. Louis that has never paid its way.',
  },
  {
    id: 'chicago-alton', name: 'Chicago and Alton Railroad', short: 'Chicago & Alton', gauge: 'standard', chartered: 1847,
    control: 'Timothy Blackstone and a Chicago board', stock: 6.0 * M, bonds: 6.0 * M, insiders: 0.15,
    segments: [{ from: 'chicago', to: 'alton', miles: 261, via: [[-88.63, 40.88], [-89.36, 40.15], [-89.88, 39.28]] }],
    blurb: 'The straight line across the Illinois prairie from Chicago to Alton, where its St. Louis trains run on over the Terre Haute road.',
  },
  // New England. Boston money built these roads; most of them pay steady dividends and want no part of a war.
  {
    id: 'boston-worcester', name: 'Boston and Worcester Railroad', short: 'Boston & Worcester', gauge: 'standard', chartered: 1831,
    control: 'A conservative Boston board', stock: 4.5 * M, bonds: 0.6 * M, insiders: 0.1, condition: 0.8,
    segments: [{ from: 'boston', to: 'worcester', miles: 44, double: true }],
    blurb: 'The first leg of the Boston road to the West. Talks of joining the Western are in their second decade.',
  },
  {
    id: 'western-ma', name: 'Western Railroad', short: 'Western', gauge: 'standard', chartered: 1833,
    control: 'Chester Chapin and the Springfield directors', stock: 6.0 * M, bonds: 4.5 * M, insiders: 0.12, condition: 0.75,
    segments: [
      { from: 'worcester', to: 'springfield-ma', miles: 54, via: [[-72.33, 42.16]] },
      { from: 'springfield-ma', to: 'pittsfield', miles: 51, via: [[-72.95, 42.2]] },
      { from: 'pittsfield', to: 'albany', miles: 51, via: [[-73.45, 42.55]] },
    ],
    blurb: 'Climbs the Berkshires to give Boston its own line to the Hudson at Albany, and so to the West.',
  },
  {
    id: 'ny-new-haven', name: 'New York and New Haven Railroad', short: 'New Haven', gauge: 'standard', chartered: 1844,
    control: 'New York and Connecticut shareholders', stock: 6.0 * M, bonds: 2.0 * M, insiders: 0.1, condition: 0.75,
    segments: [{ from: 'new-york', to: 'new-haven', miles: 76, via: [[-73.8, 40.9], [-73.5, 41.05]] }],
    blurb: 'Runs along the Sound into New York over the Harlem\'s tracks, and pays the Harlem for the privilege.',
  },
  {
    id: 'hartford-new-haven', name: 'Hartford and New Haven Railroad', short: 'Hartford & New Haven', gauge: 'standard', chartered: 1833,
    control: 'Hartford directors', stock: 3.0 * M, bonds: 0.9 * M, insiders: 0.12, condition: 0.8,
    segments: [
      { from: 'new-haven', to: 'hartford', miles: 36 },
      { from: 'hartford', to: 'springfield-ma', miles: 26 },
    ],
    blurb: 'Up the Connecticut valley to meet the Western at Springfield. A small, rich road.',
  },
  {
    id: 'boston-providence', name: 'Boston and Providence Railroad', short: 'Boston & Providence', gauge: 'standard', chartered: 1831,
    control: 'Boston directors', stock: 3.6 * M, bonds: 0.5 * M, insiders: 0.1, condition: 0.8,
    segments: [{ from: 'boston', to: 'providence', miles: 44, double: true }],
    blurb: 'Carries the Boston passengers for the Sound steamers to New York.',
  },
  {
    id: 'shore-line', name: 'Shore Line Railway', short: 'Shore Line', gauge: 'standard', chartered: 1848,
    control: 'A Connecticut and Rhode Island board', stock: 2.5 * M, bonds: 2.0 * M, insiders: 0.08, condition: 0.6,
    segments: [
      { from: 'new-haven', to: 'new-london', miles: 50 },
      { from: 'new-london', to: 'providence', miles: 62, via: [[-71.85, 41.4], [-71.5, 41.6]] },
    ],
    blurb: 'The coast route from New Haven to Providence, broken by a ferry over the Thames at New London.',
  },
  {
    id: 'boston-maine', name: 'Boston and Maine Railroad', short: 'Boston & Maine', gauge: 'standard', chartered: 1835,
    control: 'Boston and Lawrence shareholders', stock: 4.5 * M, bonds: 1.0 * M, insiders: 0.1, condition: 0.75,
    segments: [{ from: 'boston', to: 'portland', miles: 115, via: [[-71.16, 42.7], [-70.87, 43.2], [-70.45, 43.5]] }],
    blurb: 'Through the mill towns of the Merrimack and up the coast to Portland.',
  },
  {
    id: 'boston-lowell', name: 'Boston and Lowell Railroad', short: 'Boston & Lowell', gauge: 'standard', chartered: 1830,
    control: 'The Lowell mill owners', stock: 2.2 * M, bonds: 0.5 * M, insiders: 0.2, condition: 0.8,
    segments: [
      { from: 'boston', to: 'lowell', miles: 26 },
      { from: 'lowell', to: 'concord-nh', miles: 46, via: [[-71.47, 42.77], [-71.46, 43.0]] },
    ],
    blurb: 'Built for the cotton mills, with the roads on to Nashua and Concord leased in.',
  },
  {
    id: 'housatonic', name: 'Housatonic Railroad', short: 'Housatonic', gauge: 'standard', chartered: 1836,
    control: 'Bridgeport directors', stock: 2.0 * M, bonds: 0.6 * M, insiders: 0.12, condition: 0.65,
    segments: [{ from: 'bridgeport', to: 'pittsfield', miles: 110, via: [[-73.4, 41.45], [-73.4, 41.9], [-73.3, 42.2]] }],
    blurb: 'Up the Housatonic valley from the Sound to the Berkshires, carrying iron ore, marble and summer visitors.',
  },
  // Canada.
  {
    id: 'grand-trunk', name: 'Grand Trunk Railway of Canada', short: 'Grand Trunk', gauge: 'provincial', chartered: 1852,
    control: 'British shareholders through a London board, and always short of money', stock: 30.0 * M, bonds: 25.0 * M, insiders: 0.08, condition: 0.55, costFactor: 1.05,
    segments: [
      { from: 'portland', to: 'montreal', miles: 297, via: [[-70.75, 44.1], [-71.2, 44.4], [-71.88, 44.81], [-71.89, 45.4], [-72.96, 45.63]] },
      { from: 'montreal', to: 'kingston', miles: 172, via: [[-74.73, 45.02], [-75.68, 44.59]] },
      { from: 'kingston', to: 'toronto', miles: 161, via: [[-77.38, 44.16], [-78.17, 43.96], [-78.9, 43.88]] },
      { from: 'toronto', to: 'sarnia', miles: 168, via: [[-80.25, 43.55], [-80.98, 43.37], [-81.7, 43.1]] },
      { from: 'sarnia', to: 'detroit', miles: 62, via: [[-82.42, 42.97], [-82.9, 42.6]] },
    ],
    blurb: 'The longest railroad in the world when it opened, from the Atlantic at Portland to the St. Clair River. Badly built, heavily bonded, and never out of trouble.',
  },
  // Virginia. The war left the roads in ruins and their stock nearly worthless.
  {
    id: 'rfp', name: 'Richmond, Fredericksburg and Potomac Railroad', short: 'RF&P', gauge: 'standard', chartered: 1834,
    control: 'Richmond directors, with the state as a shareholder', stock: 1.5 * M, bonds: 0.8 * M, insiders: 0.15, condition: 0.35,
    segments: [{ from: 'richmond-va', to: 'fredericksburg', miles: 61 }],
    blurb: 'Points at Washington and stops short of it. Steamers from Aquia Creek do the rest.',
  },
  {
    id: 'virginia-central', name: 'Virginia Central Railroad', short: 'Virginia Central', gauge: 'standard', chartered: 1836,
    control: 'Williams C. Wickham and a Richmond board', stock: 2.5 * M, bonds: 2.0 * M, insiders: 0.1, condition: 0.3,
    segments: [
      { from: 'richmond-va', to: 'charlottesville', miles: 97, via: [[-77.8, 37.75], [-78.19, 38.14]] },
      { from: 'charlottesville', to: 'staunton', miles: 39 },
      { from: 'staunton', to: 'jacksons-river', miles: 56, via: [[-79.35, 38.02], [-79.62, 37.96]] },
    ],
    blurb: 'Lee\'s supply line, fought over for four years. Its directors dream of the Ohio River.',
  },
  {
    id: 'orange-alexandria', name: 'Orange and Alexandria Railroad', short: 'Orange & Alexandria', gauge: 'standard', chartered: 1848,
    control: 'John S. Barbour, president, and a Virginia board', stock: 2.0 * M, bonds: 1.5 * M, insiders: 0.12, condition: 0.3,
    segments: [
      { from: 'alexandria', to: 'charlottesville', miles: 88, via: [[-77.47, 38.75], [-78.0, 38.47], [-78.19, 38.14]] },
      { from: 'charlottesville', to: 'lynchburg', miles: 60 },
    ],
    blurb: 'Rebuilt by the Union army as it went and wrecked by the Confederates as they left. Runs from the Potomac to the James.',
  },
  {
    id: 'south-side', name: 'South Side Railroad', short: 'South Side', gauge: 'standard', chartered: 1846,
    control: 'Petersburg directors', stock: 1.8 * M, bonds: 1.5 * M, insiders: 0.1, condition: 0.3,
    segments: [
      { from: 'richmond-va', to: 'petersburg', miles: 22 },
      { from: 'petersburg', to: 'lynchburg', miles: 123, via: [[-78.39, 37.3]] },
    ],
    blurb: 'Lee\'s last line out of Petersburg. With the Richmond and Petersburg it joins the James River towns.',
  },
  {
    id: 'norfolk-petersburg', name: 'Norfolk and Petersburg Railroad', short: 'Norfolk & Petersburg', gauge: 'standard', chartered: 1851,
    control: 'William Mahone, its builder, home from the war a general', stock: 1.2 * M, bonds: 1.2 * M, insiders: 0.25, condition: 0.35,
    segments: [{ from: 'petersburg', to: 'norfolk', miles: 81, via: [[-76.58, 36.73]] }],
    blurb: 'Fifty-two miles of dead-straight track across the Dismal Swamp, laid on a corduroy of logs.',
  },
  // Kentucky, Wisconsin and western Michigan.
  {
    id: 'jeffersonville', name: 'Jeffersonville Railroad', short: 'Jeffersonville', gauge: 'standard', chartered: 1848,
    control: 'Indiana directors', stock: 2.0 * M, bonds: 1.0 * M, insiders: 0.1, condition: 0.6,
    segments: [{ from: 'indianapolis', to: 'louisville', miles: 110, via: [[-85.9, 39.2], [-85.89, 38.96], [-85.74, 38.3]] }],
    blurb: 'From Indianapolis to the Ohio opposite Louisville, and over by car ferry. Congress has only just licensed a bridge at the Falls, and nobody has begun it.',
  },
  {
    id: 'louisville-lexington', name: 'Louisville and Lexington Railroad', short: 'Louisville & Lexington', gauge: 'standard', chartered: 1847,
    control: 'Louisville directors', stock: 2.5 * M, bonds: 1.0 * M, insiders: 0.1, condition: 0.5,
    segments: [{ from: 'louisville', to: 'lexington-ky', miles: 94, via: [[-84.87, 38.2]] }],
    blurb: 'Through Frankfort to the Bluegrass. Raided again and again by Morgan\'s cavalry.',
  },
  {
    id: 'kentucky-central', name: 'Kentucky Central Railroad', short: 'Kentucky Central', gauge: 'standard', chartered: 1847,
    control: 'Cincinnati and Covington men', stock: 2.0 * M, bonds: 1.5 * M, insiders: 0.1, condition: 0.45,
    segments: [{ from: 'cincinnati', to: 'lexington-ky', miles: 99, via: [[-84.5, 39.0], [-84.3, 38.4]] }],
    blurb: 'From Covington, across the river from Cincinnati, south to Lexington.',
  },
  {
    id: 'chicago-milwaukee', name: 'Chicago and Milwaukee Railway', short: 'Chicago & Milwaukee', gauge: 'standard', chartered: 1851,
    control: 'A Chicago board, courted by the North Western', stock: 2.0 * M, bonds: 1.5 * M, insiders: 0.1, condition: 0.7,
    segments: [{ from: 'chicago', to: 'milwaukee', miles: 85, via: [[-87.82, 42.58], [-87.78, 42.73]] }],
    blurb: 'Along the lake shore between the two wheat ports.',
  },
  {
    id: 'chicago-north-western', name: 'Chicago and North Western Railway', short: 'North Western', gauge: 'standard', chartered: 1859,
    control: 'William B. Ogden, Chicago\'s first mayor, and New York money', stock: 6.0 * M, bonds: 4.5 * M, insiders: 0.12, condition: 0.7,
    segments: [{ from: 'chicago', to: 'madison', miles: 140, via: [[-88.6, 42.2], [-89.02, 42.68]] }],
    blurb: 'Swallowing the Galena and Chicago Union and pushing north and west into the Wisconsin wheat and the pineries.',
  },
  {
    id: 'milwaukee-prairie', name: 'Milwaukee and Prairie du Chien Railway', short: 'Milwaukee & Prairie', gauge: 'standard', chartered: 1861,
    control: 'Eastern bondholders, with Alexander Mitchell of Milwaukee angling for it', stock: 2.6 * M, bonds: 2.2 * M, insiders: 0.08, condition: 0.65,
    segments: [{ from: 'milwaukee', to: 'madison', miles: 95, via: [[-88.23, 43.01], [-88.72, 43.19]] }],
    blurb: 'Carries the wheat of southern Wisconsin to the Milwaukee elevators, and runs on west to the Mississippi.',
  },
  {
    id: 'detroit-milwaukee', name: 'Detroit and Milwaukee Railway', short: 'Detroit & Milwaukee', gauge: 'standard', chartered: 1855,
    control: 'The Great Western of Canada, its chief creditor', stock: 2.5 * M, bonds: 5.0 * M, insiders: 0.1, condition: 0.55,
    segments: [
      { from: 'detroit', to: 'grand-rapids', miles: 158, via: [[-83.29, 42.64], [-84.17, 43.0], [-85.07, 42.99]] },
      { from: 'grand-rapids', to: 'grand-haven', miles: 31, via: [[-85.95, 43.0]] },
    ],
    blurb: 'Across Michigan to Grand Haven and the Milwaukee boats. Never out of debt.',
  },
];

/** Miles on a flat map, close enough at these latitudes. */
function flatMiles(a: [number, number], b: [number, number]): number {
  const k = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  return Math.hypot((a[0] - b[0]) * 69 * k, (a[1] - b[1]) * 69);
}

/**
 * The towns a line of 1865 already runs through become stations on it: the
 * segment is broken at each one, with the miles shared out along the way.
 */
/** Towns the old lines bent to reach, too far off a straight line to find. */
const BENT_THROUGH: Record<string, string[]> = {
  'albany-syracuse': ['schenectady', 'utica'],
  'philadelphia-harrisburg': ['lancaster'],
  'harrisburg-pittsburgh': ['altoona', 'johnstown'],
  'harrisburg-elmira': ['williamsport'],
  'cleveland-toledo': ['sandusky'],
  'detroit-chicago': ['ann-arbor', 'jackson', 'kalamazoo'],
  'toledo-chicago': ['south-bend'],
  'pittsburgh-fort-wayne': ['mansfield', 'lima'],
  'columbus-indianapolis': ['richmond-in'],
  'indianapolis-east-st-louis': ['terre-haute'],
  'cincinnati-east-st-louis': ['vincennes'],
  'chicago-alton': ['joliet', 'bloomington', 'springfield'],
  'wheeling-columbus': ['zanesville'],
};

function throughTowns(seg: Segment): Segment[] {
  const bent = BENT_THROUGH[`${seg.from}-${seg.to}`] ?? [];
  const at = (id: string) => cities.find((c) => c.id === id)!;
  const pts: [number, number][] = [[at(seg.from).lon, at(seg.from).lat], ...(seg.via ?? []), [at(seg.to).lon, at(seg.to).lat]];
  const lens = pts.slice(1).map((p, i) => flatMiles(pts[i]!, p));
  const total = lens.reduce((s, l) => s + l, 0);
  const hits: { id: string; along: number; leg: number }[] = [];
  for (const c of cities) {
    if (!c.town || c.id === seg.from || c.id === seg.to) continue;
    const forced = bent.includes(c.id);
    const p: [number, number] = [c.lon, c.lat];
    let best = { d: Infinity, along: 0, leg: 0 };
    let run = 0;
    for (let i = 0; i < lens.length; i++) {
      const a = pts[i]!, b = pts[i + 1]!;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      const d = flatMiles(p, [a[0] + dx * t, a[1] + dy * t]);
      if (d < best.d) best = { d, along: run + lens[i]! * t, leg: i };
      run += lens[i]!;
    }
    const f = best.along / total;
    if ((forced || best.d <= 7) && f > 0.05 && f < 0.95) hits.push({ id: c.id, along: best.along, leg: best.leg });
  }
  if (!hits.length) return [seg];
  hits.sort((x, y) => x.along - y.along);
  const piece = (from: string, to: string, miles: number, via: [number, number][]): Segment => {
    const out: Segment = { ...seg, from, to, miles };
    if (via.length) out.via = via;
    else delete out.via;
    return out;
  };
  const out: Segment[] = [];
  let from = seg.from, fromAlong = 0, fromLeg = 0, milesLeft = seg.miles;
  for (const h of hits) {
    const miles = Math.max(1, Math.round((seg.miles * (h.along - fromAlong)) / total));
    out.push(piece(from, h.id, miles, (seg.via ?? []).slice(fromLeg, h.leg)));
    milesLeft -= miles;
    from = h.id; fromAlong = h.along; fromLeg = h.leg;
  }
  out.push(piece(from, seg.to, Math.max(1, milesLeft), (seg.via ?? []).slice(fromLeg)));
  return out;
}

const railroads: Railroad[] = lines1865.map((r) => ({ ...r, segments: r.segments.flatMap(throughTowns) }));

export const trunkLines1865: RailScenario = {
  id: 'trunk-lines-1865',
  name: 'The Trunk Line Wars',
  region: 'New York to Chicago',
  startYear: 1865,
  endYear: 1880,
  startingCash: 1_000_000,
  cities: [...cities, ...edgeTownsOf('trunk-lines-1865')],
  edgeLines: edgeLinesOf('trunk-lines-1865'),
  railroads,
  barons,
  sourceNote: 'Routes and mileages follow the lines as they stood in 1865. Capital figures are approximate, chosen to show each company\'s size against the others.',
};
