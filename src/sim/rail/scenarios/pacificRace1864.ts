import type { Baron, City, Railroad, RailScenario } from '../types';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// The race for the Pacific: the West, 1864 to 1880.
//
// In January 1864 the Union Pacific has a charter, a few hundred shareholders
// and not a mile of track. The Central Pacific has eighteen miles out of
// Sacramento and the whole Sierra Nevada in front of it. Congress has promised
// both of them government bonds for every mile they lay, and in July it will
// double their land and let them borrow ahead of the government. The Union
// Pacific's eastern end is fixed at Council Bluffs, on the Missouri, and no
// railroad from the East has reached the river yet. Five companies from
// Chicago and St. Louis mean to be the first, and every line across Iowa is
// racing for the junction with the road to California.
//
// Populations are rounded from the census of 1860; towns the census never
// counted, because they were not there, are given the few hundred people who
// were there when the railroad came. Mileages are close to the lines as they
// ran, and capital is approximate, to give each company its size against the
// others rather than to match one report.

const M = 1_000_000;

const cities: City[] = [
  // Lake Michigan and the Mississippi valley
  { id: 'chicago', industry: 'stockyards', name: 'Chicago', state: 'Illinois', lat: 41.88, lon: -87.63, population: 112_000, port: 'lake', west: true, water: 'lakes', note: 'The fastest-growing city in the country. Eleven railroads end here and none of them goes on. Whoever carries the West\'s grain and cattle brings it to Chicago, and whoever reaches the Pacific road first will bring it the trade of California.', ships: { grain: 1400, livestock: 330, merchandise: 260, passengers: 450 }, draws: { grain: 3, livestock: 3, coal: 1, merchandise: 2 } },
  { id: 'milwaukee', name: 'Milwaukee', state: 'Wisconsin', lat: 43.04, lon: -87.91, population: 45_000, port: 'lake', west: true, water: 'lakes', note: 'The greatest wheat port in the world, they say in Milwaukee, and they may be right. Alexander Mitchell\'s bank and Alexander Mitchell\'s railroad.', ships: { grain: 700, merchandise: 60, passengers: 140 }, draws: { grain: 1.2, coal: 0.4 } },
  { id: 'madison', name: 'Madison', state: 'Wisconsin', lat: 43.07, lon: -89.4, population: 6_600, west: true, note: 'The capital of Wisconsin, on its isthmus between two lakes.', ships: { grain: 60, passengers: 50 } },
  { id: 'freeport', name: 'Freeport', state: 'Illinois', lat: 42.3, lon: -89.62, population: 7_000, west: true, note: 'Where the Galena road from Chicago meets the Illinois Central\'s line to Dubuque.', ships: { grain: 80, livestock: 20, passengers: 40 } },
  { id: 'galesburg', name: 'Galesburg', state: 'Illinois', lat: 40.95, lon: -90.37, population: 5_000, west: true, note: 'A college town of Yankee settlers, and the Burlington\'s junction, where one line runs on to Burlington, the other to Quincy.', ships: { grain: 120, livestock: 40, passengers: 40 } },
  { id: 'quincy', name: 'Quincy', state: 'Illinois', lat: 39.94, lon: -91.41, population: 14_000, port: 'river', west: true, water: 'river', note: 'A river town on the Illinois bank. The Burlington ends here, and a ferry takes its cars across to the Hannibal and St. Joseph.', ships: { grain: 90, livestock: 40, merchandise: 30, passengers: 60 } },
  { id: 'la-crosse', industry: 'lumber', name: 'La Crosse', state: 'Wisconsin', lat: 43.81, lon: -91.25, population: 3_900, port: 'river', west: true, water: 'river', note: 'Sawmills at the mouth of the Black River, and the Milwaukee road\'s landing on the Mississippi. The steamers for St. Paul leave from here.', ships: { grain: 60, merchandise: 20, passengers: 40 } },
  { id: 'prairie-du-chien', name: 'Prairie du Chien', state: 'Wisconsin', lat: 43.05, lon: -91.14, population: 2_400, port: 'river', west: true, water: 'river', note: 'An old fur-trading post. Cars cross to McGregor, Iowa, on a pontoon bridge in summer and on the ice in winter.', ships: { grain: 50, passengers: 20 } },
  { id: 'st-paul', name: 'St. Paul', state: 'Minnesota', lat: 44.95, lon: -93.09, population: 13_000, port: 'river', west: true, water: 'river', note: 'With St. Anthony and the mills at the falls. The head of navigation on the Mississippi, and no railroad yet joins it to the East.', ships: { grain: 120, merchandise: 30, passengers: 80 }, draws: { merchandise: 1, coal: 0.5 } },
  { id: 'duluth', town: true, industry: 'lumber', name: 'Duluth', state: 'Minnesota', lat: 46.79, lon: -92.1, population: 200, port: 'lake', west: true, water: 'lakes', note: 'A few cabins at the head of Lake Superior. Jay Cooke means to make it the Zenith City of the Unsalted Seas and the eastern end of the Northern Pacific.', ships: { passengers: 10 } },
  { id: 'st-louis', farBank: 'Mississippi River', name: 'St. Louis', state: 'Missouri', lat: 38.63, lon: -90.2, population: 161_000, port: 'river', west: true, water: 'ohio', note: 'The river city, the old gateway to the West, and Chicago\'s rival for its trade. Its roads run west across Missouri, but no bridge crosses the Mississippi to the East.', ships: { grain: 380, livestock: 110, merchandise: 220, passengers: 450 }, draws: { grain: 1.5, livestock: 1.5, coal: 1, merchandise: 1 } },

  // Iowa
  { id: 'dubuque', farBank: 'Mississippi River', name: 'Dubuque', state: 'Iowa', lat: 42.5, lon: -90.66, population: 13_000, port: 'river', west: true, water: 'river', note: 'Lead mines in the bluffs and the oldest town in Iowa. Its railroad runs west toward Sioux City and stops at Cedar Falls.', ships: { grain: 80, merchandise: 30, passengers: 60 } },
  { id: 'clinton', farBank: 'Mississippi River', name: 'Clinton', state: 'Iowa', lat: 41.84, lon: -90.19, population: 2_500, port: 'river', west: true, water: 'river', note: 'Sawmills and the North Western\'s crossing. The bridge from Fulton opens in January 1865.', ships: { grain: 40, passengers: 20 } },
  { id: 'davenport', farBank: 'Mississippi River', name: 'Davenport', state: 'Iowa', lat: 41.52, lon: -90.58, population: 16_000, port: 'river', west: true, water: 'river', note: 'With Rock Island across the river. The first bridge over the Mississippi was built here in 1856. The steamboat men sued, and Abraham Lincoln won the case for the railroad.', ships: { grain: 110, merchandise: 30, passengers: 70 } },
  { id: 'burlington', farBank: 'Mississippi River', name: 'Burlington', state: 'Iowa', lat: 40.81, lon: -91.11, population: 6_700, port: 'river', west: true, water: 'river', note: 'The Boston men\'s crossing, with the Chicago, Burlington and Quincy on the Illinois shore, the Burlington and Missouri River on this one, and a ferry between.', ships: { grain: 70, livestock: 20, passengers: 40 } },
  { id: 'iowa-city', name: 'Iowa City', state: 'Iowa', lat: 41.66, lon: -91.53, population: 5_200, west: true, note: 'The old capital and the end of the Mississippi and Missouri, stopped here since 1856 for want of money.', ships: { grain: 70, livestock: 30, passengers: 40 } },
  { id: 'cedar-rapids', name: 'Cedar Rapids', state: 'Iowa', lat: 41.98, lon: -91.67, population: 1_800, west: true, note: 'A mill town on the Cedar, where John Blair\'s Cedar Rapids and Missouri River begins its run for Council Bluffs.', ships: { grain: 60, passengers: 20 } },
  { id: 'cedar-falls', name: 'Cedar Falls', state: 'Iowa', lat: 42.53, lon: -92.45, population: 1_600, west: true, note: 'The end of the Dubuque and Sioux City, a hundred miles out and two hundred short.', ships: { grain: 50, passengers: 15 } },
  { id: 'marshalltown', name: 'Marshalltown', state: 'Iowa', lat: 42.05, lon: -92.91, population: 1_000, west: true, note: 'A county seat on the prairie, and the end of Blair\'s track.', ships: { grain: 50, livestock: 20, passengers: 15 } },
  { id: 'boone', town: true, industry: 'coal', name: 'Boone', state: 'Iowa', lat: 42.06, lon: -93.88, population: 400, west: true, note: 'A coal bank above the Des Moines River, where Blair will lay out a town of his own when his track arrives.', ships: { coal: 60 } },
  { id: 'denison', town: true, name: 'Denison', state: 'Iowa', lat: 42.02, lon: -95.36, population: 200, west: true, note: 'A town site on the Boyer, with a land office and a hotel waiting for the railroad.', ships: { grain: 10 } },
  { id: 'des-moines', industry: 'coal', name: 'Des Moines', state: 'Iowa', lat: 41.59, lon: -93.62, population: 3_900, west: true, note: 'The new capital of Iowa, with coal under it, and no railroad at all.', ships: { grain: 60, coal: 50, passengers: 30 }, draws: { merchandise: 1 } },
  { id: 'fort-dodge', town: true, name: 'Fort Dodge', state: 'Iowa', lat: 42.5, lon: -94.17, population: 900, west: true, note: 'A frontier town on the Des Moines, with gypsum beds and the stage road to Sioux City.', ships: { grain: 15 } },
  { id: 'sioux-city', name: 'Sioux City', state: 'Iowa', lat: 42.5, lon: -96.4, population: 800, port: 'river', west: true, water: 'river', note: 'A steamboat landing at the mouth of the Big Sioux. The boats for Fort Benton and the Montana gold fields leave from here, and Congress has granted a branch of the Pacific road to it.', ships: { passengers: 15 }, draws: { merchandise: 1 } },
  { id: 'council-bluffs', name: 'Council Bluffs', state: 'Iowa', lat: 41.26, lon: -95.86, population: 2_000, port: 'river', west: true, water: 'river', note: 'President Lincoln has fixed the eastern end of the Union Pacific here, on the Iowa bank of the Missouri. Every road across Iowa is racing for it, and the first to arrive gets the Pacific trade.', ships: { grain: 20, passengers: 20 } },
  { id: 'ottumwa', industry: 'coal', name: 'Ottumwa', state: 'Iowa', lat: 41.02, lon: -92.41, population: 1_600, west: true, note: 'Coal and pork packing on the Des Moines, where the Burlington and Missouri River has stopped to gather its strength.', ships: { grain: 40, coal: 40, livestock: 20, passengers: 15 } },
  { id: 'chariton', town: true, name: 'Chariton', state: 'Iowa', lat: 41.01, lon: -93.31, population: 900, west: true, note: 'A county seat on the old Mormon trail across southern Iowa.', ships: { grain: 15, livestock: 10 } },
  { id: 'red-oak', town: true, name: 'Red Oak', state: 'Iowa', lat: 41.01, lon: -95.23, population: 200, west: true, note: 'A crossroads on the Nishnabotna, a day\'s ride from the Missouri.', ships: { grain: 10 } },

  // Missouri
  { id: 'hannibal', farBank: 'Mississippi River', name: 'Hannibal', state: 'Missouri', lat: 39.71, lon: -91.36, population: 6_500, port: 'river', west: true, water: 'river', note: 'Mark Twain\'s town, and the start of the Hannibal and St. Joseph, the first railroad across Missouri. The Pony Express mail rode its trains.', ships: { grain: 50, livestock: 30, passengers: 40 } },
  { id: 'macon', name: 'Macon', state: 'Missouri', lat: 39.74, lon: -92.47, population: 1_000, west: true, note: 'Where the North Missouri from St. Louis crosses the Hannibal and St. Joseph.', ships: { grain: 20, coal: 20, passengers: 10 } },
  { id: 'cameron', town: true, name: 'Cameron', state: 'Missouri', lat: 39.74, lon: -94.24, population: 400, west: true, note: 'A station on the Hannibal and St. Joseph, fifty miles north of Kansas City by the shortest line.', ships: { grain: 15 } },
  { id: 'st-joseph', name: 'St. Joseph', state: 'Missouri', lat: 39.77, lon: -94.85, population: 8_900, port: 'river', west: true, water: 'river', note: 'Where the Pony Express began and the railroad ends. Outfitters for the Colorado mines and the road to Salt Lake.', ships: { grain: 40, livestock: 30, merchandise: 30, passengers: 50 }, draws: { merchandise: 1 } },
  { id: 'kansas-city', industry: 'stockyards', name: 'Kansas City', state: 'Missouri', lat: 39.1, lon: -94.58, population: 4_400, port: 'river', west: true, water: 'river', note: 'A steamboat landing at the mouth of the Kansas, with Wyandotte across the river. Leavenworth is three times its size, but Kansas City\'s men mean to have the first bridge over the Missouri.', ships: { grain: 30, livestock: 40, merchandise: 30, passengers: 40 }, draws: { livestock: 1.5, merchandise: 1 } },
  { id: 'sedalia', name: 'Sedalia', state: 'Missouri', lat: 38.7, lon: -93.23, population: 1_000, west: true, note: 'The end of the Pacific Railroad of Missouri since 1861. The war stopped the line here, ninety miles short of Kansas City.', ships: { grain: 30, livestock: 30, passengers: 15 } },
  { id: 'jefferson-city', name: 'Jefferson City', state: 'Missouri', lat: 38.58, lon: -92.17, population: 3_100, port: 'river', west: true, water: 'river', note: 'The capital of Missouri, on the river bluffs. The state built the Pacific Railroad with its bonds, and lost the bonds when the road defaulted.', ships: { grain: 30, passengers: 30 } },

  // Kansas and Nebraska
  { id: 'atchison', farBank: 'Missouri River', name: 'Atchison', state: 'Kansas', lat: 39.56, lon: -95.12, population: 2_600, port: 'river', west: true, water: 'river', note: 'Senator Pomeroy\'s town, where the freight wagons leave for Denver and the Overland stage for Salt Lake. The Atchison and Pike\'s Peak is a branch of the Pacific road by Act of Congress.', ships: { merchandise: 30, passengers: 30 }, draws: { merchandise: 1 } },
  { id: 'leavenworth', farBank: 'Missouri River', name: 'Leavenworth', state: 'Kansas', lat: 39.31, lon: -94.92, population: 7_400, port: 'river', west: true, water: 'river', note: 'The largest town in Kansas, beside the fort, and the headquarters of the freighting firms that haul for the Army across the plains.', ships: { merchandise: 40, livestock: 20, passengers: 50 }, draws: { merchandise: 1 } },
  { id: 'lawrence', name: 'Lawrence', state: 'Kansas', lat: 38.97, lon: -95.24, population: 1_600, west: true, note: 'The free-state town Quantrill burned in August 1863. It is building again in brick.', ships: { grain: 20, passengers: 15 } },
  { id: 'topeka', name: 'Topeka', state: 'Kansas', lat: 39.05, lon: -95.68, population: 800, west: true, note: 'The capital of Kansas, and the home of Cyrus Holliday, who has chartered a railroad from here to Santa Fe and has no money to build it.', ships: { grain: 15, passengers: 10 } },
  { id: 'junction-city', town: true, name: 'Junction City', state: 'Kansas', lat: 39.03, lon: -96.83, population: 500, west: true, note: 'Beside Fort Riley, where the Smoky Hill and the Republican join to make the Kansas.', ships: { livestock: 10 } },
  { id: 'abilene', town: true, industry: 'stockyards', name: 'Abilene', state: 'Kansas', lat: 38.92, lon: -97.21, population: 100, west: true, note: 'A dozen log huts and a saloon. A man named McCoy thinks the Texas herds could be driven here to meet a railroad.', ships: { livestock: 20 } },
  { id: 'salina', town: true, name: 'Salina', state: 'Kansas', lat: 38.84, lon: -97.61, population: 200, west: true, note: 'A trading post on the Smoky Hill, at the edge of the buffalo range.', ships: { grain: 5 } },
  { id: 'hays', town: true, name: 'Hays', state: 'Kansas', lat: 38.88, lon: -99.33, population: 100, west: true, note: 'Fort Hays, on the Smoky Hill trail, where the short grass begins.', ships: { livestock: 5 } },
  { id: 'emporia', town: true, name: 'Emporia', state: 'Kansas', lat: 38.4, lon: -96.18, population: 500, west: true, note: 'A Yankee town on the Neosho, with the Santa Fe trail to the south of it.', ships: { grain: 10, livestock: 10 } },
  { id: 'newton', town: true, industry: 'stockyards', name: 'Newton', state: 'Kansas', lat: 38.05, lon: -97.35, population: 100, west: true, note: 'Open prairie on the Chisholm Trail, where the Texas herds go north.', ships: { livestock: 15 } },
  { id: 'wichita', town: true, name: 'Wichita', state: 'Kansas', lat: 37.69, lon: -97.34, population: 100, west: true, note: 'A trading house among the grass lodges of the Wichita people, at the mouth of the Little Arkansas.', ships: { livestock: 10 } },
  { id: 'dodge-city', town: true, industry: 'stockyards', name: 'Dodge City', state: 'Kansas', lat: 37.75, lon: -100.02, population: 100, west: true, note: 'Fort Dodge, on the Arkansas, and the buffalo hunters\' camps. The wickedest little city in America, when it gets going.', ships: { livestock: 10 } },
  { id: 'waterville', town: true, name: 'Waterville', state: 'Kansas', lat: 39.69, lon: -96.75, population: 100, west: true, note: 'On the Little Blue, a hundred miles out from Atchison, as far as the government will pay for the Central Branch.', ships: { grain: 5 } },
  { id: 'omaha', farBank: 'Missouri River', name: 'Omaha', state: 'Nebraska', lat: 41.26, lon: -95.94, population: 1_900, port: 'river', west: true, water: 'river', note: 'The capital of Nebraska Territory, on the west bank across from Council Bluffs. The Union Pacific will start its track here and ferry its cars over the river until someone builds a bridge.', ships: { merchandise: 20, passengers: 30 }, draws: { merchandise: 1.5 } },
  { id: 'plattsmouth', town: true, farBank: 'Missouri River', name: 'Plattsmouth', state: 'Nebraska', lat: 41.01, lon: -95.88, population: 500, port: 'river', west: true, water: 'river', note: 'At the mouth of the Platte, where the Burlington men mean to cross the Missouri and build up the Platte valley on their own.', ships: { grain: 10 } },
  { id: 'lincoln', town: true, name: 'Lincoln', state: 'Nebraska', lat: 40.81, lon: -96.7, population: 100, west: true, note: 'The salt basin of Lancaster, chosen in 1867 as the capital of the new state and named for the dead President.', ships: { grain: 10 } },
  { id: 'columbus-ne', town: true, name: 'Columbus', state: 'Nebraska', lat: 41.43, lon: -97.37, population: 300, west: true, note: 'A settlement at the forks of the Loup and the Platte, on the old Mormon road west.', ships: { grain: 10 } },
  { id: 'kearney', town: true, name: 'Kearney', state: 'Nebraska', lat: 40.7, lon: -99.08, population: 100, west: true, note: 'Fort Kearny, on the Platte, where the trails from the Missouri landings meet and run on together.', ships: { livestock: 5 } },
  { id: 'north-platte', town: true, name: 'North Platte', state: 'Nebraska', lat: 41.12, lon: -100.77, population: 100, west: true, note: 'The forks of the Platte, three hundred miles out, and nothing there yet but grass.', ships: { livestock: 5 } },

  // Colorado and Wyoming
  { id: 'julesburg', town: true, name: 'Julesburg', state: 'Colorado', lat: 40.99, lon: -102.26, population: 100, west: true, note: 'An Overland stage station on the South Platte, burned by the Cheyenne in 1865. The Union Pacific\'s end of track will make it hell on wheels for a summer.', ships: { livestock: 5 } },
  { id: 'kit-carson', town: true, name: 'Kit Carson', state: 'Colorado', lat: 38.76, lon: -102.79, population: 50, west: true, note: 'A water stop on Sand Creek, on the stage road from the Smoky Hill to Denver.', ships: { livestock: 5 } },
  { id: 'denver', name: 'Denver', state: 'Colorado', lat: 39.74, lon: -104.99, population: 4_700, west: true, note: 'The gold camp of 1859, already a city of brick. The Union Pacific\'s surveyors have passed it by for the Wyoming hills, and Denver\'s men mean to build their own road to meet it.', ships: { merchandise: 20, passengers: 30 }, draws: { merchandise: 3, coal: 1 } },
  { id: 'pueblo', town: true, name: 'Pueblo', state: 'Colorado', lat: 38.25, lon: -104.61, population: 400, west: true, note: 'An adobe town on the Arkansas, below the Rockies, where the roads for Santa Fe and the mountains part.', ships: { livestock: 10 } },
  { id: 'trinidad', town: true, hilly: true, industry: 'coal', name: 'Trinidad', state: 'Colorado', lat: 37.17, lon: -104.5, population: 400, west: true, note: 'A Mexican town at the foot of Raton Pass, with coal in the hills around it. Whoever holds the pass holds the way to New Mexico.', ships: { coal: 30 } },
  { id: 'cheyenne', town: true, name: 'Cheyenne', state: 'Wyoming', lat: 41.14, lon: -104.82, population: 100, west: true, note: 'Open prairie on Crow Creek at the foot of the Black Hills of Wyoming, where General Dodge has staked out a division town on paper.', ships: { livestock: 10 }, draws: { merchandise: 1 } },
  { id: 'laramie', town: true, hilly: true, name: 'Laramie', state: 'Wyoming', lat: 41.31, lon: -105.59, population: 100, west: true, note: 'The high plains beyond Sherman summit, eight thousand feet up and the hardest grade on the road from the East.', ships: { livestock: 5 } },
  { id: 'rawlins', town: true, hilly: true, industry: 'coal', name: 'Rawlins', state: 'Wyoming', lat: 41.79, lon: -107.24, population: 100, west: true, note: 'A spring in the Red Desert, on the Continental Divide, with coal at Carbon nearby.', ships: { coal: 40 } },
  { id: 'green-river', town: true, hilly: true, industry: 'coal', name: 'Green River', state: 'Wyoming', lat: 41.53, lon: -109.47, population: 100, west: true, note: 'Castle rocks over the Green River crossing, with the coal of Rock Springs fifteen miles east.', ships: { coal: 60 } },

  // Utah and Nevada
  { id: 'ogden', hilly: true, name: 'Ogden', state: 'Utah', lat: 41.22, lon: -111.97, population: 1_500, west: true, note: 'A Mormon town at the mouth of Weber canyon. Brigham Young wants the Pacific road to come through Salt Lake City, and will grade it for either company that pays.', ships: { grain: 10, passengers: 10 } },
  { id: 'salt-lake-city', name: 'Salt Lake City', state: 'Utah', lat: 40.76, lon: -111.89, population: 8_200, west: true, note: 'The Saints\' city, laid out in wide blocks by Brigham Young, who rules the territory and owns a good part of it.', ships: { grain: 20, merchandise: 20, passengers: 30 }, draws: { merchandise: 2 } },
  { id: 'promontory', town: true, hilly: true, name: 'Promontory', state: 'Utah', lat: 41.62, lon: -112.55, population: 50, west: true, note: 'A summit in the hills north of the Great Salt Lake, with sagebrush, a spring, and nobody living there at all.' },
  { id: 'elko', town: true, name: 'Elko', state: 'Nevada', lat: 40.83, lon: -115.76, population: 50, west: true, note: 'A camp on the Humboldt River, which the emigrant wagons follow across Nevada.', ships: { livestock: 5 } },
  { id: 'winnemucca', town: true, name: 'Winnemucca', state: 'Nevada', lat: 40.97, lon: -117.74, population: 100, west: true, note: 'French Ford on the Humboldt, a trading post for the mines in the ranges to the north.', ships: { livestock: 5 } },
  { id: 'reno', town: true, name: 'Reno', state: 'Nevada', lat: 39.53, lon: -119.81, population: 100, west: true, note: 'Lake\'s Crossing on the Truckee River, at the foot of the Sierra and the edge of the desert.', draws: { merchandise: 1 } },
  { id: 'virginia-city', hilly: true, name: 'Virginia City', state: 'Nevada', lat: 39.31, lon: -119.65, population: 4_000, west: true, note: 'The Comstock Lode. Silver mines a thousand feet deep under a town of saloons and stock brokers, with every timber and every barrel of flour hauled over the Sierra by wagon.', ships: { merchandise: 30, passengers: 30 }, draws: { merchandise: 3, coal: 1 } },

  // California
  { id: 'truckee', town: true, hilly: true, industry: 'lumber', name: 'Truckee', state: 'California', lat: 39.33, lon: -120.18, population: 100, west: true, note: 'Sawmills below Donner Pass, where the snow lies twenty feet deep in a hard winter. The Central Pacific must tunnel through the granite above it.', ships: { merchandise: 10 } },
  { id: 'colfax', town: true, hilly: true, name: 'Colfax', state: 'California', lat: 39.1, lon: -120.95, population: 100, west: true, note: 'Illinoistown, on the ridge above the American River canyon, where the Sierra begins in earnest.', ships: { merchandise: 5 } },
  { id: 'newcastle', town: true, name: 'Newcastle', state: 'California', lat: 38.87, lon: -121.13, population: 200, west: true, note: 'A foothill mining camp, thirty-one miles out of Sacramento, the Central Pacific\'s end of track in its first summer.', ships: { merchandise: 5 } },
  { id: 'sacramento', name: 'Sacramento', state: 'California', lat: 38.58, lon: -121.49, population: 14_000, port: 'river', west: true, water: 'river', waterway: 'sacramento', note: 'The capital of California and the stores of the Big Four, Huntington and Hopkins\'s hardware, Stanford\'s groceries, Crocker\'s dry goods. Their Central Pacific starts from the levee, and the river steamers carry everything to San Francisco.', ships: { grain: 60, merchandise: 60, passengers: 80 }, draws: { merchandise: 1.5 } },
  { id: 'folsom', name: 'Folsom', state: 'California', lat: 38.68, lon: -121.18, population: 1_000, west: true, note: 'The end of the Sacramento Valley Railroad, the first in California, and the start of the wagon road to the Comstock.', ships: { merchandise: 10, passengers: 10 } },
  { id: 'marysville', name: 'Marysville', state: 'California', lat: 39.15, lon: -121.59, population: 4_700, port: 'river', west: true, water: 'river', waterway: 'sacramento', note: 'The gold rush town where the Feather meets the Yuba, outfitting the northern mines.', ships: { grain: 40, merchandise: 20, passengers: 30 } },
  { id: 'redding', town: true, name: 'Redding', state: 'California', lat: 40.59, lon: -122.39, population: 100, west: true, note: 'The head of the Sacramento valley. Beyond it the road to Oregon climbs over the Siskiyous.', ships: { grain: 5 } },
  { id: 'stockton', name: 'Stockton', state: 'California', lat: 37.96, lon: -121.29, population: 3_700, port: 'river', west: true, water: 'river', waterway: 'sacramento', note: 'A river port for the southern mines and the wheat of the San Joaquin valley.', ships: { grain: 80, merchandise: 20, passengers: 30 } },
  { id: 'oakland', name: 'Oakland', state: 'California', lat: 37.8, lon: -122.27, population: 1_500, port: 'sea', west: true, note: 'A small town of oaks across the bay from San Francisco, with a long ferry pier. Whoever brings the overland road to the bay will bring it here.', ships: { passengers: 30 } },
  { id: 'san-francisco', name: 'San Francisco', state: 'California', lat: 37.77, lon: -122.42, population: 57_000, port: 'sea', west: true, note: 'The city of the Pacific coast, with the Mint, the Bank of California, the silver stocks of the Comstock and the ships for China. Everything comes from the East by the Isthmus or round the Horn, a month or more on the way.', ships: { merchandise: 300, grain: 100, passengers: 400 }, draws: { grain: 2, merchandise: 1.5, coal: 1.5 } },
  { id: 'san-jose', name: 'San Jose', state: 'California', lat: 37.34, lon: -121.89, population: 4_600, west: true, note: 'The old Spanish pueblo in the orchards at the foot of the bay, joined to San Francisco by rail since January 1864.', ships: { grain: 40, passengers: 40 } },
  { id: 'los-angeles', name: 'Los Angeles', state: 'California', lat: 34.05, lon: -118.24, population: 4_400, port: 'sea', west: true, note: 'A cattle town of adobes and vineyards, reached from San Francisco by coasting steamer to San Pedro. The southern road to the Pacific would end here.', ships: { livestock: 20, grain: 10, passengers: 20 } },
  { id: 'san-bernardino', town: true, name: 'San Bernardino', state: 'California', lat: 34.11, lon: -117.29, population: 1_000, west: true, note: 'A Mormon colony at the foot of Cajon Pass, the way from the desert into southern California.', ships: { grain: 5 } },
  { id: 'san-diego', town: true, name: 'San Diego', state: 'California', lat: 32.72, lon: -117.16, population: 700, port: 'sea', west: true, note: 'The finest harbor on the southern coast, and a few hundred people. Tom Scott\'s Texas and Pacific means to make it the end of the southern road.', ships: { passengers: 10 } },

  // Oregon, Washington, Idaho and Montana
  { id: 'portland', name: 'Portland', state: 'Oregon', lat: 45.52, lon: -122.68, population: 2_900, port: 'sea', west: true, water: 'river', waterway: 'columbia', note: 'The Willamette valley\'s town, where the ocean steamers tie up and the Oregon Steam Navigation Company runs the Columbia as its own.', ships: { grain: 40, merchandise: 30, passengers: 30 }, draws: { merchandise: 1 } },
  { id: 'the-dalles', town: true, name: 'The Dalles', state: 'Oregon', lat: 45.6, lon: -121.18, population: 2_500, port: 'river', west: true, water: 'river', waterway: 'columbia', note: 'The portage round the rapids of the Columbia, and the steamboat landing for the Idaho mines.', ships: { livestock: 10 } },
  { id: 'walla-walla', town: true, name: 'Walla Walla', state: 'Washington', lat: 46.06, lon: -118.34, population: 1_400, west: true, note: 'The largest town in Washington Territory, outfitting the miners for Idaho and Montana and growing wheat for Portland.', ships: { grain: 20 } },
  { id: 'spokane', town: true, name: 'Spokane Falls', state: 'Washington', lat: 47.66, lon: -117.43, population: 50, west: true, note: 'A sawmill at the falls, in the pine country the Northern Pacific must cross.', ships: { grain: 5 } },
  { id: 'tacoma', town: true, name: 'Tacoma', state: 'Washington', lat: 47.25, lon: -122.44, population: 50, port: 'sea', west: true, note: 'A sawmill on Commencement Bay, on Puget Sound. The Northern Pacific will make it a city by choosing it.', ships: { merchandise: 5 } },
  { id: 'seattle', town: true, industry: 'lumber', name: 'Seattle', state: 'Washington', lat: 47.61, lon: -122.33, population: 300, port: 'sea', west: true, note: 'Yesler\'s sawmill and a few streets on Elliott Bay. It badly wants to be the Northern Pacific\'s terminus.', ships: { merchandise: 10 } },
  { id: 'boise', town: true, hilly: true, name: 'Boise', state: 'Idaho', lat: 43.62, lon: -116.2, population: 1_000, west: true, note: 'A fort and a supply town for the Boise basin mines, on the Oregon trail.', draws: { merchandise: 1 } },
  { id: 'helena', town: true, hilly: true, name: 'Helena', state: 'Montana', lat: 46.59, lon: -112.04, population: 300, west: true, note: 'Last Chance Gulch, struck in July 1864. By the next spring it will be the richest camp in the territory.', draws: { merchandise: 2 } },
  { id: 'missoula', town: true, hilly: true, name: 'Missoula', state: 'Montana', lat: 46.87, lon: -113.99, population: 100, west: true, note: 'A mill on the Clark Fork, on the old Mullan road over the Bitterroots.', ships: { grain: 5 } },
  { id: 'miles-city', town: true, name: 'Miles City', state: 'Montana', lat: 46.41, lon: -105.84, population: 50, west: true, note: 'The mouth of the Tongue on the Yellowstone, in the country of the Sioux and the Northern Cheyenne.', ships: { livestock: 5 } },

  // Dakota
  { id: 'fargo', town: true, name: 'Fargo', state: 'Dakota', lat: 46.88, lon: -96.79, population: 50, west: true, note: 'Where the Northern Pacific means to cross the Red River of the North, and where the flat wheat lands begin.', ships: { grain: 10 } },
  { id: 'bismarck', town: true, name: 'Bismarck', state: 'Dakota', lat: 46.81, lon: -100.78, population: 50, port: 'river', west: true, water: 'river', note: 'Edwinton, on the east bank of the upper Missouri, named for the German chancellor in the hope of German money.', ships: { livestock: 5 } },
  { id: 'yankton', town: true, name: 'Yankton', state: 'Dakota', lat: 42.87, lon: -97.4, population: 300, port: 'river', west: true, water: 'river', note: 'The capital of Dakota Territory, a steamboat landing on the Missouri.', ships: { grain: 5 } },

  // New Mexico and Arizona
  { id: 'santa-fe', hilly: true, name: 'Santa Fe', state: 'New Mexico', lat: 35.69, lon: -105.94, population: 4_600, west: true, note: 'The old capital at the end of the Santa Fe trail, where the wagons from Missouri have come since 1821.', ships: { merchandise: 10, livestock: 10, passengers: 10 }, draws: { merchandise: 2 } },
  { id: 'albuquerque', name: 'Albuquerque', state: 'New Mexico', lat: 35.08, lon: -106.65, population: 1_600, west: true, note: 'A plaza town on the Rio Grande, on the thirty-fifth parallel that the surveyors call the best way to California.', ships: { livestock: 10 } },
  { id: 'wingate', town: true, name: 'Fort Wingate', state: 'New Mexico', lat: 35.48, lon: -108.53, population: 100, west: true, note: 'An army post on the road west toward Zuni and the Little Colorado.' },
  { id: 'prescott', town: true, hilly: true, name: 'Prescott', state: 'Arizona', lat: 34.54, lon: -112.47, population: 300, west: true, note: 'The new capital of Arizona Territory, a gold camp among the pines.', draws: { merchandise: 1 } },
  { id: 'needles', town: true, name: 'The Needles', state: 'California', lat: 34.84, lon: -114.61, population: 50, west: true, note: 'Spires of rock where the thirty-fifth parallel route reaches the Colorado River. The bridge here will cost a fortune.' },
];

