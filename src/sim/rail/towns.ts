import type { Network } from './network';
import { eraOf, isGateway, isGermany, isIndiana, isBritain, isJapan, isPacific, isSouth, onEra, refill, isWorldMap, isInterest } from './era';
import { FEVER_CUT_TOWNS, indiana1840 } from './scenarios/indiana1840';
import { gateway1847 } from './scenarios/gateway1847';
import { GATEWAY_CUT_VILLAGES } from './scenarios/gatewayTowns';
import { south1865 } from './scenarios/south1865';
import { germany1844 } from './scenarios/germany1844';
import { railwayInterest1848 } from './scenarios/railwayInterest1848';
import { railwayMania1844 } from './scenarios/railwayMania1844';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { NY_CENTRAL_1853, nyCentral1853 } from './scenarios/nyCentral1853';
import { NYC_VILLAGES } from './scenarios/nyCentralTowns';
import { BRITISH_PLACES, BRITISH_VILLAGES } from './townsBritain';
import { WEST_PLACES, WEST_VILLAGES } from './townsWest';
import { SOUTH_VILLAGES } from './townsSouth';
import { GERMAN_VILLAGES } from './townsGermany';
import { JAPANESE_VILLAGES } from './townsJapan';
import { WORLD_VILLAGES } from './worldMaps/villages';
import { WORLD_SCENARIOS } from './worldMaps';
import { japan1881 } from './scenarios/japan1881';
import { pacificRace1864 } from './scenarios/pacificRace1864';
import type { City } from './types';

// Places come in three sizes. Cities have the people, the industry and the
// money. Towns are mid-sized, with some industry and the farm trade; they are
// stations a railroad can build to. Villages are small and live by farming or
// mining, or by the oil or lumber of their region. They are not stations, but
// a line can be bent to stop at them: more miles and more cost, local business
// that grows or shrinks with the village, and sometimes aid bonds voted by the
// citizens. A booster village votes aid, though not every promise is kept; a
// grasping one holds out for a high price for its right of way; a fading one
// loses people every year.

type Pt = [number, number];

/** Places on the map outside the game's states: drawn for the look of a period map, never built to. */
export const PLACES: { name: string; at: Pt }[] = [
  { name: 'Newark', at: [-74.17, 40.73] }, { name: 'Trenton', at: [-74.76, 40.22] },
  { name: 'Wilmington', at: [-75.55, 39.74] }, { name: 'Ottawa', at: [-75.7, 45.42] }, { name: 'Quebec', at: [-71.21, 46.81] },
];

