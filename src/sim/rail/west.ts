// The country of the race for the Pacific: the states and territories west
// of Lake Michigan, their legislatures and the men who run them, as the
// American tables have them for the East. Each module that keeps a table by
// state takes the western one from here when a game of the race is in hand.
//
// Census figures are rounded from the counts of 1860, 1870 and 1880; where a
// territory had not yet been organized, its first figure counts the settlers
// in the country it was made from. The officials are invented, as the
// eastern ones are.

import type { StateFacts } from './states';
import type { LegislatureInfo } from './politics';
import type { Lobbyist, LobbyistId } from './lobbyist';

export const WEST_STATES = [
  'Illinois', 'Wisconsin', 'Missouri', 'Iowa', 'Minnesota', 'Kansas', 'Nebraska', 'Dakota', 'Colorado', 'Wyoming',
  'Utah', 'Nevada', 'California', 'Oregon', 'Washington', 'Idaho', 'Montana', 'New Mexico', 'Arizona',
] as const;

/** The legislatures of the West. The territories are cheap, friendly and hungry for any railroad at all. */
export const WEST_LEGISLATURES: Record<string, LegislatureInfo> = {
  Illinois: { name: 'The Illinois general assembly', price: 60_000, base: 0.2, aid: 4000, granger: 1871 },
  Wisconsin: { name: 'The Wisconsin legislature', price: 40_000, base: 0.3, aid: 4000, granger: 1874 },
  Missouri: { name: 'The Missouri general assembly', price: 40_000, base: 0.3, aid: 3000, granger: 1874 },
  Iowa: { name: 'The Iowa general assembly', price: 40_000, base: 0.4, aid: 4000, granger: 1874 },
  Minnesota: { name: 'The Minnesota legislature', price: 30_000, base: 0.4, aid: 4000, granger: 1871 },
  Kansas: { name: 'The Kansas legislature', price: 30_000, base: 0.5, aid: 5000, granger: 1874 },
  Nebraska: { name: 'The Nebraska legislature', price: 20_000, base: 0.5, aid: 4000 },
  Dakota: { name: 'The Dakota territorial legislature', price: 10_000, base: 0.6, aid: 2000 },
  Colorado: { name: 'The Colorado territorial legislature', price: 15_000, base: 0.5, aid: 3000 },
  Wyoming: { name: 'The Wyoming territorial legislature', price: 8_000, base: 0.5 },
  Utah: { name: 'The Utah territorial legislature', price: 25_000, base: 0.1 },
  Nevada: { name: 'The Nevada legislature', price: 30_000, base: 0.3, aid: 2000 },
  California: { name: 'The California legislature', price: 70_000, base: 0.2, aid: 3000, granger: 1879 },
  Oregon: { name: 'The Oregon legislative assembly', price: 25_000, base: 0.3, aid: 2000 },
  Washington: { name: 'The Washington territorial legislature', price: 10_000, base: 0.5, aid: 2000 },
  Idaho: { name: 'The Idaho territorial legislature', price: 8_000, base: 0.4 },
  Montana: { name: 'The Montana territorial legislature', price: 10_000, base: 0.4, aid: 2000 },
  'New Mexico': { name: 'The New Mexico territorial legislature', price: 12_000, base: 0.3 },
  Arizona: { name: 'The Arizona territorial legislature', price: 8_000, base: 0.4 },
};