const barons: Baron[] = [
  {
    id: 'durant', name: 'Thomas C. Durant', born: 1820, color: '#b8341b', cash: 2_000_000,
    leaves: 1869, leavesMonth: 6, heir: 'ames',
    leavesText: 'The Union Pacific\'s directors throw out Thomas Durant. The Ameses of Boston take the road he built, and Durant takes his Crédit Mobilier money to the Adirondacks.',
    blurb: 'A doctor turned speculator, vice president of the Union Pacific and its master. He made money in the Mississippi and Missouri, and means to make much more building the Pacific road through a construction company of his own.',
    aims: { aggression: 0.5, raiding: 0.3, building: 1, pooling: 0.3, plans: [['union-pacific', 'omaha', 'columbus-ne'], ['union-pacific', 'columbus-ne', 'kearney'], ['union-pacific', 'kearney', 'north-platte'], ['union-pacific', 'north-platte', 'julesburg'], ['union-pacific', 'julesburg', 'cheyenne'], ['union-pacific', 'cheyenne', 'laramie'], ['union-pacific', 'laramie', 'rawlins'], ['union-pacific', 'rawlins', 'green-river'], ['union-pacific', 'green-river', 'ogden'], ['union-pacific', 'ogden', 'promontory']], summary: 'Drives the Union Pacific west from Omaha as fast as track can be laid, because the government pays by the mile and his construction company bills by the mile too.' },
  },
  {
    id: 'ames', heirOf: 'durant', arrives: 1869, name: 'Oakes Ames', born: 1804, color: '#b8341b', cash: 3_000_000,
    leaves: 1873, leavesMonth: 5, heir: 'dillon',
    leavesText: 'Oakes Ames dies at North Easton, three months after the House censured him over the Crédit Mobilier shares he sold to its members.',
    blurb: 'The Shovel King of North Easton and a congressman. His money and his brother\'s carried the Union Pacific when Durant\'s ran out, and he placed its construction company\'s shares where they would do most good.',
    aims: { aggression: 0.3, raiding: 0.2, building: 0.4, pooling: 0.6, plans: [['union-pacific', 'laramie', 'rawlins'], ['union-pacific', 'rawlins', 'green-river'], ['union-pacific', 'green-river', 'ogden'], ['union-pacific', 'omaha', 'council-bluffs'], ['union-pacific', 'ogden', 'salt-lake-city'], ['union-pacific', 'cheyenne', 'denver']], summary: 'Finishes the Union Pacific and tries to make it pay for what it cost.' },
  },
  {
    id: 'dillon', heirOf: 'ames', arrives: 1873, name: 'Sidney Dillon', born: 1812, color: '#b8341b', cash: 1_000_000,
    blurb: 'A railroad contractor since he carried water on the Mohawk and Hudson as a boy, and now president of the Union Pacific.',
    aims: { aggression: 0.3, raiding: 0.2, building: 0.4, pooling: 0.7, summary: 'Runs the Union Pacific for whoever holds its stock.' },
  },
  {
    id: 'gould', arrives: 1873, name: 'Jay Gould', born: 1836, color: '#232323', cash: 5_000_000,
    takesOver: { railroad: 'union-pacific', from: 'dillon', year: 1874, month: 3, text: 'Jay Gould has bought the Union Pacific\'s stock in the panic at a third of its price. Sidney Dillon stays as president, and does what Gould tells him.' },
    blurb: 'The man who looted the Erie, now looking West. He buys roads in hard times, when they are cheap, and plays them against each other.',
    aims: { aggression: 0.9, raiding: 0.9, building: 0.3, pooling: 0.2, targets: ['union-pacific', 'kansas-pacific', 'central-branch', 'pacific-of-missouri'], summary: 'Buys the beaten roads cheap and makes war on the rest, until they pay him to stop.' },
  },
  {
    id: 'huntington', name: 'Collis P. Huntington', born: 1821, color: '#5d3a8f', cash: 1_500_000,
    blurb: 'A Sacramento hardware merchant, and with Leland Stanford, Mark Hopkins and Charles Crocker one of the Big Four who own the Central Pacific. He works the money men of New York and the members of Congress, and his partners and Crocker\'s Chinese crews do the building.',
    aims: { aggression: 0.7, raiding: 0.6, building: 1, pooling: 0.4, targets: ['sacramento-valley', 'sf-san-jose'], plans: [['central-pacific', 'newcastle', 'colfax'], ['central-pacific', 'colfax', 'truckee'], ['central-pacific', 'truckee', 'reno'], ['central-pacific', 'reno', 'winnemucca'], ['central-pacific', 'winnemucca', 'elko'], ['central-pacific', 'elko', 'promontory'], ['central-pacific', 'promontory', 'ogden'], ['central-pacific', 'sacramento', 'stockton'], ['central-pacific', 'stockton', 'oakland'], ['central-pacific', 'stockton', 'san-jose']], summary: 'Pushes the Central Pacific over the Sierra and across the desert to take every mile of government bonds it can, and means to own every railroad in California.' },
  },
  {
    id: 'ogden', name: 'William B. Ogden', born: 1805, color: '#1f6f3f', cash: 3_000_000,
    leaves: 1868, leavesMonth: 6,
    leavesText: 'William B. Ogden gives up the presidency of the North Western. The New York men on its board run it now.',
    blurb: 'Chicago\'s first mayor and the builder of its first railroad. President of the Chicago and North Western, the road that has the shortest line to Council Bluffs if Blair can finish it.',
    aims: { aggression: 0.4, raiding: 0.6, building: 0.3, pooling: 0.6, targets: ['cedar-rapids-missouri', 'chicago-milwaukee', 'dubuque-sioux-city'], summary: 'Gathers the roads west and north of Chicago into the North Western, and means it to be first to the Union Pacific.' },
  },
  {
    id: 'blair', name: 'John I. Blair', born: 1802, color: '#2e8f62', cash: 3_000_000,
    blurb: 'A New Jersey storekeeper who made millions in Lackawanna coal and iron. He builds Iowa railroads, lays out towns along them, and sells the lots.',
    aims: { aggression: 0.3, raiding: 0.1, building: 0.9, pooling: 0.6, plans: [['cedar-rapids-missouri', 'marshalltown', 'boone'], ['cedar-rapids-missouri', 'boone', 'denison'], ['cedar-rapids-missouri', 'denison', 'council-bluffs'], ['cedar-rapids-missouri', 'denison', 'sioux-city']], summary: 'Races his Cedar Rapids and Missouri River across Iowa to Council Bluffs, with a town site at every station.' },
  },
  {
    id: 'tracy', name: 'John F. Tracy', born: 1827, color: '#c27a12', cash: 1_000_000,
    blurb: 'A railroad manager the New York bankers trust, running the Rock Island and the Mississippi and Missouri across the river.',
    aims: { aggression: 0.5, raiding: 0.4, building: 0.7, pooling: 0.6, targets: ['chicago-north-western'], plans: [['rock-island', 'iowa-city', 'des-moines'], ['rock-island', 'des-moines', 'council-bluffs'], ['rock-island', 'davenport', 'cedar-rapids']], summary: 'Pushes the Rock Island across Iowa through Des Moines to Council Bluffs.' },
  },
  {
    id: 'forbes', name: 'John Murray Forbes', born: 1813, color: '#0b8f8a', cash: 3_000_000,
    blurb: 'A Boston China merchant who put the Boston money into the Michigan Central and the Burlington. He builds slowly, pays his bills, and does not trust Durant.',
    aims: { aggression: 0.3, raiding: 0.3, building: 0.6, pooling: 0.8, targets: ['hannibal-st-joseph'], plans: [['burlington-missouri', 'ottumwa', 'chariton'], ['burlington-missouri', 'chariton', 'red-oak'], ['burlington-missouri', 'red-oak', 'council-bluffs'], ['burlington-missouri', 'red-oak', 'plattsmouth'], ['burlington-missouri', 'plattsmouth', 'lincoln'], ['burlington-missouri', 'lincoln', 'kearney']], summary: 'Carries the Burlington across Iowa and up the Platte on its own track, with Boston money and no construction company.' },
  },
  {
    id: 'joy', name: 'James F. Joy', born: 1810, color: '#3f7fbf', cash: 1_000_000,
    blurb: 'A Detroit lawyer who runs railroads for the Boston men. He has the Hannibal and St. Joseph, and wants Kansas City.',
    aims: { aggression: 0.5, raiding: 0.4, building: 0.7, pooling: 0.6, plans: [['hannibal-st-joseph', 'cameron', 'kansas-city'], ['hannibal-st-joseph', 'st-joseph', 'council-bluffs'], ['hannibal-st-joseph', 'st-joseph', 'atchison']], summary: 'Builds the Hannibal and St. Joseph a branch to Kansas City and a bridge over the Missouri there, and reaches north for Council Bluffs.' },
  },
  {
    id: 'mitchell', name: 'Alexander Mitchell', born: 1817, color: '#6d4c2f', cash: 1_500_000,
    blurb: 'A Scots banker who owns the Wisconsin Marine and Fire Insurance Company bank, whose notes pass for money across the state, and the Milwaukee and St. Paul.',
    aims: { aggression: 0.4, raiding: 0.4, building: 0.6, pooling: 0.6, targets: ['chicago-milwaukee'], plans: [['milwaukee-st-paul', 'la-crosse', 'st-paul']], summary: 'Joins Milwaukee to St. Paul by rail and takes the wheat of Minnesota away from the river boats.' },
  },
  {
    id: 'hallett', name: 'Samuel Hallett', born: 1827, color: '#8f2f6f', cash: 300_000,
    leaves: 1864, leavesMonth: 7, heir: 'perry',
    leavesText: 'Samuel Hallett is shot in the back in the street at Wyandotte by Orlando Talcott, the engineer he dismissed. The St. Louis men take over his Union Pacific, Eastern Division.',
    blurb: 'A New York banker who got control of the Kansas branch of the Pacific road, renamed it the Union Pacific, Eastern Division, and fell out with everybody, Frémont and Durant included.',
    aims: { aggression: 0.8, raiding: 0.2, building: 0.9, pooling: 0.1, plans: [['kansas-pacific', 'kansas-city', 'lawrence'], ['kansas-pacific', 'lawrence', 'topeka']], summary: 'Builds the Kansas branch of the Pacific road out of Wyandotte and quarrels with anyone in his way.' },
  },
  {
    id: 'perry', heirOf: 'hallett', arrives: 1864, name: 'John D. Perry', born: 1815, color: '#8f2f6f', cash: 1_000_000,
    blurb: 'A St. Louis banker, president of the Kansas Pacific, and St. Louis\'s best hope of a road of its own to the mountains.',
    aims: { aggression: 0.6, raiding: 0.3, building: 0.8, pooling: 0.4, plans: [['kansas-pacific', 'kansas-city', 'lawrence'], ['kansas-pacific', 'lawrence', 'topeka'], ['kansas-pacific', 'topeka', 'junction-city'], ['kansas-pacific', 'junction-city', 'salina'], ['kansas-pacific', 'salina', 'hays'], ['kansas-pacific', 'hays', 'kit-carson'], ['kansas-pacific', 'kit-carson', 'denver'], ['kansas-pacific', 'denver', 'cheyenne']], summary: 'Drives the Kansas Pacific up the Smoky Hill to Denver and on to meet the Union Pacific at Cheyenne, for St. Louis.' },
  },
  {
    id: 'pomeroy', name: 'Samuel C. Pomeroy', born: 1816, color: '#7a6a1f', cash: 300_000,
    blurb: 'Senator from Kansas, a free-state man with a price, and the power behind the Atchison and Pike\'s Peak, the Central Branch of the Pacific road.',
    aims: { aggression: 0.3, raiding: 0.1, building: 0.6, pooling: 0.5, plans: [['central-branch', 'atchison', 'waterville']], summary: 'Builds the hundred miles the government will pay for out of Atchison, and not a mile more.' },
  },
  {
    id: 'holliday', name: 'Cyrus K. Holliday', born: 1826, color: '#2f4f8f', cash: 200_000,
    blurb: 'Founder of Topeka, and of the Atchison, Topeka and Santa Fe, a road with a land grant, a charter and nothing else. He has dreamed of Santa Fe since 1859.',
    aims: { aggression: 0.4, raiding: 0.1, building: 0.5, pooling: 0.5, plans: [['atchison-topeka-santa-fe', 'topeka', 'emporia'], ['atchison-topeka-santa-fe', 'emporia', 'newton'], ['atchison-topeka-santa-fe', 'newton', 'dodge-city'], ['atchison-topeka-santa-fe', 'dodge-city', 'pueblo'], ['atchison-topeka-santa-fe', 'pueblo', 'trinidad'], ['atchison-topeka-santa-fe', 'trinidad', 'santa-fe'], ['atchison-topeka-santa-fe', 'santa-fe', 'albuquerque']], summary: 'Builds the Santa Fe down the Arkansas to the old trail\'s end, a land grant section at a time.' },
  },
  {
    id: 'cooke', arrives: 1869, name: 'Jay Cooke', born: 1821, color: '#9a7b12', cash: 5_000_000,
    leaves: 1873, leavesMonth: 9,
    broke: {
      house: 'cooke',
      spared: 'Jay Cooke has come through September with his house open and the Northern Pacific still his. He gives thanks for it on Sunday. On Monday he is selling its bonds again.',
      dies: 1905, month: 2, text: 'Jay Cooke dies near Philadelphia at eighty-three. He sold the war loans, and after them the Northern Pacific, to people who had never owned a bond before.',
    },
    leavesText: 'Jay Cooke and Company closes its doors. The Northern Pacific bonds would not sell, and the banker who sold the war bonds to the whole North is ruined.',
    takesOver: { railroad: 'northern-pacific', from: 'board', year: 1870, month: 1, text: 'Jay Cooke and Company become the Northern Pacific\'s bankers, and Cooke its master. He will sell its bonds as he sold the war loans, to every schoolteacher and minister in the North.' },
    blurb: 'The Philadelphia banker who sold the Union\'s war loans door to door. He means to sell the Northern Pacific the same way.',
    aims: { aggression: 0.3, raiding: 0.2, building: 0.9, pooling: 0.5, plans: [['northern-pacific', 'duluth', 'fargo'], ['northern-pacific', 'fargo', 'bismarck'], ['northern-pacific', 'duluth', 'st-paul'], ['northern-pacific', 'bismarck', 'miles-city']], summary: 'Builds the Northern Pacific from Lake Superior toward Puget Sound on bonds sold to the public.' },
  },
];

