import type { Baron, City, Railroad, RailScenario } from '../types';
import { NEIGHBOUR_TOWNS } from './indianaNeighbours';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// Railroad Fever: Indiana, 1840 to 1869.
//
// In January 1840 Indiana is bankrupt in all but name. The Mammoth Internal
// Improvement Act of 1836 promised the state ten million dollars of canals,
// turnpikes and railroads at once; by the summer of 1839 the money was gone,
// the contractors were unpaid and the works stood half dug from Lake Erie to
// the Ohio. Of all of it the state has one railroad to show: the line its
// engineers are pushing up the bluff behind Madison towards Indianapolis.
//
// What follows is thirty years of fever. Every county seat wants a railroad,
// every railroad is chartered to somewhere grander than it will ever reach,
// and the money comes from farmers' notes, county bonds and New York bankers
// in about that order. Some roads are built and pay. More are built and fail.
// A good many are never built at all, and a few were never meant to be. Then
// the eastern trunk lines arrive, from Toledo, from Pittsburgh by way of Fort
// Wayne, from Cleveland by the Bee Line and from Baltimore by the Ohio and
// Mississippi, and the Indiana roads become their western divisions one by
// one.
//
// Money is in dollars. Populations are rounded from the census of 1840 (the
// towns that did not exist yet are given the few hundred souls of their first
// years). Lines and dates follow the roads as they were chartered and built;
// capital is rounded, to give the companies their right size against each
// other rather than to match one report.

const M = 1_000_000;

