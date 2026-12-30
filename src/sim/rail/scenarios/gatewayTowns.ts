import type { City, Freight } from '../types';

// The towns of the Gateway to Chicago that Railroad Fever's close map of
// Indiana does not hold: the lake ports from Buffalo to Milwaukee, the Ohio
// country east of Columbus, the Illinois prairie, the lead mines of Galena and
// the river towns of Iowa. Each carries its census, in thousands, for 1840,
// 1850, 1860 and 1870; the scenario takes its people in 1847 from them.
//
// At the east edge of the map stand the trunk lines' far ends: New York by the
// Erie, Albany by the Central chain, Philadelphia and Baltimore. Nobody builds
// to them; the trunk lines arrive from them on their dates.

type Extra = Partial<Pick<City, 'port' | 'water' | 'hilly' | 'farBank' | 'ships' | 'draws' | 'industry' | 'edge'>>;
type Row = [id: string, name: string, state: string, lat: number, lon: number, census: [number, number, number, number], note: string, extra?: Extra];

const LAKE: Extra = { port: 'lake', water: 'lakes' };
const OHIO: Extra = { port: 'river', water: 'ohio' };
/** The upper Mississippi, a river of its own. */
const RIVER: Extra = { port: 'river', water: 'river' };
/** Across the Mississippi from the East. */
const IOWA: Extra = { ...RIVER, farBank: 'Mississippi River' };