/** Villages and small towns, shown only when zoomed well in. Track is drawn through those on its way. */
export const VILLAGES: { name: string; at: Pt }[] = [
  { name: 'Amsterdam', at: [-74.19, 42.94] },
  { name: 'Little Falls', at: [-74.86, 43.04] },
  { name: 'Rome', at: [-75.46, 43.21] },
  { name: 'Canastota', at: [-75.75, 43.08] },
  { name: 'Lyons', at: [-76.99, 43.06] },
  { name: 'Palmyra', at: [-77.23, 43.06] },
  { name: 'Batavia', at: [-78.19, 43.0] },
  { name: 'Canandaigua', at: [-77.28, 42.89] },
  { name: 'Geneva', at: [-76.98, 42.87] },
  { name: 'Peekskill', at: [-73.92, 41.29] },
  { name: 'Hudson', at: [-73.79, 42.25] },
  { name: 'Kingston', at: [-74.0, 41.93] },
  { name: 'Newburgh', at: [-74.01, 41.5] },
  { name: 'Port Jervis', at: [-74.69, 41.38] },
  { name: 'Owego', at: [-76.26, 42.1] },
  { name: 'Corning', at: [-77.05, 42.14] },
  { name: 'Olean', at: [-78.43, 42.08] },
  { name: 'Salamanca', at: [-78.72, 42.16] },
  { name: 'Susquehanna', at: [-75.6, 41.94] },
  { name: 'Westfield', at: [-79.58, 42.32] },
  { name: 'Coatesville', at: [-75.82, 39.98] },
  { name: 'Huntingdon', at: [-78.01, 40.48] },
  { name: 'Tyrone', at: [-78.24, 40.67] },
  { name: 'Greensburg', at: [-79.54, 40.3] },
  { name: 'Latrobe', at: [-79.38, 40.32] },
  { name: 'Lewistown', at: [-77.57, 40.6] },
  { name: 'Ellicott City', at: [-76.8, 39.27] },
  { name: 'Harpers Ferry', at: [-77.74, 39.32] },
  { name: 'Martinsburg', at: [-77.96, 39.46] },
  { name: 'Grafton', at: [-80.02, 39.34] },
  { name: 'Fairmont', at: [-80.14, 39.48] },
  { name: 'Ashtabula', at: [-80.79, 41.87] },
  { name: 'Painesville', at: [-81.25, 41.72] },
  { name: 'Elyria', at: [-82.11, 41.37] },
  { name: 'Norwalk', at: [-82.62, 41.24] },
  { name: 'Fremont', at: [-83.12, 41.35] },
  { name: 'Bryan', at: [-84.55, 41.47] },
  { name: 'Elkhart', at: [-85.98, 41.68] },
  { name: 'La Porte', at: [-86.72, 41.61] },
  { name: 'Alliance', at: [-81.1, 40.92] },
  { name: 'Canton', at: [-81.38, 40.8] },
  { name: 'Wooster', at: [-81.94, 40.8] },
  { name: 'Crestline', at: [-82.74, 40.79] },
  { name: 'Bucyrus', at: [-82.98, 40.81] },
  { name: 'Upper Sandusky', at: [-83.28, 40.83] },
  { name: 'Plymouth', at: [-86.31, 41.34] },
  { name: 'Valparaiso', at: [-87.06, 41.47] },
  { name: 'Warsaw', at: [-85.85, 41.24] },
  { name: 'Newark', at: [-82.4, 40.06] },
  { name: 'Springfield', at: [-83.81, 39.92] },
  { name: 'Urbana', at: [-83.75, 40.11] },
  { name: 'Xenia', at: [-83.93, 39.68] },
  { name: 'Hamilton', at: [-84.56, 39.4] },
  { name: 'Delaware', at: [-83.07, 40.3] },
  { name: 'Marion', at: [-83.13, 40.59] },
  { name: 'Muncie', at: [-85.39, 40.19] },
  { name: 'Anderson', at: [-85.68, 40.11] },
  { name: 'Kokomo', at: [-86.13, 40.49] },
  { name: 'Logansport', at: [-86.36, 40.75] },
  { name: 'Crawfordsville', at: [-86.87, 40.04] },
  { name: 'Greencastle', at: [-86.86, 39.64] },
  { name: 'Columbus', at: [-85.92, 39.2] },
  { name: 'Seymour', at: [-85.89, 38.96] },
  { name: 'Madison', at: [-85.38, 38.74] },
  { name: 'Lawrenceburg', at: [-84.85, 39.09] },
  { name: 'Aurora', at: [-88.32, 41.76] },
  { name: 'Ottawa', at: [-88.84, 41.35] },
  { name: 'La Salle', at: [-89.09, 41.33] },
  { name: 'Kankakee', at: [-87.86, 41.12] },
  { name: 'Champaign', at: [-88.24, 40.12] },
  { name: 'Decatur', at: [-88.95, 39.84] },
  { name: 'Danville', at: [-87.63, 40.12] },
  { name: 'Lincoln', at: [-89.36, 40.15] },
  { name: 'Jacksonville', at: [-90.23, 39.73] },
  { name: 'Alton', at: [-90.18, 38.89] },
  { name: 'Effingham', at: [-88.54, 39.12] },
  { name: 'Mattoon', at: [-88.37, 39.48] },
  { name: 'Mendota', at: [-89.12, 41.55] },
  { name: 'Princeton', at: [-89.46, 41.37] },
  { name: 'Kewanee', at: [-89.92, 41.25] },
  { name: 'Monmouth', at: [-90.65, 40.91] },
  { name: 'Rockford', at: [-89.09, 42.27] },
  { name: 'Elgin', at: [-88.28, 42.04] },
  { name: 'Freeport', at: [-89.62, 42.3] },
  { name: 'Ypsilanti', at: [-83.61, 42.24] },
  { name: 'Battle Creek', at: [-85.18, 42.32] },
  { name: 'Niles', at: [-86.25, 41.83] },
  { name: 'Adrian', at: [-84.04, 41.9] },
  { name: 'Hillsdale', at: [-84.63, 41.92] },
  { name: 'Coldwater', at: [-85.0, 41.94] },
  { name: 'Pontiac', at: [-83.29, 42.64] },
  { name: 'Flint', at: [-83.69, 43.01] },
  { name: 'Pottsville', at: [-76.2, 40.69] },
  { name: 'Allentown', at: [-75.49, 40.6] },
  { name: 'Bethlehem', at: [-75.37, 40.62] },
  { name: 'Easton', at: [-75.22, 40.69] },
  { name: 'Sunbury', at: [-76.79, 40.86] },
  { name: 'Lock Haven', at: [-77.45, 41.14] },
  { name: 'Bellefonte', at: [-77.78, 40.91] },
  { name: 'Carlisle', at: [-77.19, 40.2] },
  { name: 'Chambersburg', at: [-77.66, 39.94] },
  { name: 'York', at: [-76.73, 39.96] },
  { name: 'Norristown', at: [-75.34, 40.12] },
  { name: 'Oil City', at: [-79.71, 41.43] },
  { name: 'Franklin', at: [-79.83, 41.4] },
  { name: 'Corry', at: [-79.64, 41.92] },
  { name: 'Warren', at: [-79.14, 41.84] },
  { name: 'New Castle', at: [-80.35, 41.0] },
  { name: 'Sharon', at: [-80.49, 41.23] },
  { name: 'Beaver', at: [-80.3, 40.69] },
  { name: 'Washington', at: [-80.25, 40.17] },
  { name: 'Uniontown', at: [-79.72, 39.9] },
  { name: 'Connellsville', at: [-79.59, 40.02] },
  { name: 'Paterson', at: [-74.17, 40.92] },
  { name: 'Elizabeth', at: [-74.21, 40.66] },
  { name: 'New Brunswick', at: [-74.45, 40.49] },
  { name: 'Princeton', at: [-74.66, 40.35] },
  { name: 'Camden', at: [-75.12, 39.93] },
  { name: 'Havre de Grace', at: [-76.09, 39.55] },
  { name: 'Elkton', at: [-75.83, 39.61] },
  { name: 'Annapolis', at: [-76.49, 38.98] },
  { name: 'Westminster', at: [-76.99, 39.58] },
  { name: 'Massillon', at: [-81.52, 40.8] },
  { name: 'Warren', at: [-80.82, 41.24] },
  { name: 'Ravenna', at: [-81.24, 41.16] },
  { name: 'Bellaire', at: [-80.75, 40.02] },
  { name: 'Cambridge', at: [-81.59, 40.03] },
  { name: 'Marietta', at: [-81.45, 39.42] },
  { name: 'Athens', at: [-82.1, 39.33] },
  { name: 'Lancaster', at: [-82.6, 39.71] },
  { name: 'Circleville', at: [-82.95, 39.6] },
  { name: 'Portsmouth', at: [-83.0, 38.73] },
  { name: 'Northampton', at: [-72.63, 42.32] },
  { name: 'Fitchburg', at: [-71.8, 42.58] },
  { name: 'Lawrence', at: [-71.16, 42.7] },
  { name: 'Salem', at: [-70.9, 42.52] },
  { name: 'Taunton', at: [-71.09, 41.9] },
  { name: 'Fall River', at: [-71.15, 41.7] },
  { name: 'New Bedford', at: [-70.93, 41.64] },
  { name: 'Norwich', at: [-72.08, 41.52] },
  { name: 'Middletown', at: [-72.65, 41.56] },
  { name: 'Waterbury', at: [-73.05, 41.56] },
  { name: 'Stamford', at: [-73.54, 41.05] },
  { name: 'Danbury', at: [-73.45, 41.39] },
  { name: 'Brattleboro', at: [-72.56, 42.85] },
  { name: 'Rutland', at: [-72.97, 43.61] },
  { name: 'Montpelier', at: [-72.58, 44.26] },
  { name: 'St. Albans', at: [-73.08, 44.81] },
  { name: 'Manchester', at: [-71.46, 42.99] },
  { name: 'Nashua', at: [-71.47, 42.77] },
  { name: 'Dover', at: [-70.87, 43.2] },
  { name: 'Saco', at: [-70.44, 43.5] },
  { name: 'Lewiston', at: [-70.21, 44.1] },
  { name: 'Island Pond', at: [-71.88, 44.81] },
  { name: 'Sherbrooke', at: [-71.89, 45.4] },
  { name: 'St. Hyacinthe', at: [-72.96, 45.63] },
  { name: 'Cornwall', at: [-74.73, 45.02] },
  { name: 'Brockville', at: [-75.68, 44.59] },
  { name: 'Belleville', at: [-77.38, 44.16] },
  { name: 'Cobourg', at: [-78.17, 43.96] },
  { name: 'Whitby', at: [-78.94, 43.88] },
  { name: 'Guelph', at: [-80.25, 43.55] },
  { name: 'Stratford', at: [-80.98, 43.37] },
  { name: 'St. Catharines', at: [-79.24, 43.16] },
  { name: 'Brantford', at: [-80.26, 43.14] },
  { name: 'Woodstock', at: [-80.75, 43.13] },
  { name: 'Chatham', at: [-82.18, 42.4] },
  { name: 'Windsor', at: [-83.03, 42.31] },
  { name: 'Port Huron', at: [-82.42, 42.97] },
  { name: 'Troy', at: [-73.69, 42.73] },
  { name: 'Racine', at: [-87.78, 42.73] },
  { name: 'Kenosha', at: [-87.82, 42.58] },
  { name: 'Janesville', at: [-89.02, 42.68] },
  { name: 'Watertown', at: [-88.72, 43.19] },
  { name: 'Waukesha', at: [-88.23, 43.01] },
  { name: 'Fond du Lac', at: [-88.45, 43.77] },
  { name: 'Oshkosh', at: [-88.54, 44.02] },
  { name: 'Sheboygan', at: [-87.71, 43.75] },
  { name: 'Portage', at: [-89.46, 43.54] },
  { name: 'Green Bay', at: [-88.0, 44.51] },
  { name: 'Gordonsville', at: [-78.19, 38.14] },
  { name: 'Culpeper', at: [-78.0, 38.47] },
  { name: 'Manassas', at: [-77.47, 38.75] },
  { name: 'Winchester', at: [-78.16, 39.19] },
  { name: 'Hampton', at: [-76.35, 37.03] },
  { name: 'Suffolk', at: [-76.58, 36.73] },
  { name: 'Farmville', at: [-78.39, 37.3] },
  { name: 'Lexington', at: [-79.44, 37.78] },
  { name: 'Big Lick', at: [-79.94, 37.27] },
  { name: 'Clarksburg', at: [-80.34, 39.28] },
  { name: 'Morgantown', at: [-79.96, 39.63] },
  { name: 'Point Pleasant', at: [-82.14, 38.84] },
  { name: 'Frankfort', at: [-84.87, 38.2] },
  { name: 'Covington', at: [-84.5, 38.86] },
  { name: 'Paris', at: [-84.25, 38.21] },
  { name: 'Maysville', at: [-83.74, 38.64] },
  { name: 'Bardstown', at: [-85.47, 37.81] },
  { name: 'Elizabethtown', at: [-85.86, 37.69] },
  { name: 'New Albany', at: [-85.82, 38.29] },
  { name: 'Jeffersonville', at: [-85.74, 38.28] },
  { name: 'Owosso', at: [-84.17, 43.0] },
  { name: 'Ionia', at: [-85.07, 42.99] },
  { name: 'Grand Haven', at: [-86.23, 43.06] },
  { name: 'Muskegon', at: [-86.25, 43.23] },
  { name: 'Saginaw', at: [-83.95, 43.42] },
  // A second gathering, so that most routes pass a village or two.
  { name: 'Cortland', at: [-76.18, 42.60] },
  { name: 'Oneonta', at: [-75.06, 42.45] },
  { name: 'Cobleskill', at: [-74.49, 42.68] },
  { name: 'Bath', at: [-77.32, 42.34] },
  { name: 'Wellsville', at: [-77.95, 42.12] },
  { name: 'Watkins', at: [-76.87, 42.38] },
  { name: 'Penn Yan', at: [-77.05, 42.66] },
  { name: 'Dansville', at: [-77.70, 42.56] },
  { name: 'Geneseo', at: [-77.82, 42.80] },
  { name: 'Attica', at: [-78.28, 42.86] },
  { name: 'Medina', at: [-78.39, 43.22] },
  { name: 'Albion', at: [-78.19, 43.25] },
  { name: 'Brockport', at: [-77.94, 43.21] },
  { name: 'Fulton', at: [-76.42, 43.32] },
  { name: 'Oneida', at: [-75.65, 43.09] },
  { name: 'Herkimer', at: [-74.99, 43.03] },
  { name: 'Saratoga Springs', at: [-73.78, 43.08] },
  { name: 'Glens Falls', at: [-73.64, 43.31] },
  { name: 'Whitehall', at: [-73.40, 43.56] },
  { name: 'Plattsburgh', at: [-73.45, 44.70] },
  { name: 'Ogdensburg', at: [-75.49, 44.69] },
  { name: 'Carthage', at: [-75.61, 43.98] },
  { name: 'Malone', at: [-74.29, 44.85] },
  { name: 'Potsdam', at: [-74.98, 44.67] },
  { name: 'Goshen', at: [-74.32, 41.40] },
  { name: 'Monticello', at: [-74.69, 41.66] },
  { name: 'Deposit', at: [-75.43, 42.06] },
  { name: 'Hancock', at: [-75.28, 41.95] },
  // The Harlem's villages up the Croton and the Harlem valley.
  { name: 'White Plains', at: [-73.76, 41.03] }, { name: 'Mount Kisco', at: [-73.71, 41.2] }, { name: 'Brewster', at: [-73.62, 41.4] },
  { name: 'Pawling', at: [-73.6, 41.56] }, { name: 'Dover Plains', at: [-73.58, 41.74] }, { name: 'Millerton', at: [-73.51, 41.95] },
  { name: 'Waverly', at: [-76.53, 42.01] },
  { name: 'Catskill', at: [-73.86, 42.22] },
  { name: 'Jamestown', at: [-79.24, 42.10] },
  { name: 'Angola', at: [-79.03, 42.64] },
  { name: 'Towanda', at: [-76.44, 41.77] },
  { name: 'Tunkhannock', at: [-75.95, 41.54] },
  { name: 'Montrose', at: [-75.88, 41.83] },
  { name: 'Honesdale', at: [-75.25, 41.58] },
  { name: 'Stroudsburg', at: [-75.19, 40.99] },
  { name: 'Mauch Chunk', at: [-75.74, 40.86] },
  { name: 'Hazleton', at: [-75.97, 40.96] },
  { name: 'Bloomsburg', at: [-76.45, 41.00] },
  { name: 'Milton', at: [-76.85, 41.01] },
  { name: 'Wellsboro', at: [-77.30, 41.75] },
  { name: 'Emporium', at: [-78.24, 41.51] },
  { name: 'Ridgway', at: [-78.73, 41.42] },
  { name: 'Clearfield', at: [-78.44, 41.03] },
  { name: 'Bradford', at: [-78.64, 41.96] },
  { name: 'Kane', at: [-78.81, 41.66] },
  { name: 'Brookville', at: [-79.08, 41.16] },
  { name: 'Kittanning', at: [-79.52, 40.82] },
  { name: 'Butler', at: [-79.90, 40.86] },
  { name: 'Blairsville', at: [-79.26, 40.43] },
  { name: 'Hollidaysburg', at: [-78.39, 40.43] },
  { name: 'Bedford', at: [-78.50, 40.02] },
  { name: 'Somerset', at: [-79.08, 40.01] },
  { name: 'Gettysburg', at: [-77.23, 39.83] },
  { name: 'Lebanon', at: [-76.41, 40.34] },
  { name: 'Columbia', at: [-76.50, 40.03] },
  { name: 'West Chester', at: [-75.61, 39.96] },
  { name: 'Doylestown', at: [-75.13, 40.31] },
  { name: 'Mifflin', at: [-77.40, 40.57] },
  { name: 'Lewisburg', at: [-76.88, 40.96] },
  { name: 'Greenville', at: [-80.39, 41.40] },
  { name: 'Girard', at: [-80.32, 42.00] },
  { name: 'Morristown', at: [-74.48, 40.80] },
  { name: 'Flemington', at: [-74.86, 40.51] },
  { name: 'Hackettstown', at: [-74.83, 40.85] },
  { name: 'Bordentown', at: [-74.71, 40.15] },
  { name: 'Laurel', at: [-76.85, 39.10] },
  { name: 'Rockville', at: [-77.15, 39.08] },
  { name: 'Oakland', at: [-79.41, 39.41] },
  { name: 'Greenfield', at: [-72.60, 42.59] },
  { name: 'Palmer', at: [-72.33, 42.16] },
  { name: 'Framingham', at: [-71.42, 42.28] },
  { name: 'Keene', at: [-72.28, 42.93] },
  { name: 'Bellows Falls', at: [-72.44, 43.13] },
  { name: 'White River Junction', at: [-72.32, 43.65] },
  { name: 'St. Johnsbury', at: [-72.02, 44.42] },
  { name: 'Bennington', at: [-73.20, 42.88] },
  { name: 'North Adams', at: [-73.11, 42.70] },
  { name: 'Great Barrington', at: [-73.36, 42.19] },
  { name: 'Willimantic', at: [-72.21, 41.71] },
  { name: 'Putnam', at: [-71.91, 41.92] },
  { name: 'Meriden', at: [-72.81, 41.54] },
  { name: 'Winsted', at: [-73.06, 41.92] },
  { name: 'Westerly', at: [-71.83, 41.38] },
  { name: 'Woonsocket', at: [-71.51, 42.00] },
  { name: 'Haverhill', at: [-71.08, 42.78] },
  { name: 'Claremont', at: [-72.35, 43.37] },
  { name: 'Laconia', at: [-71.47, 43.53] },
  { name: 'Middlebury', at: [-73.17, 44.01] },
  { name: 'Peterborough', at: [-78.32, 44.30] },
  { name: 'Barrie', at: [-79.69, 44.39] },
  { name: 'Galt', at: [-80.31, 43.36] },
  { name: 'Berlin', at: [-80.49, 43.45] },
  { name: 'Ingersoll', at: [-80.88, 43.04] },
  { name: 'St. Thomas', at: [-81.19, 42.78] },
  { name: 'Simcoe', at: [-80.30, 42.84] },
  { name: 'Oakville', at: [-79.67, 43.45] },
  { name: 'Napanee', at: [-76.95, 44.25] },
  { name: 'Prescott', at: [-75.52, 44.71] },
  { name: 'Strathroy', at: [-81.62, 42.96] },
  { name: 'Goderich', at: [-81.71, 43.74] },
  { name: 'St. Johns', at: [-73.25, 45.31] },
  { name: 'Kent', at: [-81.36, 41.15] },
  { name: 'Wellington', at: [-82.22, 41.17] },
  { name: 'Oberlin', at: [-82.22, 41.29] },
  { name: 'Tiffin', at: [-83.18, 41.11] },
  { name: 'Findlay', at: [-83.65, 41.04] },
  { name: 'Defiance', at: [-84.36, 41.28] },
  { name: 'Napoleon', at: [-84.13, 41.39] },
  { name: 'Bowling Green', at: [-83.65, 41.37] },
  { name: 'Van Wert', at: [-84.58, 40.87] },
  { name: 'Kenton', at: [-83.61, 40.65] },
  { name: 'Bellefontaine', at: [-83.76, 40.36] },
  { name: 'Sidney', at: [-84.16, 40.28] },
  { name: 'Piqua', at: [-84.24, 40.14] },
  { name: 'Eaton', at: [-84.63, 39.74] },
  { name: 'Hillsboro', at: [-83.61, 39.20] },
  { name: 'Logan', at: [-82.41, 39.54] },
  { name: 'Mount Vernon', at: [-82.49, 40.39] },
  { name: 'Coshocton', at: [-81.86, 40.27] },
  { name: 'New Philadelphia', at: [-81.45, 40.49] },
  { name: 'Cadiz', at: [-81.00, 40.27] },
  { name: 'East Liverpool', at: [-80.58, 40.62] },
  { name: 'Ashland', at: [-82.32, 40.87] },
  { name: 'Galion', at: [-82.79, 40.73] },
  { name: 'Gallipolis', at: [-82.20, 38.81] },
  { name: 'Ironton', at: [-82.68, 38.54] },
  { name: 'Jefferson', at: [-80.77, 41.74] },
  { name: 'Millersburg', at: [-81.92, 40.55] },
  { name: 'Peru', at: [-86.07, 40.75] },
  { name: 'Wabash', at: [-85.82, 40.80] },
  { name: 'Huntington', at: [-85.50, 40.88] },
  { name: 'Connersville', at: [-85.14, 39.64] },
  { name: 'Shelbyville', at: [-85.78, 39.52] },
  { name: 'Martinsville', at: [-86.43, 39.43] },
  { name: 'Brazil', at: [-87.13, 39.52] },
  { name: 'Noblesville', at: [-86.01, 40.05] },
  { name: 'Tipton', at: [-86.04, 40.28] },
  { name: 'Rensselaer', at: [-87.15, 40.94] },
  { name: 'Michigan City', at: [-86.90, 41.71] },
  { name: 'Kendallville', at: [-85.26, 41.44] },
  { name: 'Union City', at: [-84.81, 40.20] },
  { name: 'Rushville', at: [-85.45, 39.61] },
  { name: 'North Vernon', at: [-85.62, 39.01] },
  { name: 'Mitchell', at: [-86.47, 38.73] },
  { name: 'Sullivan', at: [-87.41, 39.10] },
  { name: 'Dixon', at: [-89.48, 41.84] },
  { name: 'Sterling', at: [-89.70, 41.79] },
  { name: 'Morris', at: [-88.42, 41.36] },
  { name: 'Streator', at: [-88.83, 41.12] },
  { name: 'El Paso', at: [-89.02, 40.74] },
  { name: 'Clinton', at: [-88.96, 40.15] },
  { name: 'Paxton', at: [-88.10, 40.46] },
  { name: 'Gilman', at: [-87.99, 40.77] },
  { name: 'Tuscola', at: [-88.28, 39.80] },
  { name: 'Pana', at: [-89.08, 39.39] },
  { name: 'Vandalia', at: [-89.09, 38.96] },
  { name: 'Centralia', at: [-89.13, 38.53] },
  { name: 'Olney', at: [-88.09, 38.73] },
  { name: 'Carlinville', at: [-89.88, 39.28] },
  { name: 'Litchfield', at: [-89.65, 39.18] },
  { name: 'Pekin', at: [-89.64, 40.57] },
  { name: 'DeKalb', at: [-88.75, 41.93] },
  { name: 'Belvidere', at: [-88.84, 42.26] },
  { name: 'Waukegan', at: [-87.84, 42.36] },
  { name: 'Taylorville', at: [-89.29, 39.55] },
  { name: 'Havana', at: [-90.06, 40.30] },
  { name: 'Marshall', at: [-84.96, 42.27] },
  { name: 'Dowagiac', at: [-86.11, 41.98] },
  { name: 'Three Rivers', at: [-85.63, 41.94] },
  { name: 'Sturgis', at: [-85.42, 41.80] },
  { name: 'Monroe', at: [-83.40, 41.92] },
  { name: 'Howell', at: [-83.93, 42.61] },
  { name: 'Lapeer', at: [-83.32, 43.05] },
  { name: 'Charlotte', at: [-84.84, 42.56] },
  { name: 'Hastings', at: [-85.29, 42.65] },
  { name: 'Allegan', at: [-85.86, 42.53] },
  { name: 'Holland', at: [-86.11, 42.79] },
  { name: 'Tecumseh', at: [-83.94, 42.00] },
  { name: 'Beloit', at: [-89.03, 42.51] },
  { name: 'Whitewater', at: [-88.73, 42.83] },
  { name: 'Beaver Dam', at: [-88.84, 43.46] },
  { name: 'West Bend', at: [-88.18, 43.43] },
  { name: 'Warrenton', at: [-77.80, 38.71] },
  { name: 'Orange', at: [-78.11, 38.25] },
  { name: 'Louisa', at: [-78.00, 38.03] },
  { name: 'Waynesboro', at: [-78.89, 38.07] },
  { name: 'Harrisonburg', at: [-78.87, 38.45] },
  { name: 'Strasburg', at: [-78.36, 38.99] },
  { name: 'Front Royal', at: [-78.19, 38.92] },
  { name: 'Leesburg', at: [-77.56, 39.12] },
  { name: 'Burkeville', at: [-78.20, 37.19] },
  { name: 'Liberty', at: [-79.52, 37.33] },
  { name: 'Christiansburg', at: [-80.41, 37.13] },
  { name: 'Buchanan', at: [-79.68, 37.53] },
  { name: 'Amherst', at: [-79.05, 37.59] },
  { name: 'Williamsburg', at: [-76.71, 37.27] },
  { name: 'Keyser', at: [-78.97, 39.44] },
  { name: 'Piedmont', at: [-79.05, 39.48] },
  { name: 'Kingwood', at: [-79.68, 39.47] },
  { name: 'Weston', at: [-80.47, 39.04] },
  { name: 'Ravenswood', at: [-81.76, 38.95] },
  { name: 'Buckhannon', at: [-80.23, 38.99] },
  { name: 'Georgetown', at: [-84.56, 38.21] },
  { name: 'Cynthiana', at: [-84.29, 38.39] },
  { name: 'Falmouth', at: [-84.33, 38.68] },
  { name: 'Nicholasville', at: [-84.57, 37.88] },
  { name: 'La Grange', at: [-85.38, 38.41] },
  { name: 'Carrollton', at: [-85.18, 38.68] },
  { name: 'Mount Sterling', at: [-83.94, 38.06] },
  { name: 'Versailles', at: [-84.73, 38.05] },
  { name: 'Henderson', at: [-87.59, 37.84] },
  { name: 'Owensboro', at: [-87.11, 37.77] },
];
export type TownCharacter = 'booster' | 'growing' | 'steady' | 'grasping' | 'fading';

