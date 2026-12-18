import type { City, Freight } from '../types';

// The towns of Reconstruction: the South from the Potomac and the Ohio to the
// Gulf and the Texas prairie, with the northern gateways its trade went out
// by. Each carries its census, in thousands, for 1860, 1870, 1880 and 1890;
// the scenario takes its people in 1865 from them, and a town of the New South
// that the war found a crossroads (Birmingham, Durham, Fort Worth) grows as it
// did once a railroad comes.
//
// Cotton moves as the crop freight, with the grain and flour the South bought
// from the West. The seaports and the river landings draw it.

type Extra = Partial<Pick<City, 'port' | 'water' | 'hilly' | 'farBank' | 'ships' | 'draws' | 'industry'>>;
type Row = [id: string, name: string, state: string, lat: number, lon: number, census: [number, number, number, number], note: string, extra?: Extra];

/** A seaport: the coasting steamers to New York and the cotton ships to Liverpool compete for its trade. */
const SEA: Extra = { port: 'sea', water: 'river' };
/** A landing on the western rivers: the Mississippi, the Ohio and their tributaries. */
const RIVER: Extra = { port: 'river', water: 'ohio' };
/** A cotton port: it draws the crop of the country behind it. */
const COTTON = (n: number): Extra['draws'] => ({ grain: n });

