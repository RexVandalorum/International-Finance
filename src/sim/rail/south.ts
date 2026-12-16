import type { StateFacts } from './states';
import type { LegislatureInfo } from './politics';
import type { Lobbyist, LobbyistId } from './lobbyist';

// The states of the Reconstruction South: their census, their legislatures,
// the men in their offices and the lobbyists who work them. The census
// figures are rounded from the counts of 1860, 1870 and 1880. In 1865 the
// Reconstruction legislatures are friendly to anything that promises to
// rebuild: they will endorse a road's bonds, and the towns will vote aid. The
// party opposed to the Republicans calls itself Conservative until the
// Redemption makes it the Democracy again.

/** The ten states of the old Confederacy on the map, with Texas. */
export const SOUTHERN_STATES = ['Tennessee', 'North Carolina', 'South Carolina', 'Georgia', 'Florida', 'Alabama', 'Mississippi', 'Louisiana', 'Arkansas', 'Texas'] as const;

const C = 'Conservative';

export const SOUTH_FACTS: Record<string, StateFacts> = {
  Tennessee: { people: [1110, 1259, 1542], foreign: 1, towns: 8, trades: 'Corn, hogs, mules, cotton in the west, coal and iron in the east', lean: -0.1, opposition: C },
  'North Carolina': { people: [993, 1071, 1400], foreign: 0, towns: 3, trades: 'Tobacco, cotton, naval stores, corn and hill farms', lean: -0.1, opposition: C },
  'South Carolina': { people: [704, 706, 996], foreign: 1, towns: 9, trades: 'Cotton, rice, phosphate rock and the port of Charleston', lean: 0.15, opposition: C },
  Georgia: { people: [1057, 1184, 1542], foreign: 1, towns: 8, trades: 'Cotton, the Atlanta and Augusta trade, timber and naval stores', lean: -0.25, opposition: C },
  Florida: { people: [140, 188, 269], foreign: 3, towns: 8, trades: 'Cotton, cattle, timber, oranges and winter visitors', lean: 0, opposition: C },
  Alabama: { people: [964, 997, 1263], foreign: 1, towns: 6, trades: 'Cotton, the port of Mobile, and coal and iron waiting in the hills', lean: -0.1, opposition: C },
  Mississippi: { people: [791, 828, 1132], foreign: 1, towns: 4, trades: 'Cotton on the Delta and the black prairie, and little else', lean: 0.05, opposition: C },
  Louisiana: { people: [708, 727, 940], foreign: 8, towns: 26, trades: 'Sugar, cotton, rice and the port of New Orleans', lean: 0.05, opposition: C },
  Arkansas: { people: [435, 484, 803], foreign: 1, towns: 3, trades: 'Cotton on the bottoms, timber, and hill farms', lean: -0.05, opposition: C },
  Texas: { people: [604, 819, 1592], foreign: 8, towns: 7, trades: 'Cotton, cattle, the Galveston wharves and empty land', lean: -0.3, opposition: C },
};

export const SOUTH_LEGISLATURES: Record<string, LegislatureInfo> = {
  Tennessee: { name: 'The Tennessee general assembly', price: 35_000, base: 0.4, aid: 2000 },
  'North Carolina': { name: 'The North Carolina general assembly', price: 30_000, base: 0.45, aid: 2000 },
  'South Carolina': { name: 'The South Carolina general assembly', price: 30_000, base: 0.5, aid: 2000 },
  Georgia: { name: 'The Georgia general assembly', price: 35_000, base: 0.45, aid: 2500 },
  Florida: { name: 'The Florida legislature', price: 15_000, base: 0.5, aid: 2000 },
  Alabama: { name: 'The Alabama legislature', price: 30_000, base: 0.5, aid: 2500 },
  Mississippi: { name: 'The Mississippi legislature', price: 25_000, base: 0.4, aid: 2000 },
  Louisiana: { name: 'The Louisiana legislature', price: 40_000, base: 0.45, aid: 2000 },
  Arkansas: { name: 'The Arkansas general assembly', price: 20_000, base: 0.5, aid: 2500 },
  Texas: { name: 'The Texas legislature', price: 30_000, base: 0.4, aid: 3000 },
};