export const CHARACTER_WORD: Record<TownCharacter, string> = {
  booster: 'boosters, keen for a railroad',
  growing: 'growing fast',
  steady: 'steady',
  grasping: 'grasping, with costly right of way',
  fading: 'fading',
};

/** Growth a year, by character. */
export const GROWTH: Record<TownCharacter, number> = { booster: 0.03, growing: 0.055, steady: 0.02, grasping: 0.02, fading: -0.015 };

/** Cities have this many people or more; smaller stations are towns. */
export const CITY_SIZE = 20_000;

export type PlaceKind = 'city' | 'town';

/** A station is a city or a town by its size. */
export function placeKind(c: Pick<City, 'population'>): PlaceKind {
  return c.population >= CITY_SIZE ? 'city' : 'town';
}

/** How a village lives: farming, unless its region digs coal, pumps oil or cuts timber. */
export type VillageTrade = 'farming' | 'mining' | 'oil' | 'lumber';

export const TRADE_WORD: Record<VillageTrade, string> = { farming: 'farming', mining: 'coal and iron mining', oil: 'oil wells', lumber: 'timber' };
/** The trade in a word, for tables. */
export const TRADE_SHORT: Record<VillageTrade, string> = { farming: 'Farming', mining: 'Mining', oil: 'Oil', lumber: 'Timber' };