const ROWS: Row[] = [
  // The trunk lines' far ends, off the east edge of the map.
  ['east-erie', 'New York, by the Erie', 'New York', 42.08, -78.42, [349, 612, 1080, 1338], 'New York and Brooklyn, four hundred and sixty miles east by the New York and Erie, which is building across the Southern Tier to Dunkirk on the lake.', { edge: true, hilly: true, water: 'canal', ships: { merchandise: 400, passengers: 300 }, draws: { grain: 1.5, livestock: 1 } }],
  ['east-central', 'Albany', 'New York', 42.98, -78.42, [34, 51, 62, 69], 'The head of the Hudson, three hundred miles east by the chain of little railroads along the Erie Canal, and beyond it Boston and New York.', { edge: true, water: 'canal', ships: { merchandise: 120, passengers: 150 }, draws: { grain: 1.2, livestock: 0.8 } }],
  ['east-pennsylvania', 'Philadelphia', 'Pennsylvania', 40.45, -78.42, [258, 409, 566, 674], 'Philadelphia, three hundred and fifty miles east over the Alleghenies. Its merchants have chartered the Pennsylvania Railroad to win back the western trade the Erie Canal took from them.', { edge: true, hilly: true, ships: { merchandise: 300, passengers: 200 }, draws: { grain: 0.8, livestock: 0.6 } }],
  ['east-baltimore', 'Baltimore', 'Maryland', 39.62, -78.42, [102, 169, 212, 267], 'Baltimore, by the Baltimore and Ohio, which has stood at Cumberland since 1842 waiting for money to cross the mountains to the Ohio.', { edge: true, hilly: true, ships: { merchandise: 150, passengers: 120 }, draws: { grain: 0.6, livestock: 0.4 } }],
  // Western New York, Pennsylvania and Virginia.
  ['buffalo', 'Buffalo', 'New York', 42.89, -78.88, [18.2, 42.3, 81.1, 117.7], 'The foot of Lake Erie and the head of the Erie Canal, where the grain of the West changes from lake boats to canal boats.', { ...LAKE, ships: { merchandise: 60, grain: 40, passengers: 120 }, draws: { grain: 0.6 } }],
  ['dunkirk', 'Dunkirk', 'New York', 42.48, -79.33, [0.5, 1, 4.8, 5.2], 'A harbor of a few houses on the lake, chosen by the New York and Erie for its western end because Buffalo would not have it.', LAKE],
  ['erie', 'Erie', 'Pennsylvania', 42.13, -80.09, [3.4, 5.9, 9.4, 19.6], 'Perry\'s harbor on Presque Isle Bay, Pennsylvania\'s only port on the lakes, and jealous of it.', { ...LAKE, ships: { merchandise: 20, grain: 15, passengers: 30 } }],
  ['meadville', 'Meadville', 'Pennsylvania', 41.64, -80.15, [1.3, 2.6, 3.7, 7.1], 'The Crawford County seat on French Creek, among hills where oil seeps into the springs.', { hilly: true }],
  ['pittsburgh', 'Pittsburgh', 'Pennsylvania', 40.44, -80.0, [31.2, 67.9, 77.9, 139], 'The iron city at the forks of the Ohio, with Allegheny across the river. Glass, iron, coal and steamboats, under a pall of smoke. The Pennsylvania canal and its incline planes bring Philadelphia\'s goods over the mountains to the wharf.', { ...OHIO, hilly: true, industry: 'iron', ships: { coal: 400, merchandise: 150, passengers: 120 }, draws: { livestock: 0.4 } }],
  ['wheeling', 'Wheeling', 'Virginia', 40.06, -80.72, [7.9, 11.4, 14.1, 19.3], 'Where the National Road crosses the Ohio, by the suspension bridge Pittsburgh is suing to pull down. The Baltimore and Ohio means to end here.', { ...OHIO, hilly: true, industry: 'coal', ships: { coal: 120, merchandise: 30, passengers: 30 } }],
  ['parkersburg', 'Parkersburg', 'Virginia', 39.27, -81.56, [1, 1.2, 2.5, 5.5], 'A landing at the mouth of the Little Kanawha, opposite Belpre.', { ...OHIO, hilly: true }],
  // The Western Reserve and eastern Ohio.
  ['cleveland', 'Cleveland', 'Ohio', 41.5, -81.69, [7.6, 21.1, 43.4, 92.8], 'The lake mouth of the Ohio Canal, on the Cuyahoga, and the Western Reserve\'s Yankee capital. Coal comes up the canal and wheat comes down it.', { ...LAKE, ships: { merchandise: 60, grain: 60, passengers: 60 }, draws: { coal: 0.4 } }],
  ['painesville', 'Painesville', 'Ohio', 41.72, -81.25, [1, 2, 2.6, 3.7], 'The Lake County seat on the Grand River, on the lake shore road east of Cleveland.'],
  ['ashtabula', 'Ashtabula', 'Ohio', 41.87, -80.79, [0.8, 1.2, 1.4, 2.3], 'A harbor at the mouth of the Ashtabula, the Reserve\'s nearest port to Pennsylvania.', LAKE],
  ['elyria', 'Elyria', 'Ohio', 41.37, -82.11, [0.8, 1.5, 1.6, 3], 'The Lorain County seat at the falls of the Black River.'],
  ['akron', 'Akron', 'Ohio', 41.08, -81.52, [1.7, 3.3, 3.5, 10], 'The summit of the Ohio Canal, a town of locks, mills and clay works.', { water: 'canal' }],
  ['youngstown', 'Youngstown', 'Ohio', 41.1, -80.65, [0.8, 1.2, 2.8, 8.1], 'A Mahoning valley village where blackband ore and block coal lie side by side, and the first furnaces are blown in.', { industry: 'iron', ships: { coal: 40 } }],
  ['alliance', 'Alliance', 'Ohio', 40.92, -81.11, [0.2, 0.5, 1.5, 3], 'Freedom and Williamsport, two Stark County hamlets on the line any road from Pittsburgh to the lake or the West must cross.'],
  ['canton', 'Canton', 'Ohio', 40.8, -81.38, [2.3, 2.6, 4, 8.7], 'The Stark County seat, wheat country and the reaper works.'],
  ['massillon', 'Massillon', 'Ohio', 40.8, -81.52, [1.4, 2.2, 3.8, 5.2], 'A canal town on the Tuscarawas, the great wheat market of eastern Ohio.', { water: 'canal', ships: { grain: 40, coal: 20 } }],
  ['wooster', 'Wooster', 'Ohio', 40.8, -81.94, [1.6, 2.8, 3, 5.4], 'The Wayne County seat in good wheat country.'],
  ['mansfield', 'Mansfield', 'Ohio', 40.76, -82.52, [1.3, 3.6, 4.6, 8], 'The Richland County seat on its hill, where the Sandusky road from the lake ends.'],
  ['mount-vernon-oh', 'Mount Vernon', 'Ohio', 40.39, -82.49, [2.4, 3.7, 4.8, 4.9], 'The Knox County seat on the Kokosing.'],
  ['newark-oh', 'Newark', 'Ohio', 40.06, -82.4, [2.7, 3.7, 4.7, 6.7], 'The Licking County seat on the Ohio Canal, by the great earthworks of the mound builders.', { water: 'canal' }],
  ['zanesville', 'Zanesville', 'Ohio', 39.94, -82.01, [4.8, 7.9, 9.2, 10], 'On the Muskingum where the National Road crosses it by the Y bridge. Pottery, glass and flour.', { hilly: true, ships: { merchandise: 20, grain: 30 } }],
  ['cambridge-oh', 'Cambridge', 'Ohio', 40.03, -81.59, [0.5, 1, 1.5, 2.1], 'The Guernsey County seat on the National Road, in hill country.', { hilly: true }],
  ['bellaire', 'Bellaire', 'Ohio', 39.99, -80.75, [0.2, 0.4, 1.1, 4], 'A ferry landing on the Ohio shore below Wheeling.', { ...OHIO, hilly: true }],
  ['steubenville', 'Steubenville', 'Ohio', 40.36, -80.63, [5.2, 6.1, 6.2, 8.1], 'Woolen mills and coal on the Ohio, the nearest Ohio river town to Pittsburgh.', { ...OHIO, hilly: true, industry: 'coal', ships: { coal: 60 } }],
  ['lancaster-oh', 'Lancaster', 'Ohio', 39.71, -82.6, [2.6, 3.5, 4.3, 4.7], 'The Fairfield County seat on the Hocking Canal.', { water: 'canal' }],
  ['marietta', 'Marietta', 'Ohio', 39.42, -81.45, [1.8, 3.2, 4.3, 5.2], 'The oldest town in Ohio, at the mouth of the Muskingum.', { ...OHIO, hilly: true }],
  // Michigan.
  ['pontiac-mi', 'Pontiac', 'Michigan', 42.64, -83.29, [1, 1.8, 2.6, 4.9], 'The Oakland County seat, twenty-five miles up a strap-iron railroad from Detroit.'],
  ['flint', 'Flint', 'Michigan', 43.01, -83.69, [0.3, 1.3, 2.9, 5.4], 'A lumbering village on the Flint River, at the edge of the pine.', { industry: 'lumber' }],
  ['lansing', 'Lansing', 'Michigan', 42.73, -84.55, [0.05, 1.2, 3.1, 5.2], 'A clearing in the woods on the Grand River, made the state capital in 1847 because no town could agree on any other.'],
  ['grand-rapids', 'Grand Rapids', 'Michigan', 42.96, -85.67, [0.5, 2.7, 8.1, 16.5], 'Mills and plaster beds at the rapids of the Grand, at the head of steamboats from the lake.', { industry: 'lumber' }],
  ['grand-haven', 'Grand Haven', 'Michigan', 43.06, -86.23, [0.2, 0.9, 1.6, 3.1], 'A sawmill harbor at the mouth of the Grand, where the river boats from Grand Rapids meet the lake schooners for Chicago and Milwaukee.', { ...LAKE, industry: 'lumber', ships: { merchandise: 10, passengers: 10 } }],
  ['muskegon', 'Muskegon', 'Michigan', 43.23, -86.25, [0.05, 0.4, 1.5, 6], 'A handful of sawmills on Muskegon Lake, behind a sandbar, at the edge of the greatest stand of white pine in Michigan.', { ...LAKE, industry: 'lumber' }],
  // Canada West, the peninsula between the lakes that the Great Western and the Grand Trunk cross on the short way from the East to Detroit.
  ['east-montreal', 'Montreal, by the Grand Trunk', 'Canada', 44.02, -78.42, [40, 57.7, 90.3, 107.2], 'Montreal, three hundred and thirty miles east along the north shore of Lake Ontario, the head of ocean navigation on the St. Lawrence and the Grand Trunk\'s home.', { edge: true, ships: { merchandise: 150, passengers: 100 }, draws: { grain: 0.6, livestock: 0.3 } }],
  ['toronto', 'Toronto', 'Canada', 43.65, -79.38, [14.2, 30.8, 44.8, 56.1], 'The capital and the wholesale town of Canada West, with its harbor on the lake and its back country of wheat farms.', { ...LAKE, ships: { merchandise: 40, grain: 40, passengers: 40 } }],
  ['hamilton', 'Hamilton', 'Canada', 43.25, -79.87, [3.4, 14.1, 19.1, 26.7], 'At the head of Lake Ontario, where Sir Allan MacNab\'s Great Western is to start for Detroit.', { ...LAKE, ships: { merchandise: 20, grain: 25, passengers: 20 } }],
  ['st-catharines', 'St. Catharines', 'Canada', 43.16, -79.24, [2.5, 4.4, 6.3, 7.9], 'Mills and shipyards on the Welland Canal, which carries the lake trade around the Falls.', { water: 'canal', ships: { grain: 15 } }],
  ['guelph', 'Guelph', 'Canada', 43.55, -80.25, [0.7, 1.9, 5.1, 6.9], 'The Canada Company\'s town on the Speed, among wheat farms and Scotch settlers.'],
  ['stratford-on', 'Stratford', 'Canada', 43.37, -80.98, [0.1, 0.6, 2.8, 4.3], 'A Canada Company clearing on the Avon in the Huron Tract, with a tavern called the Shakespeare.'],
  ['goderich', 'Goderich', 'Canada', 43.74, -81.71, [0.5, 1.3, 3.2, 4], 'The Canada Company\'s harbor on Lake Huron, at the mouth of the Maitland.', LAKE],
  ['london-on', 'London', 'Canada', 42.98, -81.25, [2.1, 7, 11.6, 15.8], 'The market of the western peninsula, on the Thames, and a garrison town since the rebellion of 1837.'],
  ['chatham-on', 'Chatham', 'Canada', 42.4, -82.19, [0.8, 2.1, 4.5, 5.9], 'A Thames River landing in the Kent County flats, where many who came north by the Underground Railroad settle.', { port: 'river' }],
  ['sarnia', 'Sarnia', 'Canada', 42.97, -82.4, [0.2, 0.8, 2.5, 2.9], 'A village at the foot of Lake Huron, across the St. Clair River from Port Huron in Michigan.', LAKE],
  // Illinois.
  ['springfield', 'Springfield', 'Illinois', 39.8, -89.65, [2.6, 4.5, 9.3, 17.4], 'The new state capital on the Sangamon prairie, where a lawyer named Lincoln has just gone to Congress.', { ships: { grain: 40, livestock: 15, passengers: 20 } }],
  ['jacksonville-il', 'Jacksonville', 'Illinois', 39.73, -90.23, [1.9, 2.7, 5.5, 9.2], 'The Morgan County seat, a Yankee college town on the prairie.'],
  ['meredosia', 'Meredosia', 'Illinois', 39.83, -90.56, [0.3, 0.4, 0.5, 0.6], 'A steamboat landing on the Illinois, where the state\'s Northern Cross railroad meets the river.', RIVER],
  ['peoria', 'Peoria', 'Illinois', 40.69, -89.59, [1.5, 5.1, 14, 22.8], 'Distilleries and packing houses on Peoria Lake, the Illinois River\'s busiest landing.', { ...RIVER, ships: { grain: 40, livestock: 15, passengers: 15 } }],
  ['quincy', 'Quincy', 'Illinois', 39.94, -91.41, [2.3, 6.9, 13.7, 24.1], 'A Mississippi landing above the bluffs, shipping pork and wheat down to St. Louis.', { ...RIVER, ships: { grain: 40, livestock: 20, passengers: 15 } }],
  ['galesburg', 'Galesburg', 'Illinois', 40.95, -90.37, [0.3, 0.9, 4.9, 10.2], 'A colony of Presbyterian abolitionists from New York, on the prairie between the Illinois and the Mississippi.'],
  ['bloomington-il', 'Bloomington', 'Illinois', 40.48, -88.99, [0.6, 1.6, 7.1, 14.6], 'The McLean County seat at the edge of the Blooming Grove, in the best corn land of the state.'],
  ['decatur-il', 'Decatur', 'Illinois', 39.84, -88.95, [0.3, 0.8, 3.8, 7.2], 'The Macon County seat on the Sangamon, a log village where the Lincolns first settled in Illinois.'],
  ['pana', 'Pana', 'Illinois', 39.39, -89.08, [0.05, 0.05, 1, 3], 'Open prairie in Christian County, where a road from the Wabash to Alton might cross another from Chicago to Cairo.'],
  ['ottawa-il', 'Ottawa', 'Illinois', 41.35, -88.84, [0.6, 3.2, 6.5, 7.7], 'The La Salle County seat at the meeting of the Fox and the Illinois, on the new canal from Chicago.', { water: 'canal' }],
  ['lasalle', 'La Salle', 'Illinois', 41.33, -89.09, [0.3, 3, 3.8, 5.2], 'The western end of the Illinois and Michigan Canal, where it meets the steamboats of the Illinois, with coal under the bluffs.', { water: 'canal', ships: { coal: 20 } }],
  ['mendota', 'Mendota', 'Illinois', 41.55, -89.12, [0.05, 0.1, 2, 3.5], 'Open prairie north of La Salle.'],
  ['dixon', 'Dixon', 'Illinois', 41.84, -89.48, [0.4, 1.1, 3.3, 4.1], 'Dixon\'s ferry on the Rock River, on the old road to the lead mines.'],
  ['rockford', 'Rockford', 'Illinois', 42.27, -89.09, [0.2, 2.1, 7, 11], 'Midway between Chicago and Galena at the ford of the Rock River, a mill town of New England men.'],
  ['freeport', 'Freeport', 'Illinois', 42.3, -89.62, [0.2, 1.4, 5.4, 7.9], 'The Stephenson County seat on the Pecatonica, a German farming country.'],
  ['rock-island', 'Rock Island', 'Illinois', 41.5, -90.57, [0.5, 1.7, 5.1, 7.9], 'Stephenson, a river town at the foot of the upper rapids, opposite Davenport, with the old army post on the island in the river.', RIVER],
  ['galena', 'Galena', 'Illinois', 42.42, -90.43, [1.8, 6, 8.2, 7], 'The lead mining capital of the upper Mississippi, a steamboat town richer than Chicago, which means to have a railroad to the lake.', { ...RIVER, hilly: true, ships: { merchandise: 30, passengers: 20 } }],
  ['alton', 'Alton', 'Illinois', 38.89, -90.18, [2.3, 3.6, 6.3, 8.7], 'A river town under the bluffs above the mouth of the Missouri, which means to take the Illinois trade from St. Louis.', RIVER],
  ['east-st-louis', 'Illinoistown', 'Illinois', 38.62, -90.15, [0.3, 0.6, 1.5, 5.6], 'Mud flats and ferry landings across the Mississippi from St. Louis, where every road from the East must stop until someone bridges the river.', RIVER],
  ['st-louis', 'St. Louis', 'Missouri', 38.63, -90.2, [16.5, 77.9, 160.8, 310.9], 'The metropolis of the West, on its levee of a hundred steamboats, with the fur trade, the Santa Fe trade and the whole of the upper rivers. A railroad from the East will have to bridge the Mississippi to reach it.', { ...IOWA, ships: { grain: 150, livestock: 50, merchandise: 60, passengers: 150 } }],
  ['centralia', 'Centralia', 'Illinois', 38.52, -89.13, [0.05, 0.05, 1.4, 3.2], 'Empty prairie in Marion County, where a railroad from Cairo might fork for Chicago and for Galena.'],
  ['vandalia', 'Vandalia', 'Illinois', 38.96, -89.09, [0.4, 0.6, 1, 2.1], 'The old state capital on the Kaskaskia, at the end of the National Road.'],
  ['cairo', 'Cairo', 'Illinois', 37.02, -89.19, [0.05, 0.2, 2.2, 6.3], 'A levee and a few houses at the meeting of the Ohio and the Mississippi, which its promoters say will be the greatest city of the West.', { port: 'river', water: 'ohio' }],
  // Wisconsin.
  ['milwaukee', 'Milwaukee', 'Wisconsin', 43.04, -87.91, [1.7, 20.1, 45.2, 71.4], 'A lake port of Germans and Yankees, which means to be Chicago\'s rival for the wheat of Wisconsin.', { ...LAKE, ships: { grain: 60, merchandise: 30, passengers: 40 } }],
  ['racine', 'Racine', 'Wisconsin', 42.73, -87.78, [0.3, 5.1, 7.8, 9.9], 'A lake harbor at the mouth of the Root River.', LAKE],
  ['kenosha', 'Kenosha', 'Wisconsin', 42.58, -87.82, [0.3, 3.5, 3.9, 4.3], 'Southport, a lake harbor on the road from Chicago to Milwaukee.', LAKE],
  ['waukesha', 'Waukesha', 'Wisconsin', 43.01, -88.23, [0.3, 1, 2.5, 2.6], 'Prairieville, the first stop west of Milwaukee.'],
  ['watertown-wi', 'Watertown', 'Wisconsin', 43.19, -88.73, [0.1, 1.5, 5.3, 7.6], 'A German town on the Rock River.'],
  ['janesville', 'Janesville', 'Wisconsin', 42.68, -89.02, [0.2, 3.5, 7.7, 8.8], 'The Rock County seat at the head of the Rock River prairies.'],
  ['beloit', 'Beloit', 'Wisconsin', 42.5, -89.03, [0.3, 2.7, 4.1, 4.4], 'A New England college village on the Rock River, at the Illinois line.'],
  ['madison-wi', 'Madison', 'Wisconsin', 43.07, -89.4, [0.2, 1.5, 6.6, 9.2], 'The territorial capital on its isthmus between two lakes.'],
  ['prairie-du-chien', 'Prairie du Chien', 'Wisconsin', 43.05, -91.14, [0.5, 1.4, 2.4, 2.7], 'The old French fur post at the mouth of the Wisconsin.', RIVER],
  // Iowa and Missouri.
  ['dubuque', 'Dubuque', 'Iowa', 42.5, -90.66, [1, 3.1, 13, 18.4], 'Julien Dubuque\'s lead mines, and a river town of miners and Irishmen.', { ...IOWA, ships: { grain: 20, merchandise: 15, passengers: 15 } }],
  ['clinton', 'Clinton', 'Iowa', 41.84, -90.2, [0.05, 0.1, 2.5, 6.1], 'New York City, Iowa, a town site at the narrows of the Mississippi, waiting for a railroad to make it worth something.', IOWA],
  ['davenport', 'Davenport', 'Iowa', 41.56, -90.6, [0.6, 1.8, 11.3, 20], 'A river town across from Rock Island, at the foot of the upper rapids, where a railroad bridge might one day cross.', { ...IOWA, ships: { grain: 30, passengers: 20 } }],
  ['muscatine', 'Muscatine', 'Iowa', 41.43, -91.07, [0.5, 2.5, 5.3, 6.7], 'Bloomington, a lumber and pork landing at the bend of the river.', IOWA],
  ['burlington', 'Burlington', 'Iowa', 40.81, -91.12, [1.3, 4.1, 6.7, 14.9], 'The first capital of Iowa territory, on its hills above the river.', { ...IOWA, ships: { grain: 20, passengers: 15 } }],
  ['fort-madison', 'Fort Madison', 'Iowa', 40.63, -91.33, [0.6, 1.5, 2.9, 4], 'The Lee County seat and the territorial penitentiary.', IOWA],
  ['keokuk', 'Keokuk', 'Iowa', 40.4, -91.4, [0.2, 2.5, 8.1, 12.8], 'At the foot of the Des Moines rapids, where every steamboat must lighter its cargo.', IOWA],
  ['iowa-city', 'Iowa City', 'Iowa', 41.66, -91.53, [0.3, 1.6, 5.2, 5.9], 'The capital of the new state, with its stone capitol on the Iowa River.'],
  ['cedar-rapids', 'Cedar Rapids', 'Iowa', 41.98, -91.67, [0.05, 0.4, 1.8, 5.9], 'A mill village at the rapids of the Cedar.'],
  ['mount-pleasant', 'Mount Pleasant', 'Iowa', 40.97, -91.55, [0.3, 1, 3, 4.2], 'The Henry County seat, on the old road west from Burlington.'],
  ['ottumwa', 'Ottumwa', 'Iowa', 41.02, -92.41, [0.05, 0.4, 1.6, 5.2], 'A town on the Des Moines, laid out on the new purchase in 1843.', { industry: 'coal' }],
  ['oskaloosa', 'Oskaloosa', 'Iowa', 41.3, -92.64, [0.05, 0.6, 2, 3.2], 'The Mahaska County seat, a Quaker town in coal country.'],
  ['newton-ia', 'Newton', 'Iowa', 41.7, -93.05, [0.05, 0.1, 0.8, 1.7], 'The Jasper County seat, a few cabins on the prairie.'],
  ['des-moines', 'Des Moines', 'Iowa', 41.59, -93.62, [0.05, 0.5, 3.8, 12], 'Fort Des Moines, abandoned by the dragoons in 1846, where the Raccoon meets the Des Moines.'],
  ['hannibal', 'Hannibal', 'Missouri', 39.71, -91.36, [2, 2.6, 6.5, 10.1], 'A pork and lumber landing on the Missouri shore, where a boy named Clemens is growing up.', IOWA],
];