const listed: City[] = [
  // The Ohio River towns, where Indiana's trade went out by steamboat.
  { id: 'madison', name: 'Madison', state: 'Indiana', lat: 38.74, lon: -85.38, population: 3_800, port: 'river', water: 'ohio', hilly: true, note: 'The largest town in Indiana and its pork-packing capital, under the river bluffs. The state\'s railroad climbs out of the valley behind it up a grade no engine can take unaided.', ships: { livestock: 60, merchandise: 30, passengers: 60 }, draws: { grain: 0.8, livestock: 1.2 } },
  { id: 'lawrenceburg', name: 'Lawrenceburg', state: 'Indiana', lat: 39.09, lon: -84.85, population: 2_000, port: 'river', water: 'ohio', note: 'Distilleries and the mouth of the Whitewater Canal, twenty miles below Cincinnati. A railroad to Indianapolis was chartered here in 1832 and has been graded and abandoned twice.', ships: { merchandise: 25, grain: 30, passengers: 30 }, draws: { grain: 0.6 } },
  { id: 'new-albany', name: 'New Albany', state: 'Indiana', lat: 38.29, lon: -85.82, population: 4_200, port: 'river', water: 'ohio', note: 'Steamboat yards below the Falls of the Ohio, and Louisville\'s jealous rival on the Indiana shore. Its merchants dream of a road to Lake Michigan.', ships: { merchandise: 50, passengers: 70 }, draws: { grain: 0.6, livestock: 0.5 } },
  { id: 'jeffersonville', name: 'Jeffersonville', state: 'Indiana', lat: 38.305, lon: -85.73, population: 900, port: 'river', water: 'ohio', note: 'The ferry landing opposite Louisville, at the head of the Falls. A road from here to Indianapolis would make Louisville Indiana\'s market town.', ships: { merchandise: 15, passengers: 40 }, draws: { grain: 0.5, livestock: 0.4 } },
  { id: 'evansville', name: 'Evansville', state: 'Indiana', lat: 37.97, lon: -87.57, population: 2_100, port: 'river', water: 'ohio', note: 'A river landing in the pocket of the state, at the southern end of the canal the state means to dig from Lake Erie. It will be the second city of Indiana if the canal is ever finished.', ships: { merchandise: 20, grain: 30, passengers: 30 }, draws: { grain: 0.6, livestock: 0.4 } },
  // The capital and the middle of the state.
  { id: 'indianapolis', name: 'Indianapolis', state: 'Indiana', lat: 39.77, lon: -86.16, population: 2_700, note: 'The state capital, laid out in the woods in 1821 on a river no boat can use. Two thousand people, the National Road, and nothing else to bring trade in or take it out. Every railroad in Indiana will want to end here.', ships: { merchandise: 30, grain: 40, passengers: 80 }, draws: { merchandise: 1.2 } },
  { id: 'columbus', name: 'Columbus', state: 'Indiana', lat: 39.2, lon: -85.92, population: 800, note: 'A Bartholomew County market town on the East Fork of White River, on the surveyed line of the Madison road.', ships: { grain: 25, livestock: 20, passengers: 10 } },
  { id: 'franklin', name: 'Franklin', state: 'Indiana', lat: 39.48, lon: -86.05, population: 900, note: 'The seat of Johnson County and its Baptist college, twenty miles short of Indianapolis.', ships: { grain: 25, livestock: 20, passengers: 10 } },
  { id: 'shelbyville', name: 'Shelbyville', state: 'Indiana', lat: 39.52, lon: -85.78, population: 1_000, note: 'Indiana\'s first railroad ran here in 1834, a mile and a quarter of wooden rails, with a horse, for the Fourth of July. The town wants a real one.', ships: { grain: 25, livestock: 20, passengers: 10 } },
  { id: 'greensburg', name: 'Greensburg', state: 'Indiana', lat: 39.34, lon: -85.48, population: 900, note: 'Decatur County seat, on the way from Lawrenceburg to the capital, with a tree growing out of the courthouse tower.', ships: { grain: 25, livestock: 20, passengers: 10 } },
  { id: 'greenfield', name: 'Greenfield', state: 'Indiana', lat: 39.79, lon: -85.77, population: 400, note: 'A Hancock County village on the National Road east of the capital.', ships: { grain: 15, livestock: 10, passengers: 10 } },
  { id: 'greencastle', name: 'Greencastle', state: 'Indiana', lat: 39.64, lon: -86.86, population: 1_000, note: 'The Methodists\' Asbury University, in the rolling country west of Indianapolis.', ships: { grain: 25, livestock: 15, passengers: 15 } },
  { id: 'bloomington', name: 'Bloomington', state: 'Indiana', lat: 39.17, lon: -86.53, population: 1_000, hilly: true, note: 'The state university, in the limestone hills of Monroe County.', ships: { grain: 15, livestock: 15, passengers: 15 } },
  { id: 'bedford', name: 'Bedford', state: 'Indiana', lat: 38.86, lon: -86.49, population: 700, hilly: true, note: 'Lawrence County seat, on a bed of the finest building limestone in the country, which nobody can get out without a railroad.', ships: { grain: 15, livestock: 15, passengers: 10, merchandise: 15 } },
  { id: 'salem', name: 'Salem', state: 'Indiana', lat: 38.6, lon: -86.1, population: 1_000, hilly: true, note: 'Washington County seat in the knobs north of New Albany.', ships: { grain: 15, livestock: 15, passengers: 10 } },
  // The Whitewater valley and the National Road east.
  { id: 'brookville', name: 'Brookville', state: 'Indiana', lat: 39.42, lon: -85.01, population: 900, water: 'canal', note: 'The old land office town, on the Whitewater Canal, which the state means to finish to Lawrenceburg this year.', ships: { grain: 20, livestock: 20, passengers: 10 } },
  { id: 'connersville', name: 'Connersville', state: 'Indiana', lat: 39.64, lon: -85.14, population: 1_100, water: 'canal', note: 'Mills on the Whitewater, and the head of the canal when it is done.', ships: { grain: 25, livestock: 20, passengers: 10 } },
  { id: 'richmond', name: 'Richmond', state: 'Indiana', lat: 39.83, lon: -84.89, population: 2_100, note: 'A Quaker town on the National Road at the Ohio line, with mills and foundries on the Whitewater. The gateway to Dayton and the East.', ships: { merchandise: 30, grain: 30, livestock: 20, passengers: 30 } },
  { id: 'new-castle', name: 'New Castle', state: 'Indiana', lat: 39.93, lon: -85.37, population: 600, note: 'Henry County seat, in good farming country between Richmond and the Wabash.', ships: { grain: 20, livestock: 15, passengers: 10 } },
  { id: 'muncie', name: 'Muncie', state: 'Indiana', lat: 40.19, lon: -85.39, population: 400, note: 'Muncietown, on the White River where the Delawares had their village.', ships: { grain: 20, livestock: 15, passengers: 10 } },
  { id: 'anderson', name: 'Anderson', state: 'Indiana', lat: 40.1, lon: -85.68, population: 400, note: 'Madison County seat, where the Central Canal was to have crossed White River. The ditch is dug and dry.', ships: { grain: 20, livestock: 15, passengers: 10 } },
  { id: 'union-city', town: true, name: 'Union City', state: 'Indiana', lat: 40.2, lon: -84.81, population: 200, note: 'A clearing on the Ohio line where a road from Indianapolis to the East would cross into Ohio.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  // North of the capital.
  { id: 'noblesville', name: 'Noblesville', state: 'Indiana', lat: 40.05, lon: -86.01, population: 500, note: 'Hamilton County seat on White River, on the road north to Peru and the canal.', ships: { grain: 20, livestock: 15, passengers: 10 } },
  { id: 'kokomo', town: true, name: 'Kokomo', state: 'Indiana', lat: 40.49, lon: -86.13, population: 150, note: 'The Miami reserve is being sold off, and a trading post of that name is to be a town.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  { id: 'lebanon', name: 'Lebanon', state: 'Indiana', lat: 40.05, lon: -86.47, population: 400, note: 'Boone County seat, half way from the capital to Lafayette across the wet prairie.', ships: { grain: 20, livestock: 15, passengers: 10 } },
  { id: 'crawfordsville', name: 'Crawfordsville', state: 'Indiana', lat: 40.04, lon: -86.87, population: 1_300, note: 'Wabash College and the Montgomery County wheat.', ships: { grain: 30, livestock: 20, passengers: 15 } },
  // The Wabash and Erie Canal.
  { id: 'fort-wayne', name: 'Fort Wayne', state: 'Indiana', lat: 41.08, lon: -85.14, population: 2_100, water: 'canal', note: 'The old fort at the head of the Maumee, and the summit of the Wabash and Erie Canal. Boats run west to Huntington now, and the canal to Toledo is three years from done.', ships: { merchandise: 25, grain: 30, passengers: 20 }, draws: { merchandise: 0.6 } },
  { id: 'huntington', name: 'Huntington', state: 'Indiana', lat: 40.88, lon: -85.5, population: 500, water: 'canal', note: 'Lime kilns and a canal basin on the Little River.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'wabash', name: 'Wabash', state: 'Indiana', lat: 40.8, lon: -85.82, population: 400, water: 'canal', note: 'A canal town where the treaty of Paradise Springs was signed with the Miamis.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'peru', name: 'Peru', state: 'Indiana', lat: 40.75, lon: -86.07, population: 800, water: 'canal', note: 'A canal port on the Wabash at the mouth of the Mississinewa, where the Miamis still trade.', ships: { grain: 20, livestock: 10, passengers: 10 } },
  { id: 'logansport', name: 'Logansport', state: 'Indiana', lat: 40.75, lon: -86.36, population: 1_600, water: 'canal', note: 'Where the Eel River meets the Wabash. The canal reaches it this year, and with it a land boom.', ships: { grain: 30, livestock: 20, merchandise: 15, passengers: 15 } },
  { id: 'delphi', name: 'Delphi', state: 'Indiana', lat: 40.59, lon: -86.68, population: 800, water: 'canal', note: 'A canal town on Deer Creek, in the Carroll County wheat.', ships: { grain: 25, livestock: 10, passengers: 5 } },
  { id: 'lafayette', name: 'Lafayette', state: 'Indiana', lat: 40.42, lon: -86.88, population: 2_500, port: 'river', water: 'canal', note: 'The head of steamboat navigation on the Wabash in a good spring, and soon the head of the canal. The grain of the upper Wabash comes down to its warehouses.', ships: { grain: 50, livestock: 20, merchandise: 20, passengers: 20 }, draws: { merchandise: 0.4 } },
  { id: 'terre-haute', name: 'Terre Haute', state: 'Indiana', lat: 39.47, lon: -87.41, population: 1_600, port: 'river', water: 'canal', note: 'A bluff town on the Wabash where the National Road crosses into Illinois. Pork, corn and the block coal of Clay County, and a merchant named Chauncey Rose who means to have a railroad.', ships: { grain: 40, livestock: 30, merchandise: 15, coal: 10, passengers: 15 } },
  { id: 'vincennes', name: 'Vincennes', state: 'Indiana', lat: 38.68, lon: -87.53, population: 2_100, port: 'river', note: 'The old French post on the lower Wabash and the territorial capital. Steamboats from the Ohio come up in high water.', ships: { grain: 30, livestock: 20, merchandise: 15, passengers: 15 } },
  { id: 'princeton', name: 'Princeton', state: 'Indiana', lat: 38.36, lon: -87.57, population: 800, note: 'Gibson County seat, between Evansville and Vincennes.', ships: { grain: 20, livestock: 15, passengers: 5 } },
  // The north, and the lake.
  { id: 'michigan-city', name: 'Michigan City', state: 'Indiana', lat: 41.71, lon: -86.9, population: 700, port: 'lake', water: 'lakes', note: 'Indiana\'s only harbor on Lake Michigan, at the mouth of Trail Creek among the dunes. The Michigan Road from Madison ends here.', ships: { merchandise: 15, grain: 20, passengers: 10 }, draws: { grain: 0.5 } },
  { id: 'laporte', name: 'La Porte', state: 'Indiana', lat: 41.61, lon: -86.72, population: 1_000, note: 'A prairie town of lakes and wheat, the door through the woods to the lake shore.', ships: { grain: 30, livestock: 10, passengers: 10 } },
  { id: 'valparaiso', town: true, name: 'Valparaiso', state: 'Indiana', lat: 41.47, lon: -87.06, population: 300, note: 'Porter County seat, on the moraine above the Kankakee marshes.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'south-bend', name: 'South Bend', state: 'Indiana', lat: 41.68, lon: -86.25, population: 700, note: 'Where the St. Joseph River turns north to the lake. Mills, and the Catholic fathers\' new college at Notre Dame.', ships: { grain: 20, merchandise: 10, passengers: 10 } },
  { id: 'elkhart', town: true, name: 'Elkhart', state: 'Indiana', lat: 41.68, lon: -85.98, population: 250, note: 'A mill seat where the Elkhart River meets the St. Joseph.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'goshen', name: 'Goshen', state: 'Indiana', lat: 41.58, lon: -85.83, population: 600, note: 'Elkhart County seat, in Amish and Yankee farm country.', ships: { grain: 20, livestock: 10, passengers: 5 } },
  { id: 'warsaw', town: true, name: 'Warsaw', state: 'Indiana', lat: 41.24, lon: -85.85, population: 300, note: 'Kosciusko County seat among the lakes, on the straight line from Fort Wayne to Chicago.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'plymouth', town: true, name: 'Plymouth', state: 'Indiana', lat: 41.34, lon: -86.31, population: 300, note: 'Where the Michigan Road crosses the Yellow River.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  // Ohio, and the roads to the East.
  { id: 'cincinnati', name: 'Cincinnati', state: 'Ohio', lat: 39.1, lon: -84.51, population: 46_000, port: 'river', water: 'ohio', industry: 'stockyards', note: 'Porkopolis, the Queen City of the West, the largest town beyond the mountains, packing more hogs than anywhere on earth. Its banks, its merchants and its steamboats rule the trade of southern Indiana.', ships: { merchandise: 300, passengers: 400 }, draws: { livestock: 4, grain: 2.5, coal: 1 } },
  { id: 'dayton', name: 'Dayton', state: 'Ohio', lat: 39.76, lon: -84.19, population: 6_100, water: 'canal', note: 'Mills and machine shops on the Miami Canal, and the meeting of roads from Cincinnati, Richmond and the north.', ships: { merchandise: 50, grain: 30, passengers: 50 }, draws: { grain: 0.5 } },
  { id: 'columbus-oh', name: 'Columbus', state: 'Ohio', lat: 39.96, lon: -83.0, population: 6_000, note: 'The capital of Ohio, on the National Road. The roads from Pittsburgh, Baltimore and the seaboard will come through here, and whoever holds the line west from it holds Indiana\'s door to the East.', ships: { merchandise: 120, passengers: 120 }, draws: { grain: 2, livestock: 2 } },
  { id: 'bellefontaine', name: 'Bellefontaine', state: 'Ohio', lat: 40.36, lon: -83.76, population: 1_000, note: 'A county seat on the high ground of western Ohio, on the way to Cleveland, Buffalo and the Erie Canal. The Cleveland men call the straight line from here to Indianapolis the Bee Line.', ships: { merchandise: 100, passengers: 80 }, draws: { grain: 1.8, livestock: 1.5 } },
  { id: 'lima', name: 'Lima', state: 'Ohio', lat: 40.74, lon: -84.1, population: 700, note: 'A village in the Black Swamp country, on the straight line from Pittsburgh to Fort Wayne and Chicago.', ships: { merchandise: 90, passengers: 60 }, draws: { grain: 1.6, livestock: 1.5 } },
  { id: 'toledo', name: 'Toledo', state: 'Ohio', lat: 41.65, lon: -83.54, population: 1_200, port: 'lake', water: 'lakes', note: 'Lately won from Michigan in the Toledo War, at the mouth of the Maumee. The Wabash and Erie Canal is to end here, and the lake boats to Buffalo start from its wharves.', ships: { merchandise: 60, passengers: 50 }, draws: { grain: 2, livestock: 1 } },
  // Michigan.
  { id: 'monroe', name: 'Monroe', state: 'Michigan', lat: 41.92, lon: -83.4, population: 2_000, port: 'lake', water: 'lakes', note: 'A lake port on the River Raisin. The State of Michigan has built its Southern railroad west from here to Adrian, and means to carry it to the lake at New Buffalo.', ships: { merchandise: 40, passengers: 40 }, draws: { grain: 1 } },
  { id: 'adrian', name: 'Adrian', state: 'Michigan', lat: 41.9, lon: -84.04, population: 1_800, note: 'The western end of the Erie and Kalamazoo, the first railroad west of the mountains, whose horse cars began running to Toledo in 1836.', ships: { grain: 30, merchandise: 15, passengers: 20 } },
  { id: 'hillsdale', town: true, name: 'Hillsdale', state: 'Michigan', lat: 41.92, lon: -84.63, population: 400, note: 'A village on the high ground at the head of the St. Joseph, on the line of the Michigan Southern.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'niles', name: 'Niles', state: 'Michigan', lat: 41.83, lon: -86.25, population: 1_000, port: 'river', note: 'A St. Joseph River town where the stage road from Detroit to Chicago crosses. The Michigan Central is aimed this way.', ships: { grain: 20, merchandise: 10, passengers: 15 } },
  { id: 'kalamazoo', name: 'Kalamazoo', state: 'Michigan', lat: 42.29, lon: -85.59, population: 1_400, note: 'The land office town of western Michigan, a hundred and forty miles from Detroit. The state\'s Central railroad is building towards it from the east and will bring the Detroit trade with it.', ships: { merchandise: 70, grain: 30, passengers: 50 }, draws: { grain: 1.2, livestock: 0.8 } },
  // Illinois and Kentucky.
  { id: 'chicago', name: 'Chicago', state: 'Illinois', lat: 41.88, lon: -87.63, population: 4_500, port: 'lake', water: 'lakes', note: 'A mud town on a sandbar, seven years incorporated, whose speculators were ruined in 1837. The Illinois and Michigan Canal is to make it the port of the whole prairie. Nobody yet believes it.', ships: { grain: 40, merchandise: 40, passengers: 40 }, draws: { merchandise: 1, grain: 1, livestock: 1 } },
  { id: 'danville', name: 'Danville', state: 'Illinois', lat: 40.12, lon: -87.63, population: 700, note: 'Salt springs and coal on the Vermilion, just over the line. The roads from the Wabash to the Illinois prairie and the Mississippi will pass this way.', ships: { grain: 40, livestock: 30, passengers: 10 } },
  { id: 'mattoon', town: true, name: 'Mattoon', state: 'Illinois', lat: 39.48, lon: -88.37, population: 100, note: 'Open prairie on the way from Terre Haute to St. Louis. The surveyors say a town will grow wherever the railroads cross.', ships: { grain: 40, livestock: 30, passengers: 5 } },
  { id: 'olney', town: true, name: 'Olney', state: 'Illinois', lat: 38.73, lon: -88.09, population: 150, note: 'A Richland County village on the straight road from Vincennes to St. Louis.', ships: { grain: 30, livestock: 25, passengers: 5 } },
  { id: 'louisville', farBank: 'Ohio River', name: 'Louisville', state: 'Kentucky', lat: 38.225, lon: -85.77, population: 21_000, port: 'river', water: 'ohio', note: 'At the Falls of the Ohio, where every boat must unload or take the canal. Tobacco, pork and whiskey, and the door to the South for anything Indiana has to sell.', ships: { merchandise: 140, passengers: 160 }, draws: { livestock: 2, grain: 2 } },
  // County seats and river landings that want a railroad.
  { id: 'rushville', town: true, name: 'Rushville', state: 'Indiana', lat: 39.61, lon: -85.45, population: 600, note: 'The Rush County seat, in rich farm land on Flatrock Creek.', ships: { grain: 20, livestock: 20, passengers: 5 } },
  { id: 'knightstown', town: true, name: 'Knightstown', state: 'Indiana', lat: 39.8, lon: -85.53, population: 500, note: 'A National Road village on Big Blue River, between Richmond and the capital.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'martinsville', town: true, name: 'Martinsville', state: 'Indiana', lat: 39.43, lon: -86.43, population: 400, note: 'The Morgan County seat on the West Fork of White River.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'rising-sun', town: true, port: 'river', water: 'ohio', name: 'Rising Sun', state: 'Indiana', lat: 38.95, lon: -84.85, population: 1_000, note: 'A river landing on the Ohio below Lawrenceburg.', ships: { grain: 20, passengers: 5 } },
  { id: 'vevay', town: true, port: 'river', water: 'ohio', hilly: true, name: 'Vevay', state: 'Indiana', lat: 38.75, lon: -85.07, population: 900, note: 'Settled by the Swiss, who planted vineyards on the Ohio bluffs.', ships: { grain: 10, passengers: 5 } },
  { id: 'corydon', town: true, hilly: true, name: 'Corydon', state: 'Indiana', lat: 38.21, lon: -86.12, population: 700, note: 'The first capital of the state, in the knobs above the Ohio.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  { id: 'paoli', town: true, hilly: true, name: 'Paoli', state: 'Indiana', lat: 38.56, lon: -86.47, population: 500, note: 'The Orange County seat, among the hills and the springs.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  { id: 'spencer', town: true, name: 'Spencer', state: 'Indiana', lat: 39.29, lon: -86.76, population: 300, note: 'The Owen County seat on the West Fork, with coal in the bluffs.', ships: { grain: 10, coal: 5, passengers: 5 } },
  { id: 'rockville', town: true, name: 'Rockville', state: 'Indiana', lat: 39.76, lon: -87.23, population: 600, note: 'The Parke County seat, near the Wabash and Erie Canal\'s line south.', ships: { grain: 20, livestock: 15, passengers: 5 } },
  { id: 'covington', town: true, port: 'river', name: 'Covington', state: 'Indiana', lat: 40.14, lon: -87.39, population: 500, note: 'A Wabash landing for the Fountain County farms, on the canal line.', ships: { grain: 20, passengers: 5 } },
  { id: 'attica', town: true, port: 'river', name: 'Attica', state: 'Indiana', lat: 40.29, lon: -87.25, population: 600, note: 'A Wabash town that hopes to be the canal\'s great port.', ships: { grain: 20, passengers: 5 } },
  { id: 'frankfort', town: true, name: 'Frankfort', state: 'Indiana', lat: 40.28, lon: -86.51, population: 300, note: 'The new seat of Clinton County, on the prairie edge.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'tipton', town: true, name: 'Tipton', state: 'Indiana', lat: 40.28, lon: -86.04, population: 100, note: 'A clearing in the woods that is to be the Tipton County seat.', ships: { grain: 10, passengers: 5 } },
  { id: 'rochester-in', town: true, name: 'Rochester', state: 'Indiana', lat: 41.06, lon: -86.22, population: 300, note: 'The Fulton County seat, by Lake Manitou.', ships: { grain: 10, passengers: 5 } },
  { id: 'crown-point', town: true, name: 'Crown Point', state: 'Indiana', lat: 41.42, lon: -87.36, population: 200, note: 'A prairie settlement in Lake County, on the way from Chicago to the Wabash.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  { id: 'bluffton', town: true, name: 'Bluffton', state: 'Indiana', lat: 40.74, lon: -85.17, population: 200, note: 'The Wells County seat on the Wabash, below Fort Wayne.', ships: { grain: 10, passengers: 5 } },
  { id: 'decatur-in', town: true, name: 'Decatur', state: 'Indiana', lat: 40.83, lon: -84.93, population: 200, note: 'The Adams County seat on the St. Marys, near the Ohio line.', ships: { grain: 10, passengers: 5 } },
  { id: 'portland-in', town: true, name: 'Portland', state: 'Indiana', lat: 40.43, lon: -84.98, population: 200, note: 'The Jay County seat, in the swamps of the Black Forest.', ships: { grain: 10, passengers: 5 } },
  { id: 'winchester-in', town: true, name: 'Winchester', state: 'Indiana', lat: 40.17, lon: -84.98, population: 500, note: 'The Randolph County seat, on the high ground north of Richmond.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'hartford-city', town: true, name: 'Hartford City', state: 'Indiana', lat: 40.45, lon: -85.37, population: 100, note: 'A clearing on Lick Creek laid out as the Blackford County seat.', ships: { grain: 10, passengers: 5 } },
  { id: 'brownstown', town: true, hilly: true, name: 'Brownstown', state: 'Indiana', lat: 38.88, lon: -86.04, population: 300, note: 'The Jackson County seat, under the knobs on the East Fork.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  { id: 'washington-in', town: true, name: 'Washington', state: 'Indiana', lat: 38.66, lon: -87.17, population: 800, note: 'The Daviess County seat, on the line of the Wabash and Erie extension south.', ships: { grain: 15, livestock: 10, passengers: 5 } },
  { id: 'jasper', town: true, hilly: true, name: 'Jasper', state: 'Indiana', lat: 38.39, lon: -86.93, population: 300, note: 'The Dubois County seat, where German Catholics are settling.', ships: { grain: 10, passengers: 5 } },
  { id: 'mount-vernon', town: true, port: 'river', water: 'ohio', name: 'Mount Vernon', state: 'Indiana', lat: 37.93, lon: -87.9, population: 600, note: 'An Ohio landing at the bottom of the state, below Evansville.', ships: { grain: 15, passengers: 5 } },
  { id: 'boonville', town: true, industry: 'coal', name: 'Boonville', state: 'Indiana', lat: 38.05, lon: -87.27, population: 300, note: 'The Warrick County seat, over a coal seam.', ships: { coal: 10, grain: 10, passengers: 5 } },
  { id: 'rockport', town: true, port: 'river', water: 'ohio', hilly: true, name: 'Rockport', state: 'Indiana', lat: 37.88, lon: -87.05, population: 400, note: 'A bluff-top landing on the Ohio, where young Lincoln took a flatboat to New Orleans.', ships: { grain: 10, passengers: 5 } },
  { id: 'sullivan', town: true, industry: 'coal', name: 'Sullivan', state: 'Indiana', lat: 39.1, lon: -87.41, population: 200, note: 'The new seat of Sullivan County, on the coal south of Terre Haute.', ships: { coal: 10, grain: 10, passengers: 5 } },
  { id: 'auburn', town: true, hilly: true, name: 'Auburn', state: 'Indiana', lat: 41.37, lon: -85.06, population: 200, note: 'The DeKalb County seat, north of Fort Wayne.', ships: { grain: 10, passengers: 5 } },
  { id: 'angola', town: true, hilly: true, name: 'Angola', state: 'Indiana', lat: 41.63, lon: -85.0, population: 200, note: 'The Steuben County seat in the lake country by the Michigan line.', ships: { grain: 10, passengers: 5 } },
  { id: 'columbia-city', town: true, name: 'Columbia City', state: 'Indiana', lat: 41.16, lon: -85.49, population: 100, note: 'A cabin or two that is to be the Whitley County seat.', ships: { grain: 10, passengers: 5 } },
  // The towns of the north-west, from the Tippecanoe to the Kankakee and the Grand Prairie.
  { id: 'monticello-in', town: true, name: 'Monticello', state: 'Indiana', lat: 40.745, lon: -86.765, population: 200, note: 'The White County seat, on the bluffs of the Tippecanoe.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'rensselaer', town: true, name: 'Rensselaer', state: 'Indiana', lat: 40.937, lon: -87.151, population: 100, note: 'The Jasper County seat, at the rapids of the Iroquois on the edge of the Grand Prairie.', ships: { grain: 10, livestock: 10, passengers: 5 } },
  { id: 'winamac', town: true, name: 'Winamac', state: 'Indiana', lat: 41.051, lon: -86.603, population: 100, note: 'The Pulaski County seat, on the Tippecanoe among the oak barrens.', ships: { grain: 10, passengers: 5 } },
  { id: 'knox', town: true, name: 'Knox', state: 'Indiana', lat: 41.296, lon: -86.625, population: 50, note: 'A clearing on the Yellow River laid out for the Starke County seat, with the Kankakee marsh all round.', ships: { grain: 5, passengers: 5 } },
  { id: 'oxford-in', town: true, name: 'Oxford', state: 'Indiana', lat: 40.52, lon: -87.25, population: 100, note: 'The Benton County seat, a village of the Grand Prairie with cattle as far as the eye can see.', ships: { livestock: 10, grain: 5, passengers: 5 } },
  { id: 'camden-in', town: true, name: 'Camden', state: 'Indiana', lat: 40.61, lon: -86.54, population: 250, note: 'A Carroll County mill village on Deer Creek.', ships: { grain: 10, passengers: 5 } },
  { id: 'burlington-in', town: true, name: 'Burlington', state: 'Indiana', lat: 40.48, lon: -86.39, population: 250, note: 'A Michigan Road village in southern Carroll County.', ships: { grain: 10, passengers: 5 } },
  { id: 'battle-ground', town: true, name: 'Battle Ground', state: 'Indiana', lat: 40.51, lon: -86.84, population: 50, note: 'Where General Harrison fought the Prophet in 1811, now a camp meeting ground on the road north of Lafayette.', ships: { grain: 5, passengers: 5 } },
  { id: 'brookston', town: true, name: 'Brookston', state: 'Indiana', lat: 40.6, lon: -86.87, population: 50, note: 'A prairie stop north of Lafayette that the surveyors of the New Albany road have their eye on.', ships: { grain: 10, passengers: 5 } },
  { id: 'monon', town: true, name: 'Monon', state: 'Indiana', lat: 40.87, lon: -86.88, population: 50, note: 'New Bethlehem, on the Monon Creek, where a road from Michigan City to Lafayette would cross one from the east.', ships: { grain: 5, passengers: 5 } },
  { id: 'medaryville', town: true, name: 'Medaryville', state: 'Indiana', lat: 41.08, lon: -86.89, population: 50, note: 'A village at the edge of the Kankakee marshes.', ships: { grain: 5, passengers: 5 } },
  { id: 'remington', town: true, name: 'Remington', state: 'Indiana', lat: 40.76, lon: -87.15, population: 50, note: 'Open prairie in southern Jasper County, owned by a few great cattle men.', ships: { livestock: 5, passengers: 5 } },
  { id: 'kentland', town: true, name: 'Kentland', state: 'Indiana', lat: 40.77, lon: -87.445, population: 50, note: 'Prairie on the Illinois line where Alexander Kent means to found a town.', ships: { livestock: 5, passengers: 5 } },
  { id: 'royal-center', town: true, name: 'Royal Center', state: 'Indiana', lat: 40.86, lon: -86.5, population: 100, note: 'A Cass County village on the road north from Logansport.', ships: { grain: 5, passengers: 5 } },
  { id: 'bremen', town: true, name: 'Bremen', state: 'Indiana', lat: 41.45, lon: -86.15, population: 100, note: 'German farmers in the woods south of South Bend.', ships: { grain: 5, passengers: 5 } },
  { id: 'lowell', town: true, name: 'Lowell', state: 'Indiana', lat: 41.29, lon: -87.42, population: 50, note: 'A mill seat on Cedar Creek in southern Lake County.', ships: { grain: 5, passengers: 5 } },
  { id: 'hobart', town: true, name: 'Hobart', state: 'Indiana', lat: 41.53, lon: -87.255, population: 50, note: 'A sawmill and brickyards on Deep River, on the road to Chicago.', ships: { grain: 5, merchandise: 5, passengers: 5 } },
  { id: 'williamsport-in', town: true, port: 'river', name: 'Williamsport', state: 'Indiana', lat: 40.29, lon: -87.29, population: 300, note: 'The Warren County seat on the Wabash, beside the canal.', ships: { grain: 10, passengers: 5 } },
  // Every county seat and crossroads that hoped for a railroad, across the rest of the state.
  { id: 'nashville-in', town: true, hilly: true, name: 'Nashville', state: 'Indiana', lat: 39.207, lon: -86.251, population: 100, note: 'The Brown County seat, a log village in the steepest hills in the state.', ships: { grain: 5, passengers: 5 } },
  { id: 'charlestown', town: true, name: 'Charlestown', state: 'Indiana', lat: 38.453, lon: -85.67, population: 600, note: 'The Clark County seat, on the high ground above the Falls.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'bowling-green-in', town: true, name: 'Bowling Green', state: 'Indiana', lat: 39.38, lon: -87.01, population: 200, note: 'The Clay County seat on Eel River, with coal in the hills to the north.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'leavenworth', town: true, port: 'river', water: 'ohio', hilly: true, name: 'Leavenworth', state: 'Indiana', lat: 38.2, lon: -86.34, population: 200, note: 'The Crawford County seat, a flatboat landing on a great bend of the Ohio.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'marion-in', town: true, name: 'Marion', state: 'Indiana', lat: 40.558, lon: -85.659, population: 200, note: 'The Grant County seat on the Mississinewa, in the Quaker settlements.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'bloomfield-in', town: true, name: 'Bloomfield', state: 'Indiana', lat: 39.027, lon: -86.938, population: 200, note: 'The Greene County seat above the West Fork.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'danville-in', town: true, name: 'Danville, Ind.', state: 'Indiana', lat: 39.761, lon: -86.526, population: 300, note: 'The Hendricks County seat, west of the capital on the National Road country.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'lagrange', town: true, name: 'LaGrange', state: 'Indiana', lat: 41.642, lon: -85.417, population: 100, note: 'The LaGrange County seat, among prairies and lakes by the Michigan line.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'cannelton', town: true, port: 'river', water: 'ohio', hilly: true, industry: 'coal', name: 'Cannelton', state: 'Indiana', lat: 37.911, lon: -86.744, population: 50, note: 'Cannel coal in the river bluffs, and a great stone cotton mill built by Boston men in 1849.', ships: { coal: 20, merchandise: 10, passengers: 5 } },
  { id: 'rome-in', town: true, port: 'river', water: 'ohio', hilly: true, name: 'Rome', state: 'Indiana', lat: 37.93, lon: -86.53, population: 200, note: 'The old Perry County seat on the Ohio, losing out to Cannelton.', ships: { grain: 5, passengers: 5 } },
  { id: 'petersburg', town: true, name: 'Petersburg', state: 'Indiana', lat: 38.492, lon: -87.279, population: 200, note: 'The Pike County seat on the White River bluffs, near the canal line.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'versailles', town: true, name: 'Versailles', state: 'Indiana', lat: 39.072, lon: -85.252, population: 200, note: 'The Ripley County seat above Laughery Creek.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'lexington-in', town: true, name: 'Lexington', state: 'Indiana', lat: 38.652, lon: -85.625, population: 300, note: 'The Scott County seat, on the old road from Madison to New Albany.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'liberty-in', town: true, name: 'Liberty', state: 'Indiana', lat: 39.636, lon: -84.931, population: 300, note: 'The Union County seat, between the Whitewater and the Ohio line.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'newport-in', town: true, name: 'Newport', state: 'Indiana', lat: 39.884, lon: -87.408, population: 200, note: 'The Vermillion County seat on the Wabash bottoms.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'mishawaka', town: true, name: 'Mishawaka', state: 'Indiana', lat: 41.662, lon: -86.159, population: 600, note: 'Iron works and mills on the St. Joseph, above South Bend.', ships: { merchandise: 10, grain: 5, passengers: 5 } },
  { id: 'kendallville', town: true, hilly: true, name: 'Kendallville', state: 'Indiana', lat: 41.441, lon: -85.265, population: 50, note: 'A Noble County crossroads among the lake hills.', ships: { grain: 5, passengers: 5 } },
  { id: 'ligonier', town: true, name: 'Ligonier', state: 'Indiana', lat: 41.466, lon: -85.588, population: 50, note: 'A village on the Elkhart River in Noble County.', ships: { grain: 5, passengers: 5 } },
  { id: 'plainfield', town: true, name: 'Plainfield', state: 'Indiana', lat: 39.704, lon: -86.399, population: 300, note: 'Quakers on the National Road west of the capital.', ships: { grain: 5, passengers: 5 } },
  { id: 'brazil-in', town: true, industry: 'coal', name: 'Brazil', state: 'Indiana', lat: 39.524, lon: -87.125, population: 50, note: 'A National Road village over the block coal of Clay County, which burns in an engine without coking.', ships: { coal: 15, passengers: 5 } },
  { id: 'mitchell-in', town: true, hilly: true, name: 'Mitchell', state: 'Indiana', lat: 38.733, lon: -86.474, population: 50, note: 'Limestone and woods in Lawrence County, where two railroads may one day cross.', ships: { grain: 5, passengers: 5 } },
  { id: 'seymour', town: true, name: 'Seymour', state: 'Indiana', lat: 38.959, lon: -85.89, population: 50, note: 'A cornfield on the East Fork that will be a town wherever two railroads cross it.', ships: { grain: 5, passengers: 5 } },
  { id: 'edinburgh-in', town: true, name: 'Edinburgh', state: 'Indiana', lat: 39.354, lon: -85.967, population: 300, note: 'Mills on the Blue River where it meets the Driftwood.', ships: { grain: 5, passengers: 5 } },
  { id: 'new-harmony', town: true, port: 'river', name: 'New Harmony', state: 'Indiana', lat: 38.13, lon: -87.935, population: 800, note: 'Robert Owen\'s socialist community on the Wabash, now a town of scientists and their collections.', ships: { grain: 10, livestock: 5, passengers: 5 } },
  { id: 'newburgh', town: true, port: 'river', water: 'ohio', industry: 'coal', name: 'Newburgh', state: 'Indiana', lat: 37.945, lon: -87.405, population: 500, note: 'An Ohio landing above Evansville, with coal in the bank.', ships: { coal: 10, grain: 5, passengers: 5 } },
  { id: 'greenwood-in', town: true, name: 'Greenwood', state: 'Indiana', lat: 39.614, lon: -86.107, population: 100, note: 'A Johnson County village on the road south from the capital.', ships: { grain: 5, passengers: 5 } },
  { id: 'mooresville-in', town: true, name: 'Mooresville', state: 'Indiana', lat: 39.613, lon: -86.374, population: 400, note: 'A Quaker village in Morgan County, between the capital and Martinsville.', ships: { grain: 5, passengers: 5 } },
  { id: 'north-vernon', name: 'North Vernon', state: 'Indiana', lat: 39.006, lon: -85.624, population: 600, note: 'Vernon, the Jennings County seat on the Muscatatuck, and the crossing on the high ground north of it, where the state\'s railroad from Madison is to stop when the money does.', ships: { grain: 15, livestock: 15, passengers: 10 } },
  { id: 'dillsboro', town: true, name: 'Dillsboro', state: 'Indiana', lat: 39.018, lon: -85.059, population: 100, note: 'A Dearborn County village in the hills behind Aurora.', ships: { grain: 5, passengers: 5 } },
  { id: 'batesville', town: true, name: 'Batesville', state: 'Indiana', lat: 39.3, lon: -85.222, population: 50, note: 'German sawmills in the Ripley County woods.', ships: { grain: 5, passengers: 5 } },
  { id: 'thorntown', town: true, name: 'Thorntown', state: 'Indiana', lat: 40.131, lon: -86.607, population: 300, note: 'An old Miami village site in Boone County, on the road to Lafayette.', ships: { grain: 5, passengers: 5 } },
  { id: 'zionsville', town: true, name: 'Zionsville', state: 'Indiana', lat: 39.951, lon: -86.262, population: 50, note: 'A Boone County crossroads north-west of the capital.', ships: { grain: 5, passengers: 5 } },
  { id: 'westfield-in', town: true, name: 'Westfield', state: 'Indiana', lat: 40.043, lon: -86.128, population: 200, note: 'Quakers north of the capital who run the Underground Railroad.', ships: { grain: 5, passengers: 5 } },
  { id: 'pendleton-in', town: true, name: 'Pendleton', state: 'Indiana', lat: 39.997, lon: -85.747, population: 300, note: 'Falls on Fall Creek, and the first court in Madison County.', ships: { grain: 5, passengers: 5 } },
  { id: 'alexandria-in', town: true, name: 'Alexandria', state: 'Indiana', lat: 40.263, lon: -85.676, population: 100, note: 'A Madison County crossroads north of Anderson.', ships: { grain: 5, passengers: 5 } },
  { id: 'hagerstown-in', town: true, water: 'canal', name: 'Hagerstown', state: 'Indiana', lat: 39.911, lon: -85.161, population: 400, note: 'A Wayne County mill town that dug its own canal to the Whitewater.', ships: { grain: 5, passengers: 5 } },
  { id: 'dublin-in', town: true, name: 'Dublin', state: 'Indiana', lat: 39.812, lon: -85.209, population: 400, note: 'A National Road village by Cambridge City.', ships: { grain: 5, passengers: 5 } },
  { id: 'metamora', town: true, water: 'canal', name: 'Metamora', state: 'Indiana', lat: 39.449, lon: -85.14, population: 100, note: 'A canal town on the Whitewater, with a covered aqueduct.', ships: { grain: 5, passengers: 5 } },
  { id: 'napoleon-in', town: true, name: 'Napoleon', state: 'Indiana', lat: 39.205, lon: -85.33, population: 300, note: 'A Ripley County village on the Michigan Road.', ships: { grain: 5, passengers: 5 } },
  { id: 'hope-in', town: true, name: 'Hope', state: 'Indiana', lat: 39.304, lon: -85.771, population: 200, note: 'A Moravian settlement in Bartholomew County.', ships: { grain: 5, passengers: 5 } },
  { id: 'morristown-in', town: true, name: 'Morristown', state: 'Indiana', lat: 39.673, lon: -85.698, population: 200, note: 'A Shelby County village on the Big Blue.', ships: { grain: 5, passengers: 5 } },
  { id: 'orleans-in', town: true, hilly: true, name: 'Orleans', state: 'Indiana', lat: 38.662, lon: -86.452, population: 400, note: 'An Orange County village among the hills, north of Paoli.', ships: { grain: 5, passengers: 5 } },
  { id: 'gosport', town: true, port: 'river', name: 'Gosport', state: 'Indiana', lat: 39.35, lon: -86.667, population: 200, note: 'A West Fork landing in Owen County.', ships: { grain: 5, passengers: 5 } },
  { id: 'cloverdale-in', town: true, name: 'Cloverdale', state: 'Indiana', lat: 39.515, lon: -86.794, population: 100, note: 'A Putnam County village south of Greencastle.', ships: { grain: 5, passengers: 5 } },
  { id: 'bainbridge-in', town: true, name: 'Bainbridge', state: 'Indiana', lat: 39.761, lon: -86.812, population: 100, note: 'A Putnam County crossroads north of Greencastle.', ships: { grain: 5, passengers: 5 } },
  { id: 'ladoga', town: true, name: 'Ladoga', state: 'Indiana', lat: 39.914, lon: -86.801, population: 100, note: 'A Montgomery County village with a seminary.', ships: { grain: 5, passengers: 5 } },
  { id: 'waveland', town: true, name: 'Waveland', state: 'Indiana', lat: 39.877, lon: -87.044, population: 200, note: 'A Montgomery County village near the Shades of Sugar Creek.', ships: { grain: 5, passengers: 5 } },
  { id: 'clinton-in', town: true, port: 'river', industry: 'coal', name: 'Clinton', state: 'Indiana', lat: 39.657, lon: -87.398, population: 300, note: 'A Wabash landing over the Vermillion County coal.', ships: { coal: 10, grain: 5, passengers: 5 } },
  { id: 'perrysville', town: true, port: 'river', name: 'Perrysville', state: 'Indiana', lat: 40.052, lon: -87.433, population: 400, note: 'A Wabash landing in Vermillion County, busy with flatboats.', ships: { grain: 5, passengers: 5 } },
  { id: 'carlisle-in', town: true, name: 'Carlisle', state: 'Indiana', lat: 38.963, lon: -87.405, population: 300, note: 'An old Sullivan County village on the Vincennes road.', ships: { grain: 5, passengers: 5 } },
  { id: 'merom', town: true, port: 'river', name: 'Merom', state: 'Indiana', lat: 39.057, lon: -87.567, population: 300, note: 'A bluff over the Wabash, the old Sullivan County seat.', ships: { grain: 5, passengers: 5 } },
  { id: 'worthington-in', town: true, port: 'river', name: 'Worthington', state: 'Indiana', lat: 39.125, lon: -86.979, population: 200, note: 'A Greene County village at the forks of Eel River and the West Fork.', ships: { grain: 5, passengers: 5 } },
  { id: 'huntingburg', town: true, hilly: true, name: 'Huntingburg', state: 'Indiana', lat: 38.299, lon: -86.955, population: 50, note: 'Germans and brickyards in Dubois County.', ships: { grain: 5, passengers: 5 } },
  { id: 'owensville-in', town: true, name: 'Owensville', state: 'Indiana', lat: 38.272, lon: -87.688, population: 100, note: 'A Gibson County village west of Princeton.', ships: { grain: 5, passengers: 5 } },
  { id: 'troy-in', town: true, port: 'river', water: 'ohio', hilly: true, name: 'Troy', state: 'Indiana', lat: 37.995, lon: -86.798, population: 400, note: 'An old Perry County landing at the mouth of the Anderson.', ships: { grain: 5, passengers: 5 } },
  { id: 'middlebury-in', town: true, name: 'Middlebury', state: 'Indiana', lat: 41.675, lon: -85.706, population: 100, note: 'An Elkhart County village east of Goshen.', ships: { grain: 5, passengers: 5 } },
  { id: 'new-carlisle', town: true, name: 'New Carlisle', state: 'Indiana', lat: 41.7, lon: -86.509, population: 200, note: 'A St. Joseph County village on the road west to La Porte.', ships: { grain: 5, passengers: 5 } },
  { id: 'roanoke-in', town: true, water: 'canal', name: 'Roanoke', state: 'Indiana', lat: 40.962, lon: -85.373, population: 100, note: 'A Wabash and Erie Canal village in Huntington County.', ships: { grain: 5, passengers: 5 } },
  { id: 'north-manchester', town: true, name: 'North Manchester', state: 'Indiana', lat: 41.0, lon: -85.769, population: 200, note: 'Mills on the Eel River in Wabash County.', ships: { grain: 5, passengers: 5 } },
  { id: 'new-haven-in', town: true, water: 'canal', name: 'New Haven', state: 'Indiana', lat: 41.071, lon: -85.014, population: 50, note: 'A canal village on the Maumee below Fort Wayne.', ships: { grain: 5, passengers: 5 } },
  { id: 'montpelier-in', town: true, name: 'Montpelier', state: 'Indiana', lat: 40.554, lon: -85.277, population: 200, note: 'A Blackford County village on the Salamonie.', ships: { grain: 5, passengers: 5 } },
  { id: 'ridgeville-in', town: true, name: 'Ridgeville', state: 'Indiana', lat: 40.289, lon: -85.031, population: 100, note: 'A Randolph County village on the Mississinewa.', ships: { grain: 5, passengers: 5 } },
  { id: 'farmland', town: true, name: 'Farmland', state: 'Indiana', lat: 40.188, lon: -85.128, population: 100, note: 'A Randolph County village west of Winchester.', ships: { grain: 5, passengers: 5 } },
  { id: 'daleville', town: true, name: 'Daleville', state: 'Indiana', lat: 40.121, lon: -85.558, population: 100, note: 'A Delaware County village between Muncie and Anderson.', ships: { grain: 5, passengers: 5 } },
  { id: 'fortville', town: true, name: 'Fortville', state: 'Indiana', lat: 39.932, lon: -85.848, population: 50, note: 'A Hancock County crossroads north-east of the capital.', ships: { grain: 5, passengers: 5 } },
  { id: 'lewisville-in', town: true, name: 'Lewisville', state: 'Indiana', lat: 39.807, lon: -85.353, population: 300, note: 'A National Road village in Henry County.', ships: { grain: 5, passengers: 5 } },
  { id: 'brownsburg', town: true, name: 'Brownsburg', state: 'Indiana', lat: 39.843, lon: -86.398, population: 100, note: 'A Hendricks County crossroads north-west of the capital.', ships: { grain: 5, passengers: 5 } },
  { id: 'rossville-in', town: true, name: 'Rossville', state: 'Indiana', lat: 40.417, lon: -86.595, population: 100, note: 'A Clinton County village north of Frankfort.', ships: { grain: 5, passengers: 5 } },
  { id: 'greentown', town: true, name: 'Greentown', state: 'Indiana', lat: 40.478, lon: -85.967, population: 50, note: 'A Howard County village east of Kokomo.', ships: { grain: 5, passengers: 5 } },
  { id: 'cicero-in', town: true, name: 'Cicero', state: 'Indiana', lat: 40.124, lon: -86.013, population: 100, note: 'A Hamilton County village on Cicero Creek.', ships: { grain: 5, passengers: 5 } },
];

/**
 * The West in 1840 was poor and thinly peopled, and its railroads were
 * strap-iron lines through the woods. The traffic is scaled so that a
 * company's takings stand to its capital as they did: a good road earned
 * an eighth of its cost a year, and the Madison road for a few years
 * earned much more, being the only one.
 */
const TRAFFIC = 0.3;
const cities: City[] = [...listed, ...NEIGHBOUR_TOWNS].map((c) => (c.ships ? { ...c, ships: Object.fromEntries(Object.entries(c.ships).map(([k, v]) => [k, Math.round((v ?? 0) * TRAFFIC)])) } : c));

const barons: Baron[] = [
  {
    id: 'lanier', name: 'James F. D. Lanier', born: 1800, color: '#8c1d2a', cash: 350_000,
    blurb: 'Cashier and president of the Madison branch of the State Bank of Indiana, which kept its specie when every bank in the West suspended. Lawyer, pork merchant and the richest man on the Ohio between Cincinnati and Louisville.',
    aims: {
      aggression: 0.3, raiding: 0.6, building: 0.3, pooling: 0.8,
      targets: ['madison-indianapolis', 'jeffersonville', 'terre-haute-richmond', 'indiana-central'],
      summary: 'A banker before he is a railroad man. Lends to the roads that pay, buys into the roads that will, and means to sell Indiana railroad bonds in Wall Street when nobody else can.',
    },
  },
  {
    id: 'merrill', name: 'Samuel Merrill', born: 1792, color: '#d08a00', cash: 120_000,
    leaves: 1848, leavesMonth: 3, heir: 'brough',
    leavesText: 'Samuel Merrill gives up the presidency of the Madison and Indianapolis to John Brough, an Ohio newspaperman and canal commissioner who means to run it for money rather than for Madison.',
    takesOver: { railroad: 'madison-indianapolis', from: 'board', year: 1842, month: 2, text: 'The legislature, which cannot pay the interest on its bonds, hands the state\'s railroad to a company of Madison and Indianapolis men. Samuel Merrill, the old state treasurer, is its president. The company will finish the line to the capital, if it can raise the money, and pay the state for the rails it uses.' },
    blurb: 'Treasurer of the State of Indiana when the capital was moved to Indianapolis, who carted the treasury there in a wagon. A careful, pious man with a great deal of faith in the Madison road.',
    aims: {
      aggression: 0.3, raiding: 0.2, building: 0.9, pooling: 0.6,
      plans: [['madison-indianapolis', 'north-vernon', 'columbus'], ['madison-indianapolis', 'columbus', 'franklin'], ['madison-indianapolis', 'franklin', 'indianapolis']],
      summary: 'Means to carry the Madison road to Indianapolis, whatever it costs and however long it takes.',
    },
  },
  // The men of 1840 who want the state's route bonuses for roads of their own.
  {
    id: 'fletcher', name: 'Calvin Fletcher', born: 1798, color: '#5b6b1f', cash: 180_000,
    leaves: 1866, leavesMonth: 5,
    leavesText: 'Calvin Fletcher dies at Indianapolis, the town he came to as its first lawyer when it was a clearing in the woods.',
    blurb: 'A Vermont boy who walked to Indianapolis in 1821 and became its first lawyer, then a state senator and a director of the State Bank. He keeps a diary of every dollar and every sin, and owns half the farms round the capital.',
    aims: {
      aggression: 0.3, raiding: 0.3, building: 0.7, pooling: 0.7, bill: 'terre-haute-indianapolis',
      targets: ['terre-haute-richmond', 'indiana-central'],
      summary: 'Wants the capital joined to the Wabash at Terre Haute, at the state\'s expense if the legislature will vote it.',
    },
  },
  {
    id: 'guthrie', name: 'James Guthrie', born: 1792, color: '#1f4f7a', cash: 300_000,
    blurb: 'A Louisville lawyer, banker and land man, for years the master of the Kentucky legislature, who built the canal round the Falls and means Louisville to have the trade of Indiana. Indiana roads are as good as Kentucky ones to him, if they end at his ferry.',
    aims: {
      aggression: 0.5, raiding: 0.5, building: 0.6, pooling: 0.5, bill: 'jeffersonville-indianapolis',
      targets: ['jeffersonville', 'madison-indianapolis'],
      summary: 'Means to run a road from the Jeffersonville ferry to Indianapolis with the state\'s money, and so make Louisville Indiana\'s market town.',
    },
  },
  {
    id: 'fowler', name: 'Moses Fowler', born: 1815, color: '#9c4a1a', cash: 140_000,
    blurb: 'A young Lafayette dry-goods man who buys the farmers\' wheat and pork and ships them down the Wabash. He will be the richest banker and cattle king in that part of the state, and he wants Lafayette on Lake Michigan.',
    aims: {
      aggression: 0.4, raiding: 0.3, building: 0.8, pooling: 0.5, bill: 'lafayette-michigan-city',
      summary: 'Wants the Wabash grain carried north to the lake at Michigan City, with the state paying for the rails.',
    },
  },
  {
    id: 'hartpence', name: 'Abel Hartpence', born: 1796, color: '#6d2f5e', cash: 160_000,
    leaves: 1857, leavesMonth: 11,
    leavesText: 'Abel Hartpence, ruined in the panic, sells his stills and his railroad stock and leaves Lawrenceburg for Kansas.',
    blurb: 'A Lawrenceburg distiller and river merchant, a loud, open-handed man who has paid twice for grading on the Lawrenceburg road and seen it washed out both times. He means to have his line to the capital at last.',
    aims: {
      aggression: 0.6, raiding: 0.4, building: 0.7, pooling: 0.3, bill: 'lawrenceburg-indianapolis',
      targets: ['lawrenceburg-indianapolis'],
      summary: 'Wants the state\'s bonus for a road from Lawrenceburg to the capital, and does not much care who else gets hurt.',
    },
  },
  {
    id: 'brough', name: 'John Brough', born: 1811, heirOf: 'merrill', arrives: 1848, color: '#d08a00', cash: 150_000,
    leaves: 1863, leavesMonth: 10,
    leavesText: 'John Brough is elected Governor of Ohio over the Copperhead Vallandigham by a hundred thousand votes, and gives up his railroads to run the state.',
    blurb: 'A fat, shrewd Ohio editor and former state auditor. As president of the Madison road he squeezes it for every dollar of the through traffic, and he is already looking at the Bee Line from Indianapolis to the East.',
    aims: {
      aggression: 0.7, raiding: 0.6, building: 0.5, pooling: 0.4,
      targets: ['bellefontaine', 'jeffersonville', 'indiana-central'],
      plans: [['bellefontaine', 'indianapolis', 'union-city'], ['bellefontaine', 'union-city', 'bellefontaine']],
      summary: 'Charges the Madison road\'s monopoly prices while it lasts, and moves to the Bellefontaine line when it does not.',
    },
  },
  {
    id: 'rose', name: 'Chauncey Rose', born: 1794, arrives: 1847, color: '#21862f', cash: 300_000,
    arrivesText: 'Chauncey Rose of Terre Haute gets a charter for a railroad from Terre Haute to Richmond, by way of the capital, and puts his own money into it before he asks anyone else for theirs.',
    blurb: 'A Connecticut Yankee who came to the Wabash with nothing in 1818 and made a fortune in mills, pork and land. Shy, unmarried, close with a dollar and scrupulously honest. His road will be the best-paying in the state.',
    aims: {
      aggression: 0.3, raiding: 0.3, building: 0.8, pooling: 0.8,
      targets: ['evansville-illinois'],
      plans: [['terre-haute-richmond', 'terre-haute', 'mattoon']],
      summary: 'Builds one good road cheaply, runs it honestly and pays ten percent. Has no use for speculators.',
    },
  },
  {
    id: 'brooks', name: 'James Brooks', born: 1810, arrives: 1847, color: '#7a3db0', cash: 150_000,
    arrivesText: 'James Brooks of New Albany is elected president of the New Albany and Salem, a road chartered to run thirty-five miles into the knobs and meant to run three hundred, to Lake Michigan.',
    leaves: 1859, leavesMonth: 6,
    leavesText: 'James Brooks gives up the New Albany road, three hundred miles long and bankrupt, to its bondholders.',
    blurb: 'A New Albany merchant who believes a road from the Ohio to the lake will make his town greater than Louisville. It will cost more than the town is worth.',
    aims: {
      aggression: 0.5, raiding: 0.2, building: 1, pooling: 0.3,
      summary: 'Builds the New Albany road north a county at a time, borrowing for each one before the last is paid for.',
    },
  },
  {
    id: 'smith', name: 'Oliver H. Smith', born: 1794, arrives: 1848, color: '#0b8f8a', cash: 120_000,
    arrivesText: 'Oliver H. Smith, lately senator for Indiana, takes the chair of the Indianapolis and Bellefontaine, and sets out to sell its stock to the farmers along the line, a few shares at a time.',
    leaves: 1859, leavesMonth: 3,
    leavesText: 'Oliver H. Smith, ruined by the hard times, gives up his railroad interests and goes back to the law.',
    blurb: 'A Whig senator, a famous stump speaker and the author of half the railroad charters in the state. He has more faith than money.',
    aims: {
      aggression: 0.3, raiding: 0.1, building: 0.8, pooling: 0.7,
      summary: 'Sells railroad stock to every farmer between Indianapolis and the Ohio line, and builds as fast as they pay their notes.',
    },
  },
  // The eastern men.
  {
    id: 'litchfield', name: 'Elisha C. Litchfield', born: 1785, arrives: 1846, color: '#2f8fd8', cash: 1_200_000,
    arrivesText: 'Elisha Litchfield and his brothers, New York canal and railroad men, buy the Michigan Southern from the bankrupt State of Michigan for half a million dollars. They mean to run it to Chicago through Indiana.',
    takesOver: { railroad: 'michigan-southern', from: 'board', year: 1846, month: 12, text: 'The State of Michigan sells its Southern railroad to the Litchfields of New York. The road passes from the state\'s commissioners to its new owners on the last day of the year.' },
    leaves: 1858, leavesMonth: 4,
    leavesText: 'The Litchfields are put out of the Michigan Southern by its bondholders after the panic. A committee of New York creditors runs the road.',
    blurb: 'The eldest of the Litchfield brothers of Cazenovia, New York, who built canals and the Michigan Southern\'s money out of Wall Street. Hard, quick men.',
    aims: {
      aggression: 0.8, raiding: 0.5, building: 0.9, pooling: 0.3,
      targets: ['erie-kalamazoo'],
      plans: [['michigan-southern', 'adrian', 'hillsdale'], ['michigan-southern', 'hillsdale', 'elkhart'], ['michigan-southern', 'elkhart', 'south-bend'], ['michigan-southern', 'south-bend', 'laporte'], ['michigan-southern', 'laporte', 'chicago']],
      summary: 'Races the Michigan Central to Chicago, through northern Indiana if Indiana will give a charter and through anything else if it will not.',
    },
  },
  {
    id: 'forbes', name: 'John Murray Forbes', born: 1813, arrives: 1846, color: '#1d7a5a', cash: 2_000_000,
    arrivesText: 'John Murray Forbes and his Boston friends buy the Michigan Central from the State of Michigan for two millions, with Erastus Corning of Albany beside them, and set out to carry it to Chicago.',
    takesOver: { railroad: 'michigan-central', from: 'board', year: 1846, month: 9, text: 'The State of Michigan sells its Central railroad, Detroit to Kalamazoo, to John Murray Forbes and the Boston associates for two millions. The road is theirs from today.' },
    blurb: 'A Boston China trader who has decided the money of the future is in western railroads. Careful, patient, and rich.',
    aims: {
      aggression: 0.3, raiding: 0.3, building: 0.7, pooling: 0.9,
      targets: ['new-albany-salem'],
      plans: [['michigan-central', 'kalamazoo', 'niles'], ['michigan-central', 'niles', 'michigan-city'], ['michigan-central', 'michigan-city', 'chicago']],
      summary: 'Wants the Michigan Central in Chicago before the Michigan Southern, and will buy an Indiana charter to get there.',
    },
  },
  {
    id: 'thomson', name: 'J. Edgar Thomson', born: 1808, arrives: 1852, color: '#245c22', cash: 3_000_000,
    arrivesText: 'J. Edgar Thomson of the Pennsylvania Railroad, whose rails have just reached Pittsburgh across the Alleghenies, comes west to find the roads that will carry his traffic on to Chicago and St. Louis.',
    blurb: 'Chief engineer and now president of the Pennsylvania. A silent, methodical man who means his company to own its way to every city of the West.',
    aims: {
      aggression: 0.4, raiding: 0.9, building: 0.4, pooling: 0.6,
      targets: ['fort-wayne-chicago', 'ohio-indiana', 'columbus-piqua', 'cincinnati-chicago', 'indiana-central', 'jeffersonville', 'madison-indianapolis'],
      summary: 'Buys into every road between Pittsburgh and Chicago, and leases them when they fail.',
    },
  },
  {
    id: 'garrett', name: 'John W. Garrett', born: 1820, arrives: 1858, color: '#b45309', cash: 1_500_000,
    arrivesText: 'John W. Garrett, the new president of the Baltimore and Ohio, comes looking for a western outlet. The six-foot Ohio and Mississippi, bankrupt and for sale, would carry his trains from Cincinnati to St. Louis.',
    blurb: 'A Baltimore commission merchant\'s son who runs the B. & O. as if it were his own. Southern in his sympathies and a Union man when it counts.',
    aims: {
      aggression: 0.6, raiding: 0.7, building: 0.3, pooling: 0.4,
      targets: ['ohio-mississippi', 'cincinnati-hamilton-dayton'],
      summary: 'Wants the Ohio and Mississippi as the B. & O.\'s road to St. Louis, and will fight the Pennsylvania for every other road in southern Indiana.',
    },
  },
  {
    id: 'vanderbilt', name: 'Cornelius Vanderbilt', born: 1794, arrives: 1867, color: '#1747a6', cash: 6_000_000,
    arrivesText: 'Commodore Vanderbilt, master of the New York Central, turns his eyes west of Buffalo. The lake shore roads to Chicago, through Toledo and northern Indiana, are the Central\'s by right, he says.',
    blurb: 'The steamboat king who became the railroad king at seventy. He pays cash, holds on, and does not forgive.',
    aims: {
      aggression: 0.8, raiding: 1, building: 0.1, pooling: 0.5,
      targets: ['michigan-southern', 'erie-kalamazoo', 'michigan-central'],
      summary: 'Buys the roads from Toledo to Chicago and makes them the western end of the New York Central.',
    },
  },
];

const lines1840: Railroad[] = [
  {
    id: 'madison-indianapolis', name: 'Madison and Indianapolis Railroad', short: 'Madison & Indianapolis', gauge: 'standard', chartered: 1836,
    control: 'The State Board of Internal Improvements, which has run out of money', stock: 0.4 * M, bonds: 0, insiders: 0.05, condition: 0.55, costFactor: 1.35, localFactor: 1.2,
    segments: [{ from: 'madison', to: 'north-vernon', miles: 23 }],
    blurb: 'The state\'s railroad, the one work of the Mammoth Internal Improvement Act that will ever carry a train. Twenty-three miles of strap iron on stringers from the top of the Madison hill to North Vernon, and a cut and incline down the bluff to the river at a grade of one in seventeen, where the cars go down on a rope and come up behind horses.',
  },
  {
    id: 'lawrenceburg-indianapolis', name: 'Lawrenceburg and Indianapolis Railroad', short: 'Lawrenceburg & Indianapolis', gauge: 'standard', chartered: 1832,
    control: 'A Lawrenceburg board of distillers and merchants', stock: 0.25 * M, bonds: 0, insiders: 0.2, condition: 0.7,
    segments: [],
    blurb: 'Chartered in 1832, the first railroad charter in Indiana, and graded in places. Not a rail is laid. Its stock is worth what the next man thinks it is.',
  },
  {
    id: 'erie-kalamazoo', name: 'Erie and Kalamazoo Railroad', short: 'Erie & Kalamazoo', gauge: 'standard', chartered: 1833,
    control: 'A Toledo and Adrian board, with the Erie and Kalamazoo Bank behind it', stock: 0.35 * M, bonds: 0.05 * M, insiders: 0.2, condition: 0.45, costFactor: 1.15,
    segments: [{ from: 'toledo', to: 'adrian', miles: 33 }],
    blurb: 'The first railroad west of the Alleghenies, from the Maumee to Adrian. Its horse cars gave way to a locomotive, the Adrian, in 1837. The strap iron curls up through the floors of the cars, and the passengers call them snakeheads.',
  },
  {
    id: 'michigan-southern', name: 'Michigan Southern Railroad', short: 'Michigan Southern', gauge: 'standard', chartered: 1837,
    control: 'The State of Michigan, whose bonds are in default', stock: 0.9 * M, bonds: 0, insiders: 0.05, condition: 0.55,
    segments: [{ from: 'monroe', to: 'adrian', miles: 36 }],
    blurb: 'Built by the State of Michigan from Monroe to Adrian under its own improvement act, and stopped there when the money ran out. Its great rival, the state\'s Central road, is building west from Detroit.',
  },  {
    id: 'michigan-central', name: 'Michigan Central Railroad', short: 'Michigan Central', gauge: 'standard', chartered: 1837,
    control: 'The State of Michigan, whose bonds are in default', stock: 1.2 * M, bonds: 0, insiders: 0.05, condition: 0.6,
    segments: [{ from: 'detroit', to: 'ypsilanti', miles: 30 }, { from: 'ypsilanti', to: 'ann-arbor', miles: 8 }],
    blurb: 'The State of Michigan\'s Central road, open from Detroit to Ann Arbor on strap iron and building west for Kalamazoo and the lake as fast as a bankrupt state can pay for it.',
  },
  {
    id: 'little-miami', name: 'Little Miami Railroad', short: 'Little Miami', gauge: 'standard', chartered: 1836,
    control: 'A Cincinnati board, with the city\'s credit behind it', stock: 0.5 * M, bonds: 0, insiders: 0.15, condition: 0.8,
    segments: [],
    blurb: 'Chartered to run up the valley of the Little Miami from Cincinnati to Springfield, and there meet the Mad River road from the lake. Graded out of Cincinnati, and the iron is bought on the city\'s bonds.',
  },
  {
    id: 'mad-river', name: 'Mad River and Lake Erie Railroad', short: 'Mad River', gauge: 'standard', chartered: 1832,
    control: 'A Sandusky board, with Ohio state money in it', stock: 0.6 * M, bonds: 0, insiders: 0.15, condition: 0.6,
    segments: [{ from: 'sandusky-oh', to: 'bellevue-oh', miles: 16 }],
    blurb: 'The first railroad in Ohio, sixteen miles from Sandusky Bay to Bellevue, with a locomotive called the Sandusky. It means to reach Springfield and the Little Miami, and so make one line from the lake to the Ohio.',
  },
];

export const indiana1840: RailScenario = {
  id: 'indiana-1840',
  name: 'Railroad Fever',
  region: 'Indiana',
  startYear: 1840,
  endYear: 1869,
  startingCash: 100_000,
  buildCost: 0.5,
  opening: 'The state is bankrupt, the canals are half dug, and the only railroad in Indiana runs twenty-three miles out of Madison.',
  cities: [...cities, ...edgeTownsOf('indiana-1840')],
  edgeLines: edgeLinesOf('indiana-1840'),
  railroads: lines1840,
  barons,
  sourceNote: 'Routes follow the roads as they were chartered and built between 1840 and 1869. Capital, in dollars, is approximate, chosen to show each company\'s size against the others.',
};