/** Local business a resident brings each year, by trade, in dollars. */
export const TRADE_LOCAL: Record<VillageTrade, number> = { farming: 12, mining: 18, oil: 24, lumber: 14 };

/**
 * How closely a new line keeps to the settlements on its way, from an air line that runs straight
 * between stations to one that stops at every cluster of shacks. Each step bends the line to more
 * villages; the last two also reach the hamlets too small to show on the map, by sidings and short
 * feeders that cost money and time and earn little until the country round them fills up.
 */
export type StopLevel = 'direct' | 'main' | 'villages' | 'country' | 'every';

export const STOP_LEVELS: StopLevel[] = ['direct', 'main', 'villages', 'country', 'every'];

/** What each setting of the route does: villages taken, how far off the line, hamlets a mile and how the build slows. */
export const STOP_RULES: Record<StopLevel, {
  label: string;
  text: string;
  /** Miles of line for each village stop. */
  per: number;
  /** Most villages one line stops at. */
  max: number;
  /** How far off the straight line a village may lie, against the usual reach. */
  reach: number;
  /** Hamlets the line serves a mile, by sidings and feeders not shown on the map. */
  hamlets: number;
  /** The pace of building against the usual: stops and sidings slow the gangs. */
  pace: number;
}> = {
  direct: { label: 'Air line', text: 'Straight between stations on the easiest ground. The cheapest and quickest line, and it leaves the country between to the wagon roads.', per: Infinity, max: 0, reach: 0, hamlets: 0, pace: 1 },
  main: { label: 'Main villages', text: 'Bends only for the largest villages close to the line.', per: 40, max: 2, reach: 0.6, hamlets: 0, pace: 0.97 },
  villages: { label: 'Villages', text: 'Stops at the villages on its way, about one every twenty miles.', per: 20, max: 5, reach: 1, hamlets: 0, pace: 0.93 },
  country: { label: 'Country stops', text: 'Takes in villages further off and puts sidings at the hamlets between. More costly and slower, but the hamlets pay if the country fills up.', per: 12, max: 8, reach: 1.5, hamlets: 1 / 14, pace: 0.82 },
  every: { label: 'Every hamlet', text: 'Stops at every collection of shacks along the way, with short feeders to the ones off the line. Much more costly and slower to build. If the region grows it is a gold mine, and if it does not, a money pit.', per: 8, max: 12, reach: 2, hamlets: 1 / 6, pace: 0.68 },
};