/** How much a town ships, by its size, before the scenario scales traffic. */
function shipsFor(people: number): Partial<Record<Freight, number>> {
  const five = (n: number) => 5 * Math.round(n / 5);
  return {
    grain: Math.min(40, 5 + five(people / 50)),
    livestock: Math.max(5, Math.min(30, five(people / 60))),
    ...(people >= 1_500 ? { merchandise: Math.min(60, five(people / 100)) } : {}),
    passengers: Math.max(5, Math.min(60, five(people / 80))),
  };
}

/** People in a year between the censuses, as its share of the decade's growth. */
export function between(census: number[], years: number[], year: number): number {
  let k = years.findIndex((_, i) => i < years.length - 1 && year < years[i + 1]!);
  if (k < 0) k = years.length - 2;
  const t = (year - years[k]!) / (years[k + 1]! - years[k]!);
  return census[k]! * Math.pow(census[k + 1]! / census[k]!, t);
}

const round = (n: number) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : Math.max(50, Math.round(n / 100) * 100));

/** The Gateway's own towns, as cities of the map, with their people in 1847. */
export const GATEWAY_TOWNS: City[] = ROWS.map(([id, name, state, lat, lon, census, note, extra]) => {
  const population = round(between(census, [1840, 1850, 1860, 1870], 1847) * 1000);
  const { ships, ...rest } = extra ?? {};
  return { id, name, state, lat, lon, population, note, ...(population < 3_000 && !rest.edge ? { town: true } : {}), ...rest, ships: rest.edge ? ships ?? {} : { ...shipsFor(population), ...(ships ?? {}) } };
});