const ROWS: Row[] = [
  // The northern gateways.
  ['baltimore', 'Baltimore', 'Maryland', 39.29, -76.61, [212.4, 267.4, 332.3, 434.4], 'The Monumental City, home of the Baltimore and Ohio and the South\'s banker. Its merchants mean to win the trade of the Southern roads from New York, and lend to them to get it.', { ...SEA, ships: { merchandise: 220, passengers: 300 }, draws: { grain: 1.2, merchandise: 1.5 } }],
  ['washington', 'Washington', 'District of Columbia', 38.895, -77.02, [61.1, 109.2, 147.3, 188.9], 'The capital, where the Southern roads\' charters, debts and claims against the army are settled, and where the Long Bridge carries cars over the Potomac to Virginia.', { port: 'river', ships: { merchandise: 60, passengers: 200 }, draws: { merchandise: 0.8 } }],
  ['cincinnati', 'Cincinnati', 'Ohio', 39.11, -84.51, [161, 216.2, 255.1, 296.9], 'Porkopolis, on the north bank of the Ohio. Its merchants sold to the South before the war and mean to again, and they want a railroad of their own to Chattanooga.', { ...RIVER, industry: 'stockyards', ships: { grain: 220, livestock: 120, merchandise: 200, passengers: 200 }, draws: { grain: 1.5, merchandise: 1.2 } }],
  ['st-louis', 'St. Louis', 'Missouri', 38.63, -90.2, [160.8, 310.9, 350.5, 451.8], 'The river city on the west bank, with no bridge to the East until Eads finishes his. Its wholesalers sell down the river to Memphis and New Orleans, and its roads reach toward Texas.', { ...RIVER, farBank: 'Mississippi River', ships: { grain: 260, livestock: 90, merchandise: 220, passengers: 260 }, draws: { grain: 1.4, merchandise: 1.2 } }],
  ['cairo', 'Cairo', 'Illinois', 37.03, -89.18, [2.2, 6.3, 9, 10.3], 'A mud town on the point where the Ohio meets the Mississippi, behind its levees. The Illinois Central ends here, and ferries carry its cars to the Mobile and Ohio at Columbus.', { ...RIVER, ships: { passengers: 40 }, draws: { grain: 0.6 } }],
  // Virginia and West Virginia.
  ['richmond-va', 'Richmond', 'Virginia', 37.545, -77.44, [37.9, 51, 63.6, 81.4], 'The fallen capital of the Confederacy. The business district burned in April. The Tredegar works and the tobacco factories survived, and five railroads meet in the ruins.', { port: 'river', industry: 'iron', ships: { grain: 40, merchandise: 90, passengers: 120 }, draws: { grain: 0.8, merchandise: 0.6 } }],
  ['petersburg', 'Petersburg', 'Virginia', 37.225, -77.4, [18.3, 18.95, 21.65, 22.7], 'Ten months under siege, its railroads were the last lines Lee held. The Southside, the Weldon and the Norfolk roads all meet here.', { ships: { grain: 30, merchandise: 40, passengers: 50 } }],
  ['norfolk', 'Norfolk', 'Virginia', 36.85, -76.29, [14.6, 19.2, 21.97, 34.9], 'The finest harbor on the Atlantic coast south of New York, with Portsmouth across the Elizabeth River. Mahone means to make it the port of the Southwest.', { ...SEA, ships: { grain: 30, merchandise: 60, passengers: 60 }, draws: COTTON(1.2) }],
  ['newport-news', 'Newport News', 'Virginia', 36.99, -76.43, [0.05, 0.1, 0.2, 4.45], 'A landing on the point where the James meets Hampton Roads, with deep water and nothing on the shore but a wharf and a few houses.', { ...SEA }],
  ['alexandria-va', 'Alexandria', 'Virginia', 38.8, -77.07, [12.65, 13.57, 13.66, 14.3], 'An old Potomac port across the river from Washington, where the Orange and Alexandria begins. The Union army ran its railroads from here all through the war.', { port: 'river', ships: { merchandise: 25, passengers: 30 } }],
  ['fredericksburg', 'Fredericksburg', 'Virginia', 38.3, -77.46, [5, 4, 5, 4.5], 'Fought over four times, and half its houses shot through. The Richmond, Fredericksburg and Potomac crosses the Rappahannock here.'],
  ['gordonsville', 'Gordonsville', 'Virginia', 38.14, -78.19, [0.5, 0.6, 0.7, 0.8], 'A village where the Virginia Central meets the Orange and Alexandria, and where the women sold fried chicken to the troop trains.'],
  ['charlottesville', 'Charlottesville', 'Virginia', 38.03, -78.48, [2.5, 2.8, 2.7, 5.6], 'Mr. Jefferson\'s university town, at the foot of the Blue Ridge.'],
  ['staunton', 'Staunton', 'Virginia', 38.15, -79.07, [4, 5.1, 6.7, 6.98], 'The market of the upper Shenandoah Valley, where the Virginia Central climbs to its tunnel through the Blue Ridge.', { hilly: true }],
  ['winchester', 'Winchester', 'Virginia', 39.19, -78.16, [4.4, 4.5, 5, 5.2], 'The lower Valley\'s town, which changed hands seventy times in the war.', { hilly: true }],
  ['lynchburg', 'Lynchburg', 'Virginia', 37.405, -79.14, [6.85, 6.8, 15.96, 19.7], 'Tobacco warehouses stacked up the bluffs above the James, where three railroads and the canal meet.', { hilly: true, ships: { grain: 40, merchandise: 30, passengers: 30 } }],
  ['burkeville', 'Burkeville', 'Virginia', 37.19, -78.2, [0.3, 0.4, 0.5, 0.6], 'A crossroads where the Richmond and Danville crosses the Southside.'],
  ['danville', 'Danville', 'Virginia', 36.59, -79.4, [3.5, 3.5, 7.5, 10.3], 'A tobacco town on the Dan, where the Confederate government fled in April. The Piedmont Railroad runs from here to Greensboro.', { ships: { grain: 30, merchandise: 20, passengers: 20 } }],
  ['big-lick', 'Big Lick', 'Virginia', 37.275, -79.94, [0.4, 0.6, 0.7, 16.2], 'A depot on the Virginia and Tennessee in the Roanoke valley, where the farmers bring their tobacco to the cars.', { hilly: true }],
  ['wytheville', 'Wytheville', 'Virginia', 36.95, -81.08, [1, 1.1, 1.8, 2.6], 'A mountain county seat near the lead mines and salt works the Confederacy fought to hold.', { hilly: true }],
  ['charleston-wv', 'Charleston', 'West Virginia', 38.36, -81.63, [1.5, 3.2, 4.2, 6.7], 'The salt town of the Kanawha, with coal in every hillside and no railroad to carry it.', { hilly: true, industry: 'salt', ships: { coal: 30 } }],
  ['huntington', 'Huntington', 'West Virginia', 38.4, -82.44, [0.05, 0.1, 3.2, 10.1], 'A farm on the Ohio at the mouth of the Guyandotte, where the Chesapeake and Ohio means to reach the river.', { ...RIVER, hilly: true }],
  // North Carolina.
  ['weldon', 'Weldon', 'North Carolina', 36.425, -77.6, [0.5, 0.6, 0.9, 1.3], 'A depot at the falls of the Roanoke, where the roads from Petersburg and Portsmouth meet the Wilmington road.'],
  ['raleigh', 'Raleigh', 'North Carolina', 35.78, -78.64, [4.8, 7.8, 9.3, 12.7], 'The capital, spared by Sherman because it surrendered. The Raleigh and Gaston runs north to the Roanoke.', { ships: { grain: 30, merchandise: 30, passengers: 30 } }],
  ['goldsboro', 'Goldsboro', 'North Carolina', 35.38, -77.99, [1, 2.1, 3.3, 4], 'Where the North Carolina Railroad begins, at its crossing with the Wilmington and Weldon.'],
  ['wilmington-nc', 'Wilmington', 'North Carolina', 34.235, -77.93, [9.55, 13.45, 17.35, 20.06], 'The blockade runners\' port, closed when Fort Fisher fell in January. Naval stores, cotton and rice go out by the Cape Fear.', { ...SEA, ships: { grain: 50, merchandise: 30, passengers: 30 }, draws: COTTON(1) }],
  ['new-bern', 'New Bern', 'North Carolina', 35.1, -77.05, [5.4, 5.85, 6.4, 7.8], 'An old colonial capital on the Neuse, held by the Union army since 1862.', { ...SEA }],
  ['morehead-city', 'Morehead City', 'North Carolina', 34.725, -76.72, [0.05, 0.3, 0.5, 1], 'Governor Morehead\'s town at the end of the Atlantic and North Carolina, on deep water behind Beaufort Inlet.', { ...SEA }],
  ['greensboro', 'Greensboro', 'North Carolina', 36.07, -79.79, [1, 1.2, 2.1, 3.3], 'A Quaker county seat on the North Carolina Railroad, where Johnston\'s army laid down its arms.'],
  ['salisbury', 'Salisbury', 'North Carolina', 35.67, -80.47, [2.4, 2.1, 2.7, 4.4], 'Where the Western North Carolina leaves the main line for the mountains, and where the Confederate prison stood.'],
  ['charlotte', 'Charlotte', 'North Carolina', 35.23, -80.84, [2.3, 4.5, 7.1, 11.6], 'Where the North Carolina Railroad meets the roads from Columbia and Wilmington. The Confederate navy yard was here, a long way from the sea.', { ships: { grain: 40, merchandise: 20, passengers: 20 } }],
  ['fayetteville-nc', 'Fayetteville', 'North Carolina', 35.05, -78.88, [4.8, 4.66, 3.5, 4.2], 'The head of navigation on the Cape Fear. Sherman burned the arsenal on his way north.'],
  ['durham', 'Durham', 'North Carolina', 35.99, -78.9, [0.1, 0.25, 2, 5.5], 'A depot on the North Carolina Railroad. Sherman\'s and Johnston\'s men looted its tobacco and wrote home for more of it.'],
  ['winston', 'Winston', 'North Carolina', 36.1, -80.24, [0.4, 0.4, 2.85, 8], 'A county seat beside the Moravians\' Salem, in good tobacco country with no railroad.'],
  ['morganton', 'Morganton', 'North Carolina', 35.745, -81.69, [0.4, 0.6, 0.8, 1.6], 'A foothill county seat where the Western North Carolina stops, short of the Blue Ridge and Asheville.', { hilly: true }],
  ['asheville', 'Asheville', 'North Carolina', 35.6, -82.55, [1.1, 1.4, 2.6, 10.2], 'A mountain town on the French Broad, cut off from every railroad by the Blue Ridge.', { hilly: true }],
  // South Carolina.
  ['charleston', 'Charleston', 'South Carolina', 32.78, -79.93, [40.5, 48.96, 49.98, 54.96], 'Where the war began. Shelled for a year and a half and burned in places, its wharves idle, its rice planters ruined. Its railroad to Hamburg was the longest in the world in 1833.', { ...SEA, ships: { grain: 80, merchandise: 60, passengers: 60 }, draws: COTTON(1.6) }],
  ['branchville', 'Branchville', 'South Carolina', 33.25, -80.82, [0.3, 0.3, 0.4, 0.5], 'The oldest railroad junction in the country, where the Columbia branch leaves the Hamburg line.'],
  ['orangeburg', 'Orangeburg', 'South Carolina', 33.49, -80.86, [0.9, 1.2, 2.1, 3], 'A county seat on the Columbia branch of the South Carolina Railroad.'],
  ['columbia-sc', 'Columbia', 'South Carolina', 34.0, -81.02, [8.05, 9.3, 10.04, 15.35], 'The capital, burned in February the night Sherman\'s army came in. Three railroads meet in the ashes.', { ships: { grain: 40, merchandise: 30, passengers: 30 } }],
  ['aiken', 'Aiken', 'South Carolina', 33.56, -81.72, [1, 1.8, 2.4, 2.4], 'A pine-hill town on the Hamburg road, where Charleston families summer away from the fevers.'],
  ['florence', 'Florence', 'South Carolina', 34.2, -79.76, [0.1, 0.5, 1, 3.4], 'A railroad camp where the Wilmington and Manchester crosses the Northeastern.'],
  ['georgetown-sc', 'Georgetown', 'South Carolina', 33.37, -79.29, [1.7, 2.1, 2.6, 3], 'The rice port on Winyah Bay, where five rivers meet the sea.', { ...SEA }],
  ['beaufort-sc', 'Beaufort', 'South Carolina', 32.43, -80.67, [1.7, 1.7, 2.5, 3.6], 'The sea island town taken by the navy in 1861, where the freedmen were given the planters\' land, for a while. Port Royal Sound is deep enough for any ship afloat.', { ...SEA }],
  ['greenville-sc', 'Greenville', 'South Carolina', 34.85, -82.4, [1.5, 2.75, 6.2, 8.6], 'An up-country town at the falls of the Reedy River, with water power and no mills yet.', { hilly: true }],
  ['spartanburg', 'Spartanburg', 'South Carolina', 34.95, -81.93, [1, 1.1, 3.25, 5.5], 'A Piedmont county seat at the end of the Spartanburg and Union road.'],
  // Georgia.
  ['augusta', 'Augusta', 'Georgia', 33.465, -81.97, [12.5, 15.4, 21.9, 33.3], 'At the falls of the Savannah, with the Confederate powder works and a canal for cotton mills. The Georgia Railroad and the roads from Charleston and Savannah meet here, on three gauges of opinion.', { port: 'river', ships: { grain: 60, merchandise: 40, passengers: 40 }, draws: COTTON(0.6) }],
  ['savannah', 'Savannah', 'Georgia', 32.07, -81.09, [22.3, 28.2, 30.7, 43.2], 'Sherman\'s Christmas present to Lincoln, taken whole. The Central of Georgia\'s port, with the Atlantic and Gulf reaching for Florida.', { ...SEA, ships: { grain: 80, merchandise: 50, passengers: 50 }, draws: COTTON(1.5) }],
  ['millen', 'Millen', 'Georgia', 32.8, -81.95, [0.2, 0.3, 0.6, 0.8], 'Where the Augusta branch joins the Central of Georgia, burned with its prison stockade by Sherman\'s march.'],
  ['macon', 'Macon', 'Georgia', 32.84, -83.65, [8.25, 10.8, 12.7, 22.75], 'The heart of Georgia, on the Ocmulgee, where the Central meets the roads to the southwest. Its arsenal and armory made cannon for the Confederacy.', { ships: { grain: 50, merchandise: 30, passengers: 30 }, draws: COTTON(0.4) }],
  ['milledgeville', 'Milledgeville', 'Georgia', 33.08, -83.23, [2.5, 2.75, 3.8, 3.3], 'The old capital, where Sherman\'s officers held a mock session of the legislature.'],
  ['atlanta', 'Atlanta', 'Georgia', 33.75, -84.39, [9.55, 21.8, 37.4, 65.5], 'Terminus, they called it once. Four railroads meet here, and Sherman burned all of it but the churches. The merchants are back in tents and shanties before the ashes are cold.', { ships: { grain: 60, merchandise: 60, passengers: 60 }, draws: { merchandise: 1, grain: 0.6 } }],
  ['marietta', 'Marietta', 'Georgia', 33.95, -84.55, [2, 1.9, 2.2, 3.4], 'A Western and Atlantic town at the foot of Kennesaw Mountain, where Andrews\'s raiders stole the General.'],
  ['cartersville', 'Cartersville', 'Georgia', 34.17, -84.8, [0.8, 2.2, 2, 3.2], 'Iron ore and limestone in the hills along the Etowah, on the state road.', { hilly: true }],
  ['dalton', 'Dalton', 'Georgia', 34.77, -84.97, [1.8, 2, 3, 3], 'Where the East Tennessee road comes in to meet the Western and Atlantic, among the ridges.', { hilly: true }],
  ['rome-ga', 'Rome', 'Georgia', 34.26, -85.16, [4, 2.75, 3.9, 6.95], 'A river town where the Etowah and the Oostanaula make the Coosa. Forrest saved it from Streight\'s raiders in 1863.', { hilly: true }],
  ['athens-ga', 'Athens', 'Georgia', 33.96, -83.38, [3.85, 4.25, 6.1, 8.6], 'The university town at the end of a branch of the Georgia Railroad.'],
  ['gainesville-ga', 'Gainesville', 'Georgia', 34.3, -83.82, [0.5, 1, 2, 3.2], 'A mountain-foot county seat on the line the Air-Line road means to build from Atlanta to Charlotte.', { hilly: true }],
  ['griffin', 'Griffin', 'Georgia', 33.25, -84.26, [3, 3.4, 3.6, 4.5], 'A cotton town on the Macon and Western.'],
  ['columbus-ga', 'Columbus', 'Georgia', 32.46, -84.99, [9.6, 7.4, 10.1, 17.3], 'Mills at the falls of the Chattahoochee, burned by Wilson\'s cavalry a week after Appomattox.', { port: 'river', ships: { grain: 40, merchandise: 30, passengers: 30 } }],
  ['west-point', 'West Point', 'Georgia', 32.875, -85.14, [0.6, 0.8, 1, 1.4], 'On the Chattahoochee at the Alabama line, where the Atlanta and West Point meets the road to Montgomery.'],
  ['americus', 'Americus', 'Georgia', 32.07, -84.23, [1, 1.3, 3.6, 6.4], 'A cotton town of the southwest, near Andersonville and its prison.'],
  ['albany-ga', 'Albany', 'Georgia', 31.58, -84.16, [2.1, 2.1, 3.2, 4], 'The cotton market of the southwest Georgia plantations, at the head of steamboats on the Flint.'],
  ['thomasville', 'Thomasville', 'Georgia', 30.84, -83.98, [0.8, 1.85, 3, 5.5], 'The end of the Atlantic and Gulf, in piney woods that Northern invalids will soon call healthful.'],
  ['valdosta', 'Valdosta', 'Georgia', 30.83, -83.28, [0.2, 1.2, 1.5, 2.85], 'A new county seat on the Atlantic and Gulf, laid out when the railroad passed old Troupville by.'],
  ['waycross', 'Waycross', 'Georgia', 31.21, -82.35, [0.05, 0.2, 0.7, 3.4], 'A camp in the pine barrens where the Atlantic and Gulf means to cross the Brunswick road.'],
  ['jesup', 'Jesup', 'Georgia', 31.6, -81.88, [0.05, 0.2, 0.5, 0.9], 'A depot in the pines where the Macon and Brunswick will cross the Atlantic and Gulf.'],
  ['brunswick', 'Brunswick', 'Georgia', 31.15, -81.49, [0.5, 2.35, 2.9, 8.5], 'A fine harbor among the sea islands with hardly a town on it, waiting for a railroad to bring it the cotton of central Georgia.', { ...SEA, industry: 'lumber' }],
  // Florida.
  ['jacksonville', 'Jacksonville', 'Florida', 30.335, -81.66, [2.1, 6.9, 7.65, 17.2], 'A lumber town on the St. Johns, occupied four times in the war. The Florida, Atlantic and Gulf Central runs west to Lake City.', { ...SEA, industry: 'lumber', ships: { merchandise: 20, passengers: 30 } }],
  ['fernandina', 'Fernandina', 'Florida', 30.67, -81.47, [1.4, 1.7, 2.6, 2.8], 'Senator Yulee\'s port on Amelia Island, where his Florida Railroad begins its run across the state to Cedar Key.', { ...SEA }],
  ['st-augustine', 'St. Augustine', 'Florida', 29.89, -81.32, [1.9, 1.7, 2.3, 4.7], 'The oldest city in the country, a Spanish fort and a few narrow streets, and no railroad.', { ...SEA }],
  ['palatka', 'Palatka', 'Florida', 29.65, -81.65, [0.5, 0.8, 1.6, 3], 'A steamboat landing on the St. Johns, where the orange country begins.', { port: 'river' }],
  ['sanford', 'Sanford', 'Florida', 28.8, -81.27, [0.05, 0.1, 0.5, 2], 'A landing on Lake Monroe at the head of steamboats on the St. Johns, where Henry Sanford means to plant oranges.', { port: 'river' }],
  ['orlando', 'Orlando', 'Florida', 28.54, -81.38, [0.05, 0.1, 0.2, 2.85], 'A cattle crossroads among the lakes of the interior.'],
  ['lake-city', 'Lake City', 'Florida', 30.19, -82.64, [0.5, 1, 1.4, 2], 'Where the road from Jacksonville meets the Pensacola and Georgia, near the Olustee battlefield.'],
  ['gainesville-fl', 'Gainesville', 'Florida', 29.65, -82.32, [0.3, 1.4, 2, 2.8], 'A cotton town on Yulee\'s Florida Railroad, in the middle of the peninsula.'],
  ['ocala', 'Ocala', 'Florida', 29.19, -82.14, [0.3, 0.5, 0.8, 2.9], 'A county seat in the scrub, with oranges and, though nobody knows it yet, phosphate in the ground.'],
  ['cedar-key', 'Cedar Key', 'Florida', 29.14, -83.03, [0.3, 0.4, 0.8, 1], 'The Gulf end of Yulee\'s railroad, with cedar for pencils and steamers for Havana and New Orleans.', { ...SEA, industry: 'lumber' }],
  ['tampa', 'Tampa', 'Florida', 27.95, -82.46, [0.9, 0.8, 0.7, 5.5], 'A fort and a fishing village on Hillsborough Bay, with yellow fever most summers and no railroad within two hundred miles.', { ...SEA }],
  ['tallahassee', 'Tallahassee', 'Florida', 30.44, -84.28, [1.9, 2, 2.5, 2.9], 'The capital, the only one east of the Mississippi never taken. A little road runs down to the Gulf at St. Marks.', { ships: { grain: 20, passengers: 15 } }],
  ['apalachicola', 'Apalachicola', 'Florida', 29.73, -84.98, [1.9, 1.1, 1.3, 2.7], 'A cotton port at the mouth of the Chattahoochee\'s river, dying as the railroads carry the crop elsewhere.', { ...SEA }],
  ['pensacola', 'Pensacola', 'Florida', 30.43, -87.22, [2.9, 3.35, 6.85, 11.75], 'The best harbor on the Gulf and the navy yard, burned and abandoned in 1862. Yellow pine in the woods behind it.', { ...SEA, industry: 'lumber' }],
  // Alabama.
  ['mobile', 'Mobile', 'Alabama', 30.7, -88.05, [29.3, 32, 29.1, 31.1], 'The second cotton port of the South, at the head of Mobile Bay. The Mobile and Ohio runs north from here to the Ohio River, almost.', { ...SEA, ships: { grain: 60, merchandise: 40, passengers: 40 }, draws: COTTON(1.5) }],
  ['montgomery', 'Montgomery', 'Alabama', 32.375, -86.3, [8.85, 10.6, 16.7, 21.9], 'The first capital of the Confederacy, on the Alabama River in the heart of the Black Belt.', { port: 'river', ships: { grain: 60, merchandise: 30, passengers: 30 }, draws: COTTON(0.4) }],
  ['selma', 'Selma', 'Alabama', 32.415, -87.02, [3.2, 6.5, 7.5, 7.6], 'The Confederacy\'s arsenal and foundry, burned by Wilson\'s raiders in April. Black Belt cotton comes down the river to it.', { port: 'river', industry: 'iron', ships: { grain: 40, passengers: 20 } }],
  ['demopolis', 'Demopolis', 'Alabama', 32.52, -87.83, [1, 1.5, 1.4, 2], 'A Black Belt river town on the Tombigbee, settled by Napoleon\'s exiles.', { port: 'river' }],
  ['tuscaloosa', 'Tuscaloosa', 'Alabama', 33.21, -87.57, [3.9, 1.7, 2.4, 4.2], 'The old capital and the university, burned by Croxton\'s cavalry, on the Black Warrior.'],
  ['birmingham', 'Birmingham', 'Alabama', 33.52, -86.81, [0.3, 0.3, 3.1, 26.2], 'A crossroads at Elyton in Jones Valley, between Red Mountain, which is iron ore, and the Warrior coal field. Nobody has yet put the two together.', { hilly: true }],
  ['gadsden', 'Gadsden', 'Alabama', 34.01, -86.01, [0.2, 0.5, 2, 2.9], 'A landing on the Coosa below Lookout Mountain.', { hilly: true }],
  ['opelika', 'Opelika', 'Alabama', 32.65, -85.38, [0.5, 2.1, 2.25, 3.7], 'A depot where the Montgomery and West Point meets its branch to Columbus.'],
  ['eufaula', 'Eufaula', 'Alabama', 31.89, -85.15, [3, 3.2, 3.8, 4.4], 'A rich cotton town on the bluffs of the Chattahoochee.', { port: 'river' }],
  ['huntsville', 'Huntsville', 'Alabama', 34.73, -86.59, [3.6, 4.9, 4.98, 7.99], 'A Tennessee Valley town of fine houses, held by the Union army since 1862. The Memphis and Charleston\'s shops were here.'],
  ['decatur', 'Decatur', 'Alabama', 34.605, -86.98, [0.8, 1, 1.1, 2.8], 'Where the Memphis and Charleston crosses the Tennessee and meets the road north to Nashville. Hardly a house left standing.'],
  ['tuscumbia', 'Tuscumbia', 'Alabama', 34.73, -87.7, [1.2, 1.2, 2, 2.5], 'Below the Muscle Shoals, where the first railroad in the West was built in 1832 to carry cotton around the rapids.'],
  ['stevenson', 'Stevenson', 'Alabama', 34.87, -85.84, [0.2, 0.3, 0.5, 0.7], 'Where the Memphis and Charleston meets the Nashville and Chattanooga, and the Union army\'s depot for the push on Chattanooga.', { hilly: true }],
  // Mississippi.
  ['jackson-ms', 'Jackson', 'Mississippi', 32.3, -90.2, [3.2, 4.2, 5.2, 5.9], 'The capital, burned twice in 1863 and called Chimneyville for what was left. The New Orleans road crosses the Vicksburg road here.'],
  ['vicksburg', 'Vicksburg', 'Mississippi', 32.35, -90.87, [4.6, 12.4, 11.8, 13.4], 'The Gibraltar of the Confederacy, starved out on the Fourth of July, 1863. Its railroad runs east from the bluffs, with a ferry to the Louisiana shore.', { ...RIVER, ships: { grain: 50, merchandise: 30, passengers: 30 } }],
  ['natchez', 'Natchez', 'Mississippi', 31.56, -91.39, [6.6, 9.06, 7.06, 10.1], 'The cotton nabobs\' town on the bluff, its mansions spared, with Natchez-under-the-Hill at the landing.', { ...RIVER }],
  ['meridian', 'Meridian', 'Mississippi', 32.36, -88.7, [0.4, 2.7, 4, 10.6], 'A railroad junction Sherman wrecked in a week in 1864. "Meridian no longer exists."'],
  ['corinth', 'Corinth', 'Mississippi', 34.93, -88.52, [1.5, 1.5, 2.3, 2.1], 'The crossing of the Memphis and Charleston and the Mobile and Ohio, the vital crossroads two armies fought for in 1862.'],
  ['columbus-ms', 'Columbus', 'Mississippi', 33.5, -88.42, [3.3, 4.8, 3.6, 4.6], 'A Tombigbee river town where the women decorated both armies\' graves.', { port: 'river' }],
  ['grenada', 'Grenada', 'Mississippi', 33.77, -89.81, [2, 1.9, 2.1, 2.9], 'Where the Mississippi and Tennessee from Memphis meets the Mississippi Central.'],
  ['holly-springs', 'Holly Springs', 'Mississippi', 34.77, -89.45, [2.7, 2.4, 2.4, 2.25], 'Grant\'s supply depot, burned by Van Dorn\'s raiders in 1862, on the Mississippi Central.'],
  ['canton-ms', 'Canton', 'Mississippi', 32.61, -90.04, [1.5, 2, 2.1, 2.8], 'The northern end of the New Orleans road, where it meets the Mississippi Central.'],
  ['brookhaven', 'Brookhaven', 'Mississippi', 31.58, -90.44, [0.5, 0.8, 1.6, 2.1], 'A piney-woods town on the New Orleans, Jackson and Great Northern.'],
  ['greenville-ms', 'Greenville', 'Mississippi', 33.41, -91.03, [0.5, 0.9, 2.2, 6.66], 'A landing in the Yazoo Delta, burned in the war and rebuilt on the levee.', { ...RIVER }],
  ['biloxi', 'Biloxi', 'Mississippi', 30.41, -88.89, [0.8, 1, 1.5, 3.2], 'A fishing town and summer resort on the Mississippi Sound.', { ...SEA }],
  // Louisiana.
  ['new-orleans', 'New Orleans', 'Louisiana', 29.96, -90.07, [168.7, 191.4, 216.1, 242], 'The Crescent City, the greatest port of the South and in Union hands since 1862. The river brings it the cotton of a dozen states, and its railroads reach north toward Jackson and west into the sugar parishes.', { ...RIVER, port: 'sea', ships: { grain: 200, merchandise: 160, passengers: 160 }, draws: { grain: 2.4, merchandise: 1.2 } }],
  ['baton-rouge', 'Baton Rouge', 'Louisiana', 30.45, -91.17, [5.4, 6.5, 7.2, 10.5], 'The old capital on the first bluff above New Orleans, its capitol a burned shell.', { ...RIVER }],
  ['brashear', 'Brashear City', 'Louisiana', 29.69, -91.2, [0.3, 0.8, 2.1, 2.3], 'The end of the Opelousas road on Berwick Bay, where Charles Morgan\'s steamers sail for Galveston and Indianola.', { ...SEA }],
  ['opelousas', 'Opelousas', 'Louisiana', 30.53, -92.08, [0.8, 1.5, 1.7, 1.6], 'An Acadian prairie town that the Opelousas road was meant to reach before the war stopped it.'],
  ['lake-charles', 'Lake Charles', 'Louisiana', 30.23, -93.22, [0.2, 0.4, 0.8, 3.4], 'A sawmill village on the Calcasieu, between the bayous and the Texas line.', { industry: 'lumber' }],
  ['alexandria-la', 'Alexandria', 'Louisiana', 31.3, -92.46, [1.5, 1.2, 1.8, 2.9], 'Burned by Banks\'s army on its retreat down the Red River in 1864.', { ...RIVER }],
  ['shreveport', 'Shreveport', 'Louisiana', 32.51, -93.76, [2.2, 4.6, 8, 11.98], 'The last Confederate capital of the West, on the Red River, where the Southern Pacific begins its run for Texas.', { ...RIVER, ships: { grain: 40, merchandise: 20, passengers: 20 } }],
  ['monroe', 'Monroe', 'Louisiana', 32.51, -92.12, [1, 1.5, 2.1, 3.2], 'A landing on the Ouachita, where the Vicksburg road stops short of Texas.'],
  // Arkansas.
  ['little-rock', 'Little Rock', 'Arkansas', 34.745, -92.27, [3.7, 12.4, 13.1, 25.9], 'The capital, on the south bank of the Arkansas, held by the Union since 1863. Half its railroad to Memphis is built.', { ...RIVER, ships: { grain: 30, merchandise: 20, passengers: 20 } }],
  ['devalls-bluff', 'DeValls Bluff', 'Arkansas', 34.79, -91.46, [0.1, 0.3, 0.5, 0.6], 'A landing on the White River where the Memphis and Little Rock stops, and passengers take the boat from here.'],
  ['hopefield', 'Hopefield', 'Arkansas', 35.15, -90.13, [0.1, 0.2, 0.2, 0.2], 'A few houses on the Arkansas shore opposite Memphis, where the Memphis and Little Rock begins.'],
  ['helena', 'Helena', 'Arkansas', 34.53, -90.6, [1.5, 2.25, 3.65, 5.2], 'A Delta cotton landing on the west bank, where the Union army held off Holmes\'s attack in 1863.', { ...RIVER }],
  ['pine-bluff', 'Pine Bluff', 'Arkansas', 34.2, -92.0, [1.4, 2.1, 3.2, 9.95], 'A cotton landing on the Arkansas, below Little Rock.', { ...RIVER }],
  ['fort-smith', 'Fort Smith', 'Arkansas', 35.37, -94.42, [2, 2.2, 3.1, 11.3], 'An army post at the edge of the Indian Territory, and the head of steamboats on the Arkansas.', { ...RIVER, hilly: true }],
  ['hot-springs', 'Hot Springs', 'Arkansas', 34.5, -93.05, [0.2, 1.3, 3.55, 8.1], 'A spa in the Ouachita hills, where the springs belong to the government and the hotels to whoever can get them built.', { hilly: true }],
  // Texas.
  ['galveston', 'Galveston', 'Texas', 29.29, -94.8, [7.3, 13.8, 22.25, 29.1], 'The cotton port of Texas, on its island, where the war\'s last blockade runners came in. The Galveston, Houston and Henderson crosses to the mainland on a trestle.', { ...SEA, ships: { grain: 60, merchandise: 40, passengers: 40 }, draws: COTTON(1.4) }],
  ['houston', 'Houston', 'Texas', 29.76, -95.37, [4.85, 9.4, 16.5, 27.55], 'The railroad town of Texas, on Buffalo Bayou, where five little roads meet. The Houston and Texas Central runs north toward the cotton country.', { ships: { grain: 50, merchandise: 30, passengers: 30 }, draws: COTTON(0.6) }],
  ['beaumont', 'Beaumont', 'Texas', 30.08, -94.1, [0.3, 0.4, 3.3, 3.3], 'A sawmill town on the Neches, at the end of a railroad the war tore up.', { industry: 'lumber' }],
  ['hempstead', 'Hempstead', 'Texas', 30.1, -96.08, [0.3, 0.8, 1, 1.6], 'Six-Shooter Junction, where the Washington County road leaves the Texas Central.'],
  ['millican', 'Millican', 'Texas', 30.47, -96.2, [0.3, 0.3, 0.3, 0.3], 'The end of the Houston and Texas Central since 1860, where wagons wait for the cotton of the Brazos bottoms.'],
  ['brenham', 'Brenham', 'Texas', 30.17, -96.4, [0.5, 2, 4.1, 5.2], 'A German and Southern cotton town at the end of the Washington County Railroad.'],
  ['austin', 'Austin', 'Texas', 30.275, -97.74, [3.5, 4.4, 11, 14.6], 'The capital, on the Colorado, at the edge of the hill country. No railroad comes within eighty miles.'],
  ['san-antonio', 'San Antonio', 'Texas', 29.42, -98.49, [8.2, 12.25, 20.55, 37.7], 'The Alamo city, with Mexicans, Germans and cattlemen, freighters for the army posts, and no railroad at all.', { ships: { livestock: 30, merchandise: 20, passengers: 20 } }],
  ['waco', 'Waco', 'Texas', 31.55, -97.15, [0.75, 3, 7.3, 14.4], 'A cotton town on the Brazos, building the longest suspension bridge in the country.'],
  ['dallas', 'Dallas', 'Texas', 32.78, -96.8, [0.7, 3, 10.4, 38.1], 'A village at a ford of the Trinity in the black-waxy prairie, waiting for a railroad and promising any amount to get one.'],
  ['fort-worth', 'Fort Worth', 'Texas', 32.75, -97.33, [0.3, 0.5, 6.7, 23.1], 'An old army post on the Trinity bluff where the cattle trail north crosses the river.', { ships: { livestock: 20 } }],
  ['corsicana', 'Corsicana', 'Texas', 32.1, -96.47, [0.4, 0.8, 3.4, 6.3], 'A prairie county seat on the line of the Texas Central\'s survey north.'],
  ['sherman', 'Sherman', 'Texas', 33.64, -96.61, [0.5, 1.4, 6.1, 7.3], 'The northern Texas town nearest the Red River crossing on the road to Missouri.'],
  ['palestine', 'Palestine', 'Texas', 31.76, -95.63, [1, 1.5, 2.5, 5.8], 'A county seat in the East Texas timber on the survey of the International road.'],
  ['tyler', 'Tyler', 'Texas', 32.35, -95.3, [1, 1, 2.4, 6.9], 'An East Texas cotton town, where the Confederacy kept its prisoners at Camp Ford.'],
  ['marshall', 'Marshall', 'Texas', 32.55, -94.37, [2, 1.9, 5.6, 7.2], 'The capital of Confederate Missouri in exile, and the western end of the Southern Pacific\'s few miles of track from the Louisiana line.'],
  ['jefferson', 'Jefferson', 'Texas', 32.76, -94.35, [2, 4.2, 3.3, 2.1], 'A steamboat port on Big Cypress Bayou, linked to Shreveport by the Red River raft. The busiest town in North Texas, while the raft lasts.', { port: 'river' }],
  ['texarkana', 'Texarkana', 'Texas', 33.43, -94.05, [0.05, 0.05, 3.5, 6], 'Woods on the Arkansas line, near the old Southwest Trail.'],
  // Tennessee and Kentucky.
  ['memphis', 'Memphis', 'Tennessee', 35.15, -90.05, [22.6, 40.2, 33.6, 64.5], 'The cotton market of the Mississippi bluffs, taken by the Union gunboats in 1862. The Memphis and Charleston runs east to Chattanooga.', { ...RIVER, ships: { grain: 80, merchandise: 40, passengers: 50 }, draws: COTTON(1) }],
  ['grand-junction', 'Grand Junction', 'Tennessee', 35.05, -89.19, [0.3, 0.5, 0.6, 0.7], 'Where the Mississippi Central crosses the Memphis and Charleston.'],
  ['jackson-tn', 'Jackson', 'Tennessee', 35.61, -88.81, [2.4, 4.1, 5.4, 10], 'The West Tennessee junction of the Mobile and Ohio and the Mississippi Central.'],
  ['nashville', 'Nashville', 'Tennessee', 36.155, -86.78, [17, 25.9, 43.35, 76.2], 'The Union army\'s great depot for three years, with warehouses, hospitals and railroad shops. Its roads came through the war in better order than any in the South.', { ...RIVER, ships: { grain: 60, livestock: 20, merchandise: 60, passengers: 60 }, draws: { merchandise: 0.8 } }],
  ['clarksville', 'Clarksville', 'Tennessee', 36.525, -87.36, [5, 3.2, 3.9, 7.9], 'A dark-tobacco market on the Cumberland, on the old Memphis, Clarksville and Louisville road.', { ...RIVER }],
  ['gallatin', 'Gallatin', 'Tennessee', 36.39, -86.45, [1.5, 2.1, 2.2, 2.6], 'A Middle Tennessee town on the Louisville and Nashville, where Morgan\'s raiders burned the tunnel.'],
  ['murfreesboro', 'Murfreesboro', 'Tennessee', 35.85, -86.39, [2.9, 3.5, 3.8, 3.7], 'Stones River, where Rosecrans and Bragg fought at the turn of 1863. The Nashville and Chattanooga runs through.'],
  ['columbia-tn', 'Columbia', 'Tennessee', 35.62, -87.04, [2.5, 2.55, 3.4, 5.4], 'A mule market on the Duck River, on the road from Nashville to Decatur.'],
  ['chattanooga', 'Chattanooga', 'Tennessee', 35.04, -85.31, [2.5, 6.1, 12.9, 29.1], 'The gateway of the mountains, where the Tennessee cuts through the ridges and four railroads meet. The Union army built it into a depot and left its rolling mill behind.', { ...RIVER, hilly: true, industry: 'iron', ships: { coal: 30, merchandise: 30, passengers: 40 } }],
  ['cleveland-tn', 'Cleveland', 'Tennessee', 35.16, -84.88, [1, 1.6, 2, 2.9], 'Where the East Tennessee road divides, one line to Chattanooga, one to Dalton.', { hilly: true }],
  ['knoxville', 'Knoxville', 'Tennessee', 35.965, -83.92, [5.3, 8.7, 9.7, 22.5], 'The Unionist capital of East Tennessee, besieged by Longstreet in 1863. The valley roads run up to Virginia from here.', { ...RIVER, hilly: true, ships: { merchandise: 20, passengers: 30 } }],
  ['greeneville', 'Greeneville', 'Tennessee', 36.16, -82.83, [1, 1, 1, 1.7], 'President Johnson\'s town, where he kept a tailor\'s shop, on the East Tennessee and Virginia.', { hilly: true }],
  ['bristol', 'Bristol', 'Tennessee', 36.6, -82.19, [1, 1.2, 3, 6.2], 'A town with the state line down its main street, where the Virginia and Tennessee meets the East Tennessee road.', { hilly: true }],
  ['louisville', 'Louisville', 'Kentucky', 38.23, -85.76, [68, 100.75, 123.8, 161.1], 'At the Falls of the Ohio. Tobacco, whiskey and pork, and the Louisville and Nashville\'s home. It sold to both armies and is rich from it.', { ...RIVER, industry: 'stockyards', ships: { grain: 120, livestock: 60, merchandise: 140, passengers: 120 }, draws: { grain: 1, merchandise: 1 } }],
  ['elizabethtown', 'Elizabethtown', 'Kentucky', 37.69, -85.86, [1, 1.5, 2, 2.3], 'A county seat on the Louisville and Nashville, whose trestles Morgan burned at Christmas, 1862.'],
  ['bowling-green', 'Bowling Green', 'Kentucky', 36.99, -86.44, [2.5, 4.6, 5.1, 7.8], 'Where the Memphis branch leaves the Louisville and Nashville main line.'],
  ['lexington-ky', 'Lexington', 'Kentucky', 38.05, -84.5, [9.3, 14.8, 16.7, 21.6], 'The Bluegrass capital of horses, hemp and Henry Clay, on the road from Covington to Nicholasville.', { ships: { grain: 40, livestock: 30, passengers: 30 } }],
  ['frankfort', 'Frankfort', 'Kentucky', 38.2, -84.87, [3.7, 5.4, 6.95, 8], 'The capital, in its gorge on the Kentucky River.', { hilly: true }],
  ['henderson-ky', 'Henderson', 'Kentucky', 37.84, -87.59, [4, 4.2, 5.4, 8.8], 'A tobacco town on the Ohio across from Evansville, where the Evansville, Henderson and Nashville begins.', { ...RIVER }],
  ['paducah', 'Paducah', 'Kentucky', 37.07, -88.6, [4.6, 6.9, 8, 12.8], 'At the mouth of the Tennessee, taken by Grant in 1861 and raided by Forrest in 1864.', { ...RIVER }],
  ['columbus-ky', 'Columbus', 'Kentucky', 36.76, -89.08, [1, 1, 1, 1], 'The northern end of the Mobile and Ohio, on its bluff above the Mississippi, and a ferry takes the cars to Cairo.', { ...RIVER }],
  ['ashland', 'Ashland', 'Kentucky', 38.46, -82.64, [0.3, 1.4, 3.3, 4.2], 'An iron furnace town on the Ohio, at the mouth of the Big Sandy coal country.', { ...RIVER, hilly: true, industry: 'iron' }],
];