/** Old saves and specs: towns or all stops meant the villages. */
export function normalizeStops(level: string | undefined): StopLevel {
  if (!level || level === 'direct') return 'direct';
  return (STOP_LEVELS as string[]).includes(level) ? level as StopLevel : 'villages';
}

/** Where a line stops when nothing is said: the trunk line wars run straight, elsewhere the line takes the villages. */
export function defaultStops(scenarioId: string): StopLevel {
  return scenarioId === TRUNK_LINES ? 'direct' : 'villages';
}

/** Hamlets a line of this many miles reaches at this setting. */
export function hamletsOn(miles: number, level: StopLevel): number {
  return Math.round(miles * STOP_RULES[level].hamlets);
}

/** People at a hamlet when the line is surveyed. */
export const HAMLET_PEOPLE = 220;
/** A siding, a platform and a short feeder to a hamlet. */
export const HAMLET_COST = 2_500;
/** Miles of feeder and bend for each hamlet. */
export const HAMLET_MILES = 0.6;
/** What a hamlet stop costs a year to keep: the siding, an agent, and trains stopping for little. */
export const HAMLET_UPKEEP = 700;

/**
 * How the hamlet country along a line fares a year, set when the line opens and not known before:
 * most of it fills slowly, some booms, and some never comes to anything and empties.
 */
export function hamletProspect(key: string): number {
  const r = hash(`${key}|prospect`);
  if (r < 0.25) return -0.03;
  if (r < 0.7) return 0.015;
  if (r < 0.92) return 0.04;
  return 0.08;
}

/** Local business a year from the hamlets of a line, by its age and how its region has grown (1 at the start). */
export function hamletsLocal(seg: { hamlets?: number; from: string; to: string; opened?: number }, now: number, region = 1): number {
  if (!seg.hamlets) return 0;
  const age = Math.max(0, now - (seg.opened ?? now));
  const people = HAMLET_PEOPLE * (1 + hamletProspect(`${seg.from}|${seg.to}|${seg.opened ?? 0}`)) ** age;
  // Hamlets live on the country round them: as the region grows they grow faster still, and as it fades they empty.
  return seg.hamlets * people * TRADE_LOCAL.farming * Math.max(0.3, region) ** 2;
}