const railroads: Railroad[] = [
  {
    id: 'chicago-north-western', name: 'Chicago and North Western Railway', short: 'North Western', gauge: 'standard', chartered: 1859,
    control: 'William B. Ogden, president', baron: 'ogden', stock: 16 * M, bonds: 13 * M, insiders: 0.12, condition: 0.7,
    segments: [
      { from: 'chicago', to: 'freeport', miles: 121 },
      { from: 'chicago', to: 'clinton', miles: 138 },
      { from: 'chicago', to: 'madison', miles: 139 },
      { from: 'clinton', to: 'cedar-rapids', miles: 81 },
    ],
    blurb: 'The old Galena and Chicago Union and its Wisconsin lines, joined in 1864. Its line across Iowa runs to Cedar Rapids and is carried on to the Missouri by John Blair\'s company.',
  },
  {
    id: 'cedar-rapids-missouri', name: 'Cedar Rapids and Missouri River Railroad', short: 'Cedar Rapids & Missouri', gauge: 'standard', chartered: 1860,
    control: 'John I. Blair', baron: 'blair', stock: 5 * M, bonds: 1.5 * M, insiders: 0.45, condition: 0.7,
    segments: [{ from: 'cedar-rapids', to: 'marshalltown', miles: 68 }],
    blurb: 'Blair\'s road out of Cedar Rapids, with a land grant across Iowa and the North Western waiting to lease it. Two hundred miles to Council Bluffs.',
  },
  {
    id: 'chicago-milwaukee', name: 'Chicago and Milwaukee Railway', short: 'Chicago & Milwaukee', gauge: 'standard', chartered: 1851,
    control: 'An independent board', stock: 2.5 * M, bonds: 1.5 * M, insiders: 0.1, condition: 0.7,
    segments: [{ from: 'chicago', to: 'milwaukee', miles: 85, via: [[-87.82, 42.58], [-87.78, 42.73]] }],
    blurb: 'The lake shore line between the two lake ports. The North Western and the Milwaukee road both want it.',
  },
  {
    id: 'rock-island', name: 'Chicago, Rock Island and Pacific Railroad', short: 'Rock Island', gauge: 'standard', chartered: 1847,
    control: 'John F. Tracy and the New York board', baron: 'tracy', stock: 10 * M, bonds: 4 * M, insiders: 0.12, condition: 0.75,
    segments: [
      { from: 'chicago', to: 'davenport', miles: 182 },
      { from: 'davenport', to: 'iowa-city', miles: 55 },
    ],
    blurb: 'The first railroad to reach the Mississippi, and the first to bridge it. Its Iowa road, the Mississippi and Missouri, has been stopped at Iowa City for eight years.',
  },
  {
    id: 'cbq', name: 'Chicago, Burlington and Quincy Railroad', short: 'Burlington', gauge: 'standard', chartered: 1849,
    control: 'John Murray Forbes and the Boston men', baron: 'forbes', stock: 10 * M, bonds: 6 * M, insiders: 0.18, condition: 0.8, costFactor: 0.95,
    segments: [
      { from: 'chicago', to: 'galesburg', miles: 162 },
      { from: 'galesburg', to: 'burlington', miles: 43 },
      { from: 'galesburg', to: 'quincy', miles: 100 },
    ],
    blurb: 'Well built and well run by Boston money. It reaches the Mississippi at two crossings and feeds the Boston men\'s roads beyond, the Burlington and Missouri in Iowa and the Hannibal and St. Joseph in Missouri.',
  },
  {
    id: 'burlington-missouri', name: 'Burlington and Missouri River Railroad', short: 'B. & M.', gauge: 'standard', chartered: 1852,
    control: 'John Murray Forbes', baron: 'forbes', stock: 6 * M, bonds: 1.5 * M, insiders: 0.25, condition: 0.7,
    segments: [{ from: 'burlington', to: 'ottumwa', miles: 75 }],
    blurb: 'The Burlington\'s road across southern Iowa, stopped at Ottumwa since 1859, with a land grant waiting at the end of every mile it lays.',
  },
  {
    id: 'hannibal-st-joseph', name: 'Hannibal and St. Joseph Railroad', short: 'Hannibal & St. Jo', gauge: 'standard', chartered: 1847,
    control: 'James F. Joy, for the Boston bondholders', baron: 'joy', stock: 9 * M, bonds: 7 * M, insiders: 0.12, condition: 0.55, costFactor: 1.1,
    segments: [
      { from: 'hannibal', to: 'macon', miles: 70 },
      { from: 'macon', to: 'cameron', miles: 84 },
      { from: 'cameron', to: 'st-joseph', miles: 52 },
    ],
    blurb: 'The first road across Missouri, opened in 1859. The war has raided it, burned its bridges and worn out its track, but it carries the overland mail to the Missouri.',
  },
  {
    id: 'pacific-of-missouri', name: 'Pacific Railroad of Missouri', short: 'Missouri Pacific', gauge: 'broad', chartered: 1849,
    control: 'Trustees for the State of Missouri', stock: 6 * M, bonds: 7 * M, insiders: 0.05, condition: 0.5, costFactor: 1.1,
    segments: [
      { from: 'st-louis', to: 'jefferson-city', miles: 125 },
      { from: 'jefferson-city', to: 'sedalia', miles: 63 },
    ],
    blurb: 'Built with the State\'s bonds on a five-and-a-half-foot gauge, and stopped at Sedalia by the war. Ninety miles more would put St. Louis in Kansas City.',
  },
  {
    id: 'north-missouri', name: 'North Missouri Railroad', short: 'North Missouri', gauge: 'standard', chartered: 1851,
    control: 'A St. Louis board', stock: 4 * M, bonds: 6 * M, insiders: 0.08, condition: 0.5,
    segments: [{ from: 'st-louis', to: 'macon', miles: 168 }],
    blurb: 'From St. Louis north across the river to Macon, on the Hannibal and St. Joseph. Bushwhackers burn its bridges as fast as it rebuilds them.',
  },
  {
    id: 'chicago-alton', name: 'Chicago and Alton Railroad', short: 'Chicago & Alton', gauge: 'standard', chartered: 1847,
    control: 'An independent board under T. B. Blackstone', stock: 7 * M, bonds: 6 * M, insiders: 0.1, condition: 0.75,
    segments: [{ from: 'chicago', to: 'st-louis', miles: 280 }],
    blurb: 'The line between the two rival cities, through Joliet, Bloomington and Springfield. Pullman\'s first sleeping car ran on it.',
  },
  {
    id: 'illinois-central', name: 'Illinois Central Railroad', short: 'Illinois Central', gauge: 'standard', chartered: 1851,
    control: 'A New York and London board', stock: 5 * M, bonds: 4 * M, insiders: 0.08, condition: 0.8,
    segments: [{ from: 'freeport', to: 'dubuque', miles: 66 }],
    blurb: 'The northern end of the great land-grant road, which runs the length of Illinois to Cairo. It ferries its cars to Dubuque and has its eye on the Dubuque road beyond.',
  },
  {
    id: 'dubuque-sioux-city', name: 'Dubuque and Sioux City Railroad', short: 'Dubuque & Sioux City', gauge: 'standard', chartered: 1856,
    control: 'A New York board', stock: 3 * M, bonds: 2.5 * M, insiders: 0.08, condition: 0.6,
    segments: [{ from: 'dubuque', to: 'cedar-falls', miles: 99 }],
    blurb: 'Meant to run across northern Iowa to Sioux City, and stopped at Cedar Falls. The Illinois Central would lease it.',
  },
  {
    id: 'milwaukee-st-paul', name: 'Milwaukee and St. Paul Railway', short: 'Milwaukee & St. Paul', gauge: 'standard', chartered: 1863,
    control: 'Alexander Mitchell', baron: 'mitchell', stock: 10 * M, bonds: 9 * M, insiders: 0.15, condition: 0.65,
    segments: [
      { from: 'milwaukee', to: 'madison', miles: 95 },
      { from: 'madison', to: 'prairie-du-chien', miles: 99 },
      { from: 'milwaukee', to: 'la-crosse', miles: 196 },
    ],
    blurb: 'Made in 1863 out of the bankrupt Wisconsin roads, whose farm-mortgage bonds ruined a thousand farmers. It reaches the Mississippi at two landings, and St. Paul only by steamboat.',
  },
  {
    id: 'union-pacific', name: 'Union Pacific Railroad', short: 'Union Pacific', gauge: 'standard', chartered: 1862,
    control: 'Thomas C. Durant, vice president', baron: 'durant', stock: 10 * M, bonds: 0, insiders: 0.5, condition: 0.85,
    segments: [],
    blurb: 'Chartered by Congress to build from the Missouri to meet the Central Pacific, with government bonds for every mile, sixteen thousand dollars on the plains, thirty-two in the foothills and forty-eight in the mountains. Not a mile is laid.',
  },
  {
    id: 'central-pacific', name: 'Central Pacific Railroad of California', short: 'Central Pacific', gauge: 'standard', chartered: 1861,
    control: 'The Big Four, Huntington, Stanford, Hopkins and Crocker', baron: 'huntington', stock: 8.5 * M, bonds: 1.5 * M, insiders: 0.4, condition: 0.85,
    segments: [{ from: 'sacramento', to: 'newcastle', miles: 31, opened: 1864.4 }],
    blurb: 'Theodore Judah surveyed the way over the Sierra and died before a mile was laid. The four Sacramento merchants who own it now have every rail, spike and locomotive shipped round Cape Horn.',
  },
  {
    id: 'sacramento-valley', name: 'Sacramento Valley Railroad', short: 'Sacramento Valley', gauge: 'standard', chartered: 1852,
    control: 'An independent board', stock: 1 * M, bonds: 0.7 * M, insiders: 0.1, condition: 0.6,
    segments: [{ from: 'sacramento', to: 'folsom', miles: 22 }],
    blurb: 'The first railroad in California, built by Judah in 1856 for the teamsters\' trade to the mines. The Big Four mean to have it out of their way.',
  },
  {
    id: 'sf-san-jose', name: 'San Francisco and San Jose Railroad', short: 'SF & San Jose', gauge: 'standard', chartered: 1860,
    control: 'A San Francisco board', stock: 2 * M, bonds: 1.5 * M, insiders: 0.1, condition: 0.8,
    segments: [{ from: 'san-francisco', to: 'san-jose', miles: 50, opened: 1864.05 }],
    blurb: 'Down the peninsula to San Jose, opened in January 1864. The only railroad into San Francisco, and the only way to it by land.',
  },
  {
    id: 'kansas-pacific', name: 'Union Pacific Railway, Eastern Division', short: 'Kansas Pacific', gauge: 'standard', chartered: 1855,
    control: 'Samuel Hallett', baron: 'hallett', stock: 6 * M, bonds: 0, insiders: 0.4, condition: 0.8,
    segments: [],
    blurb: 'The old Leavenworth, Pawnee and Western, made a branch of the Pacific road by Congress, with the same bonds by the mile for the first three hundred and ninety-four. Its graders are at work out of Wyandotte.',
  },
  {
    id: 'central-branch', name: 'Atchison and Pike\'s Peak Railroad', short: 'Central Branch', gauge: 'standard', chartered: 1859,
    control: 'Senator Samuel C. Pomeroy', baron: 'pomeroy', stock: 2 * M, bonds: 0, insiders: 0.4, condition: 0.75,
    segments: [],
    blurb: 'The Central Branch of the Union Pacific, by Act of Congress, with government bonds for its first hundred miles out of Atchison, and none after.',
  },
  {
    id: 'atchison-topeka-santa-fe', name: 'Atchison, Topeka and Santa Fe Railroad', short: 'Santa Fe', gauge: 'standard', chartered: 1859,
    control: 'Cyrus K. Holliday', baron: 'holliday', stock: 5 * M, bonds: 0, insiders: 0.5, condition: 0.8,
    segments: [],
    blurb: 'A charter from the Kansas legislature and, since 1863, a land grant of three million acres if it reaches the Colorado line within ten years.',
  },
  {
    id: 'northern-pacific', name: 'Northern Pacific Railroad', short: 'Northern Pacific', gauge: 'standard', chartered: 1864,
    control: 'Josiah Perham and the People\'s Pacific men of Boston', stock: 10 * M, bonds: 0, insiders: 0.1, condition: 0.8,
    segments: [],
    blurb: 'Chartered by Congress in July 1864 to build from Lake Superior to Puget Sound, with the largest land grant ever made and no government bonds at all.',
  },
];