/** What a railroad man would know of each western state and territory before he sent a lobbyist there. */
export const WEST_FACTS: Record<string, StateFacts> = {
  Iowa: { people: [675, 1194, 1625], foreign: 17, towns: 13, trades: 'Corn, hogs, wheat and cattle', lean: 0.35 },
  Minnesota: { people: [172, 440, 781], foreign: 34, towns: 16, trades: 'Wheat, flour milling at the falls and pine lumber', lean: 0.3 },
  Kansas: { people: [107, 364, 996], foreign: 13, towns: 14, trades: 'Corn, wheat and the Texas cattle drives', lean: 0.45 },
  Nebraska: { people: [29, 123, 452], foreign: 25, towns: 18, trades: 'Corn, cattle and the overland freighting trade', lean: 0.3 },
  Dakota: { people: [5, 14, 135], foreign: 34, towns: 2, trades: 'Furs, army posts, and the wheat farms of the Red River valley', lean: 0.2 },
  Colorado: { people: [34, 40, 194], foreign: 16, towns: 31, trades: 'Gold and silver mining, cattle and the freighting trade', lean: 0.15 },
  Wyoming: { people: [3, 9, 21], foreign: 39, towns: 30, trades: 'Cattle, coal and the railroad', lean: 0.1 },
  Utah: { people: [40, 87, 144], foreign: 35, towns: 33, trades: 'Irrigated farms, the Church\'s cooperative stores, and silver in the canyons', lean: -0.3, opposition: 'People\'s' },
  Nevada: { people: [7, 42, 62], foreign: 44, towns: 31, trades: 'The Comstock silver mines', lean: 0.15 },
  California: { people: [380, 560, 865], foreign: 37, towns: 37, trades: 'Gold, wheat, wool, the port of San Francisco and the Comstock money', lean: 0 },
  Oregon: { people: [52, 91, 175], foreign: 13, towns: 9, trades: 'Wheat, salmon and lumber in the Willamette valley', lean: -0.05 },
  Washington: { people: [12, 24, 75], foreign: 23, towns: 6, trades: 'Lumber on Puget Sound and wheat east of the mountains', lean: 0.1 },
  Idaho: { people: [10, 15, 33], foreign: 53, towns: 2, trades: 'Placer gold, worked by Chinese miners after the first rush', lean: -0.2 },
  Montana: { people: [5, 21, 39], foreign: 39, towns: 8, trades: 'Gold in the gulches, and cattle on the open range', lean: -0.3 },
  'New Mexico': { people: [94, 92, 120], foreign: 6, towns: 5, trades: 'Sheep, the Santa Fe trade and the army posts', lean: 0 },
  Arizona: { people: [6, 10, 40], foreign: 60, towns: 10, trades: 'Silver and copper in the mountains, and the army posts', lean: 0 },
};

/** The governor, the speaker and the railroad committee chairman of each western legislature. */
export const WEST_OFFICIALS: [string, [string, 'venal' | 'ambitious' | 'principled'], [string, 'venal' | 'ambitious' | 'principled'], [string, 'venal' | 'ambitious' | 'principled']][] = [
  ['Iowa', ['Hosea Whitlow', 'principled'], ['Josiah Tolliver', 'ambitious'], ['Amasa Pettengill', 'venal']],
  ['Minnesota', ['Lysander Quimby', 'ambitious'], ['Knute Halvorsen', 'principled'], ['Orrin Gilchrist', 'venal']],
  ['Kansas', ['Silas Thornburgh', 'ambitious'], ['Thaddeus Wick', 'venal'], ['Erastus Grover', 'venal']],
  ['Nebraska', ['Alvin Treadway', 'ambitious'], ['Turner Pettibone', 'venal'], ['Ephraim Cudworth', 'venal']],
  ['Dakota', ['Newton Shadbolt', 'ambitious'], ['Enoch Barlow', 'venal'], ['Moses Fenwick', 'venal']],
  ['Colorado', ['Jared Comstock Hale', 'ambitious'], ['Amos Tibbals', 'venal'], ['Hiram Pike', 'ambitious']],
  ['Wyoming', ['Lemuel Garside', 'ambitious'], ['Hamlin Bucknell', 'venal'], ['Isaac Prowse', 'venal']],
  ['Utah', ['Gideon Fairweather', 'principled'], ['Parley Ashworth', 'principled'], ['Heber Lindqvist', 'ambitious']],
  ['Nevada', ['Ransom Delano', 'principled'], ['Lewis Brandreth', 'venal'], ['Wilson Penhallow', 'venal']],
  ['California', ['Frederick Ashby Loring', 'ambitious'], ['Tim McGarrity', 'venal'], ['Nathaniel Booth', 'venal']],
  ['Oregon', ['Addison Wheelock', 'principled'], ['Benoni Haskell', 'venal'], ['Jesse Lindley', 'ambitious']],
  ['Washington', ['Willard Pennock', 'ambitious'], ['Arthur Selwyn', 'ambitious'], ['Ezra Dunwoody', 'venal']],
  ['Idaho', ['Caleb Strother', 'venal'], ['Silas Mabry', 'venal'], ['Edward Kittle', 'ambitious']],
  ['Montana', ['Greenbury Rusk', 'ambitious'], ['Wilbur Strand', 'principled'], ['Granby Hollister', 'venal']],
  ['New Mexico', ['Henry Lasswell', 'ambitious'], ['José Ignacio Larrañaga', 'venal'], ['Felipe Arrieta', 'ambitious']],
  ['Arizona', ['Josiah Calloway', 'ambitious'], ['Coleman Fisk', 'venal'], ['Hiram Ostrander', 'venal']],
];