/** Their census, in thousands, for 1840, 1850, 1860 and 1870. */
export const GATEWAY_CENSUS: Record<string, number[]> = Object.fromEntries(ROWS.map((r) => [r[0], r[5]]));

/**
 * Towns cut from the Gateway map on 2026-12-28 because they crowded a bigger
 * neighbour a few miles off. Old saves that still name one get it back as a
 * town of their own (feverCutTowns.ts).
 */
export const GATEWAY_CUT = [
  'perrysburg', 'galion', 'shelby-oh', 'upper-sandusky', 'canton', 'troy-oh', 'bellaire',
  'mishawaka', 'goshen', 'wabash', 'delphi', 'anderson', 'noblesville', 'greenfield', 'brookville',
  'ypsilanti', 'tecumseh-mi', 'kenosha', 'beloit', 'fort-madison',
];
/** Cut towns whose people are counted with the neighbour they joined. */
export const GATEWAY_FOLDED: Record<string, string> = { galion: 'crestline' };

/**
 * A quarter of the Gateway's villages, cut on 2026-12-30 to thin out a crowded
 * map: the ones that stood closest to another village or a station. A line an
 * old save built to one keeps its stop's business (towns.ts).
 */
export const GATEWAY_CUT_VILLAGES: { name: string; at: [number, number] }[] = [
  { name: 'Ames', at: [-93.62, 42.03] }, { name: 'Bainbridge', at: [-86.812, 39.761] }, { name: 'Batavia', at: [-88.312, 41.85] },
  { name: 'Batavia', at: [-84.177, 39.077] }, { name: 'Batesville', at: [-85.222, 39.3] }, { name: 'Battle Ground', at: [-86.84, 40.51] },
  { name: 'Bellaire', at: [-80.75, 40.02] }, { name: 'Bellevue', at: [-82.84, 41.274] }, { name: 'Berrien Springs', at: [-86.355, 41.94] },
  { name: 'Brookville', at: [-85.01, 39.42] }, { name: 'Brownsburg', at: [-86.398, 39.843] }, { name: 'Brownstown', at: [-86.04, 38.88] },
  { name: 'Buchanan', at: [-86.361, 41.827] }, { name: 'Cannelton', at: [-86.744, 37.911] }, { name: 'Canton', at: [-81.38, 40.8] },
  { name: 'Carlisle', at: [-87.405, 38.963] }, { name: 'Carrollton', at: [-85.19, 38.675] }, { name: 'Celina', at: [-84.57, 40.549] },
  { name: 'Centreville', at: [-85.528, 41.93] }, { name: 'Champaign', at: [-88.24, 40.12] }, { name: 'Cicero', at: [-86.013, 40.124] },
  { name: 'Cloverdale', at: [-86.794, 39.515] }, { name: 'Cloverport', at: [-86.633, 37.833] }, { name: 'Constantine', at: [-85.669, 41.841] },
  { name: 'Covington', at: [-84.354, 40.117] }, { name: 'Crown Point', at: [-87.36, 41.42] }, { name: 'Daleville', at: [-85.558, 40.121] },
  { name: 'DeKalb', at: [-88.75, 41.93] }, { name: 'Delphi', at: [-86.68, 40.59] }, { name: 'Dexter', at: [-83.889, 42.338] },
  { name: 'Dowagiac', at: [-86.11, 41.98] }, { name: 'Dublin', at: [-85.209, 39.812] }, { name: 'Farmland', at: [-85.128, 40.188] },
  { name: 'Franklin', at: [-79.83, 41.4] }, { name: 'Front Royal', at: [-78.19, 38.92] }, { name: 'Galion', at: [-82.79, 40.734] },
  { name: 'Gallipolis', at: [-82.2, 38.81] }, { name: 'Genoa', at: [-88.693, 42.097] }, { name: 'Georgetown', at: [-87.636, 39.976] },
  { name: 'Germantown', at: [-84.37, 39.626] }, { name: 'Gordonsville', at: [-78.19, 38.14] }, { name: 'Goshen', at: [-85.83, 41.58] },
  { name: 'Grayville', at: [-87.993, 38.257] }, { name: 'Greentown', at: [-85.967, 40.478] }, { name: 'Greenwood', at: [-86.107, 39.614] },
  { name: 'Henderson', at: [-87.59, 37.836] }, { name: 'Homer', at: [-84.81, 42.146] }, { name: 'Huntingburg', at: [-86.955, 38.299] },
  { name: 'Jefferson', at: [-80.77, 41.74] }, { name: 'Jonesville', at: [-84.66, 41.984] }, { name: 'Kellogg', at: [-92.91, 41.72] },
  { name: 'Kent', at: [-81.36, 41.15] }, { name: 'Ladoga', at: [-86.801, 39.914] }, { name: 'Latrobe', at: [-79.38, 40.32] },
  { name: 'Lawrenceville', at: [-87.682, 38.729] }, { name: 'Lebanon', at: [-84.21, 39.435] }, { name: 'Lewisburg', at: [-76.88, 40.96] },
  { name: 'Lewistown', at: [-77.57, 40.6] }, { name: 'Lewisville', at: [-85.353, 39.807] }, { name: 'Libertyville', at: [-87.953, 42.283] },
  { name: 'Lockport', at: [-88.058, 41.589] }, { name: 'Manchester', at: [-83.61, 38.69] }, { name: 'Medina', at: [-78.39, 43.22] },
  { name: 'Merom', at: [-87.567, 39.057] }, { name: 'Miamisburg', at: [-84.28, 39.643] }, { name: 'Middlebury', at: [-85.706, 41.675] },
  { name: 'Middletown', at: [-84.385, 39.515] }, { name: 'Mishawaka', at: [-86.159, 41.662] }, { name: 'Mitchell', at: [-86.474, 38.733] },
  { name: 'Moline', at: [-90.52, 41.51] }, { name: 'Montpelier', at: [-85.277, 40.554] }, { name: 'Morristown', at: [-85.698, 39.673] },
  { name: 'Morrow', at: [-84.13, 39.354] }, { name: 'Naperville', at: [-88.147, 41.786] }, { name: 'Napoleon', at: [-85.33, 39.205] },
  { name: 'New Bremen', at: [-84.38, 40.437] }, { name: 'New Haven', at: [-85.014, 41.071] }, { name: 'Newburgh', at: [-87.405, 37.945] },
  { name: 'Oberlin', at: [-82.22, 41.29] }, { name: 'Oswego', at: [-88.351, 41.683] }, { name: 'Otsego', at: [-85.696, 42.46] },
  { name: 'Owensville', at: [-87.688, 38.272] }, { name: 'Paoli', at: [-86.47, 38.56] }, { name: 'Pekin', at: [-89.64, 40.57] },
  { name: 'Pendleton', at: [-85.747, 39.997] }, { name: 'Perrysburg', at: [-83.627, 41.557] }, { name: 'Perrysville', at: [-87.433, 40.052] },
  { name: 'Piedmont', at: [-79.05, 39.48] }, { name: 'Piketon', at: [-83.01, 39.068] }, { name: 'Plainfield', at: [-86.399, 39.704] },
  { name: 'Port Huron', at: [-82.42, 42.97] }, { name: 'Ridgeville', at: [-85.031, 40.289] }, { name: 'Ripley', at: [-83.845, 38.746] },
  { name: 'Rising Sun', at: [-84.85, 38.95] }, { name: 'Roanoke', at: [-85.373, 40.962] }, { name: 'Robinson', at: [-87.739, 39.005] },
  { name: 'Rockport', at: [-87.05, 37.88] }, { name: 'Saline', at: [-83.78, 42.167] }, { name: 'Sandwich', at: [-88.622, 41.646] },
  { name: 'Shelby', at: [-82.662, 40.882] }, { name: 'Spencer', at: [-86.76, 39.29] }, { name: 'St. Charles', at: [-88.31, 41.914] },
  { name: 'Tecumseh', at: [-83.945, 42.004] }, { name: 'Thorntown', at: [-86.607, 40.131] }, { name: 'Tippecanoe City', at: [-84.17, 39.96] },
  { name: 'Tolono', at: [-88.259, 39.986] }, { name: 'Troy', at: [-84.22, 40.035] }, { name: 'Tuscola', at: [-88.28, 39.8] },
  { name: 'Upper Sandusky', at: [-83.281, 40.827] }, { name: 'Wapakoneta', at: [-84.193, 40.568] }, { name: 'Wellington', at: [-82.22, 41.17] },
  { name: 'West Liberty', at: [-83.756, 40.252] }, { name: 'Westfield', at: [-86.128, 40.043] }, { name: 'Wheaton', at: [-88.107, 41.866] },
  { name: 'Williamsport', at: [-87.29, 40.29] }, { name: 'Winchester', at: [-84.98, 40.17] }, { name: 'Windsor', at: [-83.03, 42.31] },
  { name: 'Woodstock', at: [-80.75, 43.13] }, { name: 'Woodstock', at: [-88.448, 42.314] }, { name: 'Worthington', at: [-86.979, 39.125] },
  { name: 'Worthington', at: [-83.018, 40.093] }, { name: 'Ypsilanti', at: [-83.613, 42.241] },
];