export interface Town {
  name: string;
  at: Pt;
  population: number;
  character: TownCharacter;
  trade: VillageTrade;
  /** The station whose coal, iron, oil or timber the village lives by, when it lives by one. */
  near?: string;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

function character(name: string): TownCharacter {
  const r = hash(`${name}|character`);
  if (r < 0.3) return 'booster';
  if (r < 0.5) return 'growing';
  if (r < 0.8) return 'steady';
  if (r < 0.9) return 'grasping';
  return 'fading';
}

const MILES_PER_DEG = 69;

/** Flat miles east and north, good enough at this scale. */
function toMiles([lon, lat]: Pt, lat0: number): [number, number] {
  return [lon * Math.cos((lat0 * Math.PI) / 180) * MILES_PER_DEG, lat * MILES_PER_DEG];
}

/** The trade of the nearest industrial station within reach sets a village's living. */
function tradeOf(at: Pt, cities: City[]): { trade: VillageTrade; near?: string } {
  let best: { d: number; trade: VillageTrade; near: string } | null = null;
  for (const c of cities) {
    const trade: VillageTrade | null = c.industry === 'coal' || c.industry === 'iron' ? 'mining' : c.industry === 'oil' ? 'oil' : c.industry === 'lumber' ? 'lumber' : null;
    if (!trade) continue;
    const [x, y] = toMiles(at, at[1]);
    const [cx, cy] = toMiles([c.lon, c.lat], at[1]);
    const d = Math.hypot(cx - x, cy - y);
    if (d < 45 && (!best || d < best.d)) best = { d, trade, near: c.name };
  }
  return best ? { trade: best.trade, near: best.near } : { trade: 'farming' };
}

const townsOf = (villages: { name: string; at: Pt }[], cities: City[]): Town[] => villages.map((p) => ({
  ...p,
  population: Math.round((800 + hash(p.name) * 3_200) / 50) * 50,
  character: character(p.name),
  ...tradeOf(p.at, cities),
}));

// The villages of each scenario's country, put in place when a game of it comes into hand.
const AMERICA = { places: [...PLACES], villages: [...VILLAGES], towns: townsOf(VILLAGES, trunkLines1865.cities) };

/** The trunk line wars run straight between stations unless the builder chooses to take in the villages. */
export const TRUNK_LINES = 'trunk-lines-1865';
/** Every scenario has villages a line can be bent to; in the trunk line wars only when the builder asks. */
export const hasVillageStops = (_scenarioId: string) => true;

/*
 * NAMES ARE NOT IDS. Places share names across the map: Princeton in Illinois
 * and New Jersey, Warren in Ohio and Pennsylvania, Springfield, Richmond,
 * Madison and Columbus as both stations and villages. So:
 *  - A station is known by its id, never its name.
 *  - A village is known by its name *and* where it is. A line's stops are kept
 *    by name, so read a stop with `townByName(name, ends)` (or the stop's bend
 *    in `via`), and test one with `isStopAt`, never with `name ===` alone.
 *  - When dropping a place from a list because it is something else (a station,
 *    or the same village in another list), match by name and spot: `sameSpot`.
 * mapNames.test.ts checks every scenario against these rules.
 */
/** Whether two entries with this name are the same place, not namesakes miles apart. */
export const sameSpot = (p: { name: string; at: Pt }, q: { name: string; at: Pt }, degrees = 0.2) =>
  p.name === q.name && Math.abs(p.at[0] - q.at[0]) < degrees && Math.abs(p.at[1] - q.at[1]) < degrees;
const stationAt = (cities: City[]) => (p: { name: string; at: Pt }) => cities.some((c) => sameSpot(p, { name: c.name, at: [c.lon, c.lat] }));

// In the trunk line wars the villages that grew into towns are stations of their own, and leave the map's village list.
const isStation = stationAt(trunkLines1865.cities);
// More of northern Indiana's county seats and railroad villages of the 1860s, for the trunk line wars only.
const NORTH_INDIANA: { name: string; at: Pt }[] = [
  { name: 'LaGrange', at: [-85.42, 41.64] }, { name: 'Ligonier', at: [-85.59, 41.47] }, { name: 'Auburn', at: [-85.06, 41.37] },
  { name: 'Columbia City', at: [-85.49, 41.16] }, { name: 'Bluffton', at: [-85.17, 40.74] }, { name: 'Hartford City', at: [-85.37, 40.45] },
  { name: 'Delphi', at: [-86.68, 40.59] }, { name: 'Winamac', at: [-86.6, 41.05] }, { name: 'Knox', at: [-86.62, 41.3] },
  { name: 'Crown Point', at: [-87.36, 41.42] },
];
// Jeffersonville is left off the trunk line map: its road runs on to Louisville by the ferry.
const TRUNK_LEFT_OUT: { name: string; at: Pt }[] = [{ name: 'Jeffersonville', at: [-85.74, 38.28] }];
const TRUNK_VILLAGES = [...VILLAGES, ...NORTH_INDIANA].filter((v) => !isStation(v) && !TRUNK_LEFT_OUT.some((x) => sameSpot(x, v)));
const TRUNK = { places: PLACES.filter((p) => !isStation(p)), villages: TRUNK_VILLAGES, towns: townsOf(TRUNK_VILLAGES, trunkLines1865.cities) };
refill(PLACES, TRUNK.places);
refill(VILLAGES, TRUNK.villages);

export const TOWNS: Town[] = [...TRUNK.towns];

// Two villages can share a name (Princeton in Illinois and in New Jersey), so a name may stand for more than one.
const BY_NAME = new Map<string, Town[]>();
const index = (into: Map<string, Town[]>, towns: Town[]) => {
  into.clear();
  for (const t of towns) into.set(t.name, [...(into.get(t.name) ?? []), t]);
  return into;
};
index(BY_NAME, TOWNS);
let britain: typeof AMERICA | undefined;
let interest: typeof AMERICA | undefined;

// The villages of Railroad Fever: the American ones that are not towns of the game in 1840, and the county seats and river landings of Indiana.
const INDIANA_VILLAGES: { name: string; at: Pt }[] = [
  { name: 'Rushville', at: [-85.45, 39.61] }, { name: 'Knightstown', at: [-85.53, 39.8] }, { name: 'Martinsville', at: [-86.43, 39.43] },
  { name: 'Rising Sun', at: [-84.85, 38.95] }, { name: 'Vevay', at: [-85.07, 38.75] },
  { name: 'Corydon', at: [-86.12, 38.21] }, { name: 'Paoli', at: [-86.47, 38.56] }, { name: 'Spencer', at: [-86.76, 39.29] },
  { name: 'Rockville', at: [-87.23, 39.76] }, { name: 'Covington', at: [-87.39, 40.14] }, { name: 'Attica', at: [-87.25, 40.29] },
  { name: 'Williamsport', at: [-87.29, 40.29] }, { name: 'Frankfort', at: [-86.51, 40.28] }, { name: 'Tipton', at: [-86.04, 40.28] },
  { name: 'Rochester', at: [-86.22, 41.06] }, { name: 'Crown Point', at: [-87.36, 41.42] }, { name: 'Mishawaka', at: [-86.16, 41.66] },
  { name: 'Bluffton', at: [-85.17, 40.74] }, { name: 'Decatur', at: [-84.93, 40.83] }, { name: 'Portland', at: [-84.98, 40.43] },
  { name: 'Winchester', at: [-84.98, 40.17] }, { name: 'Liberty', at: [-84.93, 39.64] }, { name: 'Edinburgh', at: [-85.97, 39.35] }, { name: 'Brownstown', at: [-86.04, 38.88] },
  { name: 'Washington', at: [-87.17, 38.66] }, { name: 'Jasper', at: [-86.93, 38.39] }, { name: 'Mount Vernon', at: [-87.9, 37.93] },
  { name: 'Boonville', at: [-87.27, 38.05] }, { name: 'Rockport', at: [-87.05, 37.88] }, { name: 'Sullivan', at: [-87.41, 39.1] },
  { name: 'Kendallville', at: [-85.26, 41.44] }, { name: 'Auburn', at: [-85.06, 41.37] }, { name: 'Angola', at: [-85.0, 41.63] },
  { name: 'Ligonier', at: [-85.59, 41.47] }, { name: 'Columbia City', at: [-85.49, 41.16] }, { name: 'Marion', at: [-85.66, 40.56] },
  { name: 'Hartford City', at: [-85.37, 40.45] }, { name: 'Plainfield', at: [-86.4, 39.7] }, { name: 'Brazil', at: [-87.13, 39.52] },
  { name: 'Mitchell', at: [-86.47, 38.73] }, { name: 'Versailles', at: [-85.25, 39.07] }, { name: 'Dillsboro', at: [-85.06, 39.02] },
];
let indiana: typeof AMERICA | undefined;
// The British villages that are not towns of the game.
function britishTowns(cities: City[]): typeof AMERICA {
  const taken = stationAt(cities);
  const villages = BRITISH_VILLAGES.filter((v) => !taken(v));
  return { places: BRITISH_PLACES, villages, towns: townsOf(villages, cities) };
}
function indianaTowns(): typeof AMERICA {
  const taken = stationAt(indiana1840.cities);
  // The Indiana list has its own spot for a village the American list has too; a namesake elsewhere stays.
  // The small towns cut to thin out a crowded map leave no village behind either.
  const cut = (v: { name: string; at: Pt }) => FEVER_CUT_TOWNS.some((c) => sameSpot(c, v, 0.3));
  const villages = [...AMERICA.villages.filter((v) => !taken(v) && !INDIANA_VILLAGES.some((i) => sameSpot(i, v, 0.5))), ...INDIANA_VILLAGES.filter((v) => !taken(v))].filter((v) => !cut(v));
  return { places: AMERICA.places, villages, towns: townsOf(villages, indiana1840.cities) };
}
// The Gateway to Chicago: Railroad Fever's villages and its towns that are not stations here, and the Iowa villages of the West.
let gateway: typeof AMERICA | undefined;
function gatewayTowns(): typeof AMERICA {
  const fever = indianaTowns();
  const taken = stationAt(gateway1847.cities);
  const kept = new Set(gateway1847.cities.map((c) => c.id));
  const dropped = [...indiana1840.cities.filter((c) => !kept.has(c.id)).map((c) => ({ name: c.name, at: [c.lon, c.lat] as Pt })), ...FEVER_CUT_TOWNS];
  const west = WEST_VILLAGES.filter((v) => v.at[0] < -90.3 && v.at[0] > -94.2 && v.at[1] > 38.5 && v.at[1] < 43.6);
  const every = [...fever.villages, ...dropped, ...west].filter((v, i, all) => !taken(v) && all.findIndex((o) => sameSpot(o, v, 0.1)) === i);
  // A quarter of them were cut to thin out the map; lines an old save built to one keep its stop.
  const villages = every.filter((v) => !GATEWAY_CUT_VILLAGES.some((c) => sameSpot(c, v, 0.01)));
  gatewayCut = index(new Map(), townsOf(every.filter((v) => !villages.includes(v)), gateway1847.cities));
  return { places: AMERICA.places, villages, towns: townsOf(villages, gateway1847.cities) };
}
let gatewayCut: Map<string, Town[]> | undefined;
// New York in the fifties: its stations at Rome, Batavia, Geneva and the like are not villages as well.
let nyc: typeof AMERICA | undefined;
function nyCentralTowns(): typeof AMERICA {
  const taken = stationAt(nyCentral1853.cities);
  // Its own villages too, the depots of its old roads and more of the empty country.
  const villages = [...AMERICA.villages, ...NYC_VILLAGES].filter((v, i, all) => !taken(v) && all.findIndex((o) => sameSpot(o, v, 0.1)) === i);
  return { places: AMERICA.places.filter((p) => !taken(p)), villages, towns: townsOf(villages, nyCentral1853.cities) };
}
let west: typeof AMERICA | undefined;
// The South: the old villages of Virginia, Kentucky and the Ohio shore, and the South's own.
let south: typeof AMERICA | undefined;
function southTowns(): typeof AMERICA {
  const taken = stationAt(south1865.cities);
  const old = AMERICA.villages.filter((v) => v.at[1] < 39.5);
  const villages = [...old, ...SOUTH_VILLAGES].filter((v, i, all) => !taken(v) && all.findIndex((o) => sameSpot(o, v, 0.1)) === i);
  return { places: AMERICA.places, villages, towns: townsOf(villages, south1865.cities) };
}
let germany: typeof AMERICA | undefined;
function germanTowns(): typeof AMERICA {
  const taken = stationAt(germany1844.cities);
  const villages = GERMAN_VILLAGES.filter((v) => !taken(v));
  return { places: [], villages, towns: townsOf(villages, germany1844.cities) };
}
// Japan's post towns and little ports, and those of each map of the wider world.
let japan: typeof AMERICA | undefined;
const world = new Map<string, typeof AMERICA>();
function ownTowns(list: { name: string; at: Pt }[], cities: City[]): typeof AMERICA {
  const taken = stationAt(cities);
  const villages = list.filter((v, i, all) => !taken(v) && all.findIndex((o) => sameSpot(o, v, 0.1)) === i);
  return { places: [], villages, towns: townsOf(villages, cities) };
}
function worldTowns(id: string): typeof AMERICA {
  let g = world.get(id);
  if (!g) world.set(id, (g = ownTowns(WORLD_VILLAGES[id] ?? [], WORLD_SCENARIOS.find((s) => s.id === id)?.cities ?? [])));
  return g;
}
onEra((id) => {
  const g = isWorldMap(id) ? worldTowns(id) : isJapan(id) ? (japan ??= ownTowns(JAPANESE_VILLAGES, japan1881.cities)) : isInterest(id) ? (interest ??= britishTowns(railwayInterest1848.cities)) : isBritain(id) ? (britain ??= britishTowns(railwayMania1844.cities))
    : isGermany(id) ? (germany ??= germanTowns())
    : isPacific(id) ? (west ??= { places: WEST_PLACES, villages: WEST_VILLAGES, towns: townsOf(WEST_VILLAGES, pacificRace1864.cities) })
    : isIndiana(id) ? (indiana ??= indianaTowns())
    : isGateway(id) ? (gateway ??= gatewayTowns())
    : isSouth(id) ? (south ??= southTowns())
    : id === TRUNK_LINES ? TRUNK
    : id === NY_CENTRAL_1853 ? (nyc ??= nyCentralTowns())
    : AMERICA;
  refill(PLACES, g.places);
  refill(VILLAGES, g.villages);
  refill(TOWNS, g.towns);
  index(BY_NAME, TOWNS);
});

// Lines a trunk line game built to the villages before they were taken off keep their stops' business.
const OLD_STOPS = index(new Map(), AMERICA.towns);

/** Miles from a point to a stretch of line between two points. */
function milesOffLine(p: Pt, [a, b]: [Pt, Pt]): number {
  const lat0 = (a[1] + b[1]) / 2;
  const [px, py] = toMiles(p, lat0);
  const [ax, ay] = toMiles(a, lat0);
  const [bx, by] = toMiles(b, lat0);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * The village a stop's name stands for. Where two villages share the name,
 * the one nearest the point given, or nearest the line between two points.
 */
export function townByName(name: string, near?: Pt | [Pt, Pt]): Town | undefined {
  const cut = isGateway(eraOf()) ? gatewayCut?.get(name) : undefined;
  const all = cut ? [...(BY_NAME.get(name) ?? []), ...cut] : BY_NAME.get(name) ?? (eraOf() === TRUNK_LINES ? OLD_STOPS.get(name) : undefined);
  if (!all?.length) return undefined;
  if (all.length === 1 || !near) return all[0];
  const off = (t: Town) => (typeof near[0] === 'number' ? pointMiles(t.at, near as Pt) : milesOffLine(t.at, near as [Pt, Pt]));
  return all.reduce((best, t) => (off(t) < off(best) ? t : best));
}

/** Whether the stop a line lists under this name is this very village, and not another of the same name. */
export function isStopAt(town: Town, name: string, ends: [Pt, Pt], at?: Pt): boolean {
  if (name !== town.name) return false;
  if (at) return pointMiles(at, town.at) < 5;
  const t = townByName(name, ends);
  return !!t && t.at[0] === town.at[0] && t.at[1] === town.at[1];
}

/** A village's people after some years of growth or decline. */
export function townPopulation(t: Town, years: number): number {
  return t.population * (1 + GROWTH[t.character]) ** Math.max(0, years);
}

/** The most villages a line stops at, at the usual setting. */
export const MAX_STOPS = STOP_RULES.villages.max;

/** Villages a line between two stations could stop at, in order, with how far each lies off the straight line. */
export function townsOnRoute(network: Network, from: string, to: string, level: StopLevel | string): { town: Town; off: number }[] {
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b) return [];
  return townsBetween(network, [a.lon, a.lat], [b.lon, b.lat], level);
}

/** Villages a line between two points could stop at: from a station, or from a junction on a line already built. */
export function townsBetween(network: Network, from: Pt, to: Pt, level: StopLevel | string, all = false): { town: Town; off: number }[] {
  const rule = STOP_RULES[normalizeStops(level)];
  if (rule.max === 0) return [];
  const lat0 = (from[1] + to[1]) / 2;
  const [ax, ay] = toMiles(from, lat0);
  const [bx, by] = toMiles(to, lat0);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const len = Math.sqrt(len2);
  if (len < 15) return [];
  const limit = Math.min(15, Math.max(5, len * 0.08)) * rule.reach;
  let stations: [number, number][] | undefined;
  // A village by a station is the station's own: looked for only among the few the line passes.
  const nearStation = (x: number, y: number) => (stations ??= [...network.cities.values()].map((c) => toMiles([c.lon, c.lat], lat0))).some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 8);
  return TOWNS
    .map((town) => {
      const [x, y] = toMiles(town.at, lat0);
      const t = ((x - ax) * dx + (y - ay) * dy) / len2;
      const off = Math.abs((x - ax) * dy - (y - ay) * dx) / len;
      return { town, t, off, x, y };
    })
    .filter(({ t, off, x, y }) => t > 0.04 && t < 0.96 && off < limit && !nearStation(x, y))
    // The few stops of a sparing line are the biggest places; the rest are the nearest to the straight line.
    .sort((p, q) => (rule.max <= 2 ? q.town.population - p.town.population : p.off - q.off))
    .slice(0, all ? Infinity : Math.min(rule.max, Math.max(1, Math.round(len / rule.per))))
    .sort((p, q) => p.t - q.t)
    .map(({ town, off }) => ({ town, off }));
}