/** States and territories that share a border, for a lobbyist's expansion. */
export const WEST_NEIGHBORS: Record<string, string[]> = {
  Illinois: ['Wisconsin', 'Iowa', 'Missouri'],
  Wisconsin: ['Illinois', 'Iowa', 'Minnesota'],
  Missouri: ['Illinois', 'Iowa', 'Kansas', 'Nebraska'],
  Iowa: ['Illinois', 'Wisconsin', 'Minnesota', 'Missouri', 'Nebraska', 'Dakota'],
  Minnesota: ['Wisconsin', 'Iowa', 'Dakota'],
  Kansas: ['Missouri', 'Nebraska', 'Colorado'],
  Nebraska: ['Iowa', 'Missouri', 'Kansas', 'Colorado', 'Wyoming', 'Dakota'],
  Dakota: ['Minnesota', 'Iowa', 'Nebraska', 'Wyoming', 'Montana'],
  Colorado: ['Kansas', 'Nebraska', 'Wyoming', 'Utah', 'New Mexico'],
  Wyoming: ['Nebraska', 'Dakota', 'Montana', 'Idaho', 'Utah', 'Colorado'],
  Utah: ['Wyoming', 'Colorado', 'Idaho', 'Nevada', 'Arizona'],
  Nevada: ['Utah', 'Idaho', 'Oregon', 'California', 'Arizona'],
  California: ['Oregon', 'Nevada', 'Arizona'],
  Oregon: ['California', 'Nevada', 'Idaho', 'Washington'],
  Washington: ['Oregon', 'Idaho'],
  Idaho: ['Washington', 'Oregon', 'Nevada', 'Utah', 'Wyoming', 'Montana'],
  Montana: ['Idaho', 'Wyoming', 'Dakota'],
  'New Mexico': ['Colorado', 'Arizona'],
  Arizona: ['New Mexico', 'Utah', 'Nevada', 'California'],
};

/** States where the land grants bill pays: everywhere west of the Mississippi, as the Pacific Railway Acts did. */
export const WEST_LAND_GRANT_STATES = WEST_STATES.filter((s) => s !== 'Illinois' && s !== 'Wisconsin');

/** The lobby of the race for the Pacific: the same men, where they would have worked, and new faces for the West. */
export function westLobbyists(east: Record<LobbyistId, Lobbyist>): Partial<Record<LobbyistId, Lobbyist>> {
  return {
    ...east,
    ward: { ...east.ward, network: ['Congress', 'California', 'Nevada'], blurb: 'Gourmet, poet and the best-loved host in Washington, who made and lost a fortune in the California of 1849. Congressmen come for the terrapin and stay for the arguments.' },
    weed: { ...east.weed, id: 'weed', name: 'Judge Elisha Crane', title: 'The Sacramento man', network: ['California', 'Nevada', 'Oregon'], reach: 1.3, congress: 0.8, blurb: 'Twenty years in the California legislature, where he learned that every member has his price and most have two.' },
    hanley: { ...east.hanley, id: 'hanley', name: 'Col. Elias Hanley', title: 'The territorial man', network: ['Nebraska', 'Colorado', 'Wyoming', 'Utah', 'Dakota'], blurb: 'A war colonel who has sat in three territorial legislatures and knows every land office between Omaha and Salt Lake.' },
    beckwith: { ...east.beckwith, network: ['Illinois', 'Missouri', 'Iowa', 'Kansas'], blurb: 'Knows the Springfield, Des Moines and Jefferson City crowds, and the Grange men better than they know themselves.' },
  };
}