export const pacificRace1864: RailScenario = {
  id: 'pacific-race-1864',
  name: 'The Race to the Pacific',
  region: 'The West',
  startYear: 1864,
  endYear: 1880,
  startingCash: 500_000,
  opening: 'The war goes on, the Union Pacific has not laid a mile, and no railroad from the East has reached the Missouri. The first line to meet the Pacific road will carry the trade of a continent.',
  cities: [...cities, ...edgeTownsOf('pacific-race-1864')],
  edgeLines: edgeLinesOf('pacific-race-1864'),
  railroads,
  barons,
  sourceNote: 'Routes and mileages follow the lines as they stood in January 1864, and the plans of each company as they were carried out. Capital figures are approximate, chosen to show each company\'s size against the others.',
  charters: {
    'union-pacific': ['Iowa', 'Nebraska', 'Colorado', 'Wyoming', 'Utah', 'Nevada'],
    'central-pacific': ['California', 'Nevada', 'Utah'],
    'kansas-pacific': ['Missouri', 'Kansas', 'Colorado'],
    'central-branch': ['Kansas', 'Nebraska'],
    'northern-pacific': ['Minnesota', 'Dakota', 'Montana', 'Idaho', 'Washington', 'Oregon'],
    'atchison-topeka-santa-fe': ['Kansas'],
  },
  race: {
    title: 'The race to the Pacific',
    westernRoads: ['union-pacific', 'central-pacific'],
    eastStates: ['Illinois', 'Wisconsin', 'Iowa', 'Missouri', 'Minnesota'],
    ports: ['san-francisco', 'oakland', 'portland', 'tacoma', 'seattle', 'los-angeles', 'san-diego'],
    ferries: [['council-bluffs', 'omaha']],
    span: { east: ['chicago', 'st-louis', 'milwaukee'], west: ['sacramento', 'oakland', 'san-francisco', 'portland', 'tacoma', 'seattle', 'los-angeles', 'san-diego'] },
    aid: {
      perMile: [16_000, 32_000, 48_000],
      // The Act paid the middle rate across the high desert between the Rockies and the Sierra.
      between: ['Wyoming', 'Utah', 'Nevada'],
      roads: { 'union-pacific': null, 'central-pacific': null, 'kansas-pacific': 394, 'central-branch': 100 },
    },
    grants: {
      'union-pacific': 4_000, 'central-pacific': 4_000, 'kansas-pacific': 4_000, 'central-branch': 2_000, 'northern-pacific': 8_000, 'atchison-topeka-santa-fe': 6_000,
      'cedar-rapids-missouri': 6_000, 'burlington-missouri': 6_000, 'rock-island': 4_000, 'dubuque-sioux-city': 6_000, 'hannibal-st-joseph': 3_000, 'milwaukee-st-paul': 2_000,
    },
    crews: { 'union-pacific': 'casement', 'central-pacific': 'crocker', 'kansas-pacific': 'casement' },
    hurry: ['durant', 'ames', 'huntington', 'blair', 'perry'],
  },
};