/** How far off a line a village can be and still be reached by a feeder added later, as the route setting that reaches as far. */
export const ADDED_STOP_REACH: StopLevel = 'country';

/** Villages near a line already built that it does not stop at, nearest the line first. */
export function villagesNear(network: Network, from: Pt, to: Pt, served: string[]): { town: Town; off: number }[] {
  return townsBetween(network, from, to, ADDED_STOP_REACH, true)
    .filter(({ town }) => !served.includes(town.name))
    .sort((a, b) => a.off - b.off);
}

/** Miles of feeder track to bring a line round to a village this far off it. */
export const feederMiles = (off: number) => Math.round(off * 0.9 + 1);

/** Depot and right of way at each village. */
export const DEPOT_COST = 5_000;
/** What a grasping village adds for its right of way. */
export const GRASPING_COST = 9_000;
/** Aid bonds a booster village promises, a resident. */
export const AID_PER_PERSON = 6;
/** Chance a booster village pays what it promised. */
export const AID_PAID = 0.7;

/** One village a surveyed line stops at, with what it brings and what it costs. */
export interface StopDetail {
  town: Town;
  /** Miles off the straight line. */
  off: number;
  /** Miles the line bends out of its way to reach it. */
  miles: number;
  /** People there now. */
  people: number;
  /** Local business a year to start. */
  business: number;
  /** Depot and right of way, before the contractor's terms. */
  site: number;
  /** The whole extra to stop there, bend and depot, on the contractor's terms; set by the survey. */
  cost?: number;
  /** Aid bonds promised, if boosters. */
  aid: number;
  /** Growth a year. */
  growth: number;
}