type Temper = 'venal' | 'ambitious' | 'principled';
/** Governor, speaker and railroad chairman of each state. Invented, though their kind was real. */
export const SOUTH_OFFICIALS: [string, [string, Temper], [string, Temper], [string, Temper]][] = [
  ['Tennessee', ['Josiah Fentress', 'principled'], ['Wiley Cheatham', 'venal'], ['Absalom Gwin', 'ambitious']],
  ['North Carolina', ['Rufus Jarvis', 'ambitious'], ['Byrd Littlejohn', 'venal'], ['Hezekiah Pool', 'venal']],
  ['South Carolina', ['Horace Leland Bowen', 'ambitious'], ['Jonas Purvis', 'venal'], ['Lucius Simkins', 'venal']],
  ['Georgia', ['Augustus Bullard', 'ambitious'], ['Hannibal Kimbrough', 'venal'], ['Thaddeus Lowe Habersham', 'principled']],
  ['Florida', ['Ossian Reed', 'ambitious'], ['Marcellus Dyke', 'venal'], ['Silas Niblack', 'venal']],
  ['Alabama', ['Wager Lindsay', 'ambitious'], ['Greenberry Lacy', 'venal'], ['Noah Sledge', 'principled']],
  ['Mississippi', ['Ridgley Tarbell', 'ambitious'], ['Jethro Furlong', 'venal'], ['Ezekiel Pease', 'principled']],
  ['Louisiana', ['Achille Fontenot', 'ambitious'], ['Durant Leblanc', 'venal'], ['Oscar Mercier', 'venal']],
  ['Arkansas', ['Lafayette Gantt', 'ambitious'], ['Ozias Brundidge', 'venal'], ['Solon Yell', 'venal']],
  ['Texas', ['Ashbel Kittrell', 'ambitious'], ['Jubal Matlock', 'venal'], ['Sterling Cobb', 'principled']],
];

/** Which states border which, for the lobby's expansion preset. The old neighbours keep theirs. */
export function southNeighbors(america: Record<string, string[]>): Record<string, string[]> {
  return {
    ...america,
    Maryland: ['Pennsylvania', 'Delaware', 'West Virginia', 'Virginia'],
    Virginia: ['Maryland', 'West Virginia', 'Kentucky', 'Tennessee', 'North Carolina'],
    'West Virginia': ['Pennsylvania', 'Maryland', 'Ohio', 'Virginia', 'Kentucky'],
    Kentucky: ['Ohio', 'Indiana', 'Illinois', 'Missouri', 'West Virginia', 'Virginia', 'Tennessee'],
    Missouri: ['Illinois', 'Kentucky', 'Tennessee', 'Arkansas'],
    Illinois: ['Indiana', 'Missouri', 'Kentucky'],
    Tennessee: ['Kentucky', 'Virginia', 'North Carolina', 'Georgia', 'Alabama', 'Mississippi', 'Arkansas', 'Missouri'],
    'North Carolina': ['Virginia', 'Tennessee', 'Georgia', 'South Carolina'],
    'South Carolina': ['North Carolina', 'Georgia'],
    Georgia: ['North Carolina', 'South Carolina', 'Tennessee', 'Alabama', 'Florida'],
    Florida: ['Georgia', 'Alabama'],
    Alabama: ['Tennessee', 'Georgia', 'Florida', 'Mississippi'],
    Mississippi: ['Tennessee', 'Alabama', 'Louisiana', 'Arkansas'],
    Louisiana: ['Mississippi', 'Arkansas', 'Texas'],
    Arkansas: ['Missouri', 'Tennessee', 'Mississippi', 'Louisiana', 'Texas'],
    Texas: ['Louisiana', 'Arkansas'],
  };
}

/** The lobby of the Reconstruction South: the same men, where they would have worked, and new faces in Richmond and New Orleans. */
export function southLobbyists(east: Record<LobbyistId, Lobbyist>): Partial<Record<LobbyistId, Lobbyist>> {
  return {
    ...east,
    ward: { ...east.ward, network: ['Congress', 'Maryland', 'Virginia'], blurb: 'Gourmet, poet and the best-loved host in Washington, who has a Southern client for every claim before Congress. Congressmen come for the terrapin and stay for the arguments.' },
    weed: { ...east.weed, name: 'Gen. Beverley Ashby', title: 'The Richmond man', network: ['Virginia', 'North Carolina', 'West Virginia', 'Tennessee'], blurb: 'A Confederate brigadier with a pardon from President Johnson. He knows the Conservatives of every capitol from Richmond to Nashville, and which Republicans will take a pass and a dinner.' },
    hanley: { ...east.hanley, title: 'The carpetbag colonel', network: ['South Carolina', 'Georgia', 'Florida', 'Alabama'], blurb: 'A Union colonel who stayed on after the surrender. He has friends in every Reconstruction legislature from Columbia to Montgomery, and lends them money at election time.' },
    beckwith: { ...east.beckwith, title: 'The Gulf man', network: ['Louisiana', 'Mississippi', 'Arkansas', 'Texas'], blurb: 'Knows the Mechanics\' Institute crowd in New Orleans and the cattlemen of Austin, and what each of them wants for his vote.' },
  };
}

/** The states where the Southern Homestead Act of 1866 and the revived grants of the 1850s give a new road federal land. */
export const SOUTH_LAND_GRANT_STATES = ['Alabama', 'Mississippi', 'Louisiana', 'Arkansas', 'Florida'];