/** How much a town ships, by its size, before the scenario scales traffic: cotton and corn, cattle and hogs, and its travellers. */
function shipsFor(people: number): Partial<Record<Freight, number>> {
  const five = (n: number) => 5 * Math.round(n / 5);
  return {
    grain: Math.min(50, 10 + five(people / 40)),
    livestock: Math.max(5, Math.min(20, five(people / 100))),
    ...(people >= 2_000 ? { merchandise: Math.min(50, five(people / 120)) } : {}),
    passengers: Math.max(5, Math.min(50, five(people / 100))),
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

/** The South's towns, as cities of the map, with their people in 1865. */
export const SOUTH_TOWNS: City[] = ROWS.map(([id, name, state, lat, lon, census, note, extra]) => {
  const population = round(between(census, [1860, 1870, 1880, 1890], 1865) * 1000);
  const { ships, ...rest } = extra ?? {};
  return { id, name, state, lat, lon, population, note, ...(population < 2_500 ? { town: true } : {}), ...rest, ships: { ...shipsFor(population), ...(ships ?? {}) } };
});

/** Their census, in thousands, for 1860, 1870, 1880 and 1890. */
export const SOUTH_CENSUS: Record<string, number[]> = Object.fromEntries(ROWS.map((r) => [r[0], r[5]]));