export interface StopsSurvey {
  stops: StopDetail[];
  /** Miles the line bends out of its way. */
  extraMiles: number;
  /** Depots and right of way, before the contractor's terms. */
  extraCost: number;
  /** Aid bonds promised by booster villages, if they keep their word. */
  aidPromised: number;
  /** People at the stops when the line is surveyed. */
  people: number;
  /** Local business a year from the stops, to start. */
  business: number;
  /** Hamlets reached by sidings and feeders not on the map. */
  hamlets: number;
  /** What the hamlets add each year to keep. */
  hamletUpkeep: number;
}

export function stopsSurvey(network: Network, from: string, to: string, level: StopLevel | string): StopsSurvey {
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b) return stopsSurveyBetween(network, [0, 0], [0, 0], 'direct');
  return stopsSurveyBetween(network, [a.lon, a.lat], [b.lon, b.lat], level);
}

/** Miles between two points, as the crow flies. */
export function pointMiles(a: Pt, b: Pt): number {
  const lat0 = (a[1] + b[1]) / 2;
  const [ax, ay] = toMiles(a, lat0);
  const [bx, by] = toMiles(b, lat0);
  return Math.hypot(bx - ax, by - ay);
}

/** A village stop surveyed: its bend, people, business, depot and promises, `years` after the game began. */
export function stopDetail({ town, off }: { town: Town; off: number }, years = 0): StopDetail {
  const people = Math.round(townPopulation(town, years) / 10) * 10;
  return {
    town, off,
    miles: off * 0.9 + 1,
    people,
    business: people * TRADE_LOCAL[town.trade],
    site: DEPOT_COST + (town.character === 'grasping' ? GRASPING_COST : 0),
    aid: town.character === 'booster' ? people * AID_PER_PERSON : 0,
    growth: GROWTH[town.character],
  };
}

export function stopsSurveyBetween(network: Network, from: Pt, to: Pt, level: StopLevel | string, years = 0): StopsSurvey {
  const lvl = normalizeStops(level);
  const stops = townsBetween(network, from, to, lvl).map((x) => stopDetail(x, years));
  const hamlets = hamletsOn(pointMiles(from, to), lvl);
  const extraMiles = Math.round(stops.reduce((s, x) => s + x.miles, 0) + hamlets * HAMLET_MILES);
  const extraCost = stops.reduce((s, x) => s + x.site, 0) + hamlets * HAMLET_COST;
  const aidPromised = Math.round(stops.reduce((s, x) => s + x.aid, 0) / 1000) * 1000;
  const people = stops.reduce((s, x) => s + x.people, 0) + hamlets * HAMLET_PEOPLE;
  const business = stops.reduce((s, x) => s + x.business, 0) + hamlets * HAMLET_PEOPLE * TRADE_LOCAL.farming;
  return { stops, extraMiles, extraCost, aidPromised, people, business, hamlets, hamletUpkeep: hamlets * HAMLET_UPKEEP };
}

/** Local business a year from the villages a segment stops at. */
export function townsLocal(stops: string[] | undefined, years: number, ends?: [Pt, Pt]): number {
  let s = 0;
  for (const name of stops ?? []) {
    const t = townByName(name, ends);
    if (t) s += townPopulation(t, years) * TRADE_LOCAL[t.trade];
  }
  return s;
}
