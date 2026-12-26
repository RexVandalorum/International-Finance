import type { DatedMerger, Founding, Opening } from '../datedHistory';

// The railroad calendar of Japan, October 1931 to August 1945, joined to the
// earlier ones in japaneseCalendar.ts and japaneseElectric.ts. The state joins
// up the last of its map and goes under the sea to Kyushu. Hardly anyone else
// builds. From 1935 the companies are put together, at first by their bankers,
// and after the transport law of August 1938 by the Railway Ministry, until
// Tokyo's southwest has one railroad and Osaka's east has another. From 1943
// the state takes what it wants of the rest. Dates are the months in which the
// last piece opened, or the first of the month in which the deed was done,
// after the companies' own histories and the list of the roads bought in 1943
// and 1944. The Hanwa was joined to the Nankai in December 1940. Here it keeps
// its own books under the Nankai's name, because the state bought it alone.

const M = 1_000_000;

export const WAR_OPENINGS: readonly Opening[] = [
  // The state's, joined up.
  ['jp-state', 'jp-wakayama', 'jp-tanabe', 59, 1932, 11],
  ['jp-state', 'jp-hamada', 'jp-shimonoseki', 109, 1933, 2],
  ['jp-state', 'jp-gifu', 'jp-toyama', 140, 1934, 10],
  ['jp-state', 'jp-mito', 'jp-koriyama', 85, 1934, 12],
  ['jp-state', 'jp-tokushima', 'jp-takamatsu', 46, 1935, 3],
  ['jp-state', 'jp-kotohira', 'jp-kochi', 79, 1935, 11],
  ['jp-state', 'jp-morioka', 'jp-kamaishi', 98, 1939, 9],
  ['jp-state', 'jp-shimonoseki', 'jp-moji', 4, 1942, 7],
  // The last that the companies laid before there was no more steel.
  ['jp-aichi', 'jp-nagoya', 'jp-gifu', 20, 1935, 8],
  ['jp-sanshin', 'jp-iida', 'jp-toyohashi', 80, 1937, 8],
  ['jp-sangu-express', 'jp-yokkaichi', 'jp-nagoya', 23, 1938, 6],
  ['jp-kyushu-electric', 'jp-kurume', 'jp-omuta', 23, 1939, 7],
];
/** The one line on any calendar that crosses the sea, because it goes under it. */
export const KANMON = 'jp-state|jp-shimonoseki|jp-moji';

export const WAR_DEAR: Readonly<Record<string, number>> = {
  'jp-state|jp-shimonoseki|jp-moji': 60, 'jp-state|jp-gifu|jp-toyama': 1.6, 'jp-state|jp-kotohira|jp-kochi': 2,
  'jp-aichi|jp-nagoya|jp-gifu': 1.4, 'jp-sanshin|jp-iida|jp-toyohashi': 2.2, 'jp-sangu-express|jp-yokkaichi|jp-nagoya': 2.4, 'jp-kyushu-electric|jp-kurume|jp-omuta': 1.6,
};

export const WAR_FOUNDINGS: readonly Founding[] = [
  {
    id: 'jp-sanshin', name: 'Sanshin Railway', short: 'Sanshin', at: [1927, 12], stock: 5 * M, control: 'The Toyokawa Railway and the power companies of the Tenryu', insiders: 0.5,
    blurb: 'Down the gorge of the Tenryu from Iida to the sea, where there is no road and hardly a path. A hundred and seventy-one tunnels, for some dams that are to be built when there is a railroad to build them with. An Ainu surveyor, Kawamura Kaneto, hung the line on the cliffs, because nobody else would go.',
    news: 'The power companies want dams in the gorge of the Tenryu, and have founded the Sanshin Railway to take the cement in. The engineers who went to look at it have come back and asked to be given something else.',
  },
];

export const WAR_MERGERS: readonly DatedMerger[] = [
  { buyer: 'jp-sangu-express', target: 'jp-ise-electric', at: [1936, 9] },
  { buyer: 'jp-meguro', target: 'jp-toyoko', at: [1939, 10] },
  { buyer: 'jp-daiki', target: 'jp-sangu-express', at: [1941, 3] },
  { buyer: 'jp-keihin', target: 'jp-shonan', at: [1941, 11] },
  { buyer: 'jp-meguro', target: 'jp-keihin', at: [1942, 5] },
  { buyer: 'jp-meguro', target: 'jp-odakyu', at: [1942, 5] },
  { buyer: 'jp-daiki', target: 'jp-daitetsu', at: [1943, 2] },
  { buyer: 'jp-minoo', target: 'jp-keihan', at: [1943, 10] },
  { buyer: 'jp-meguro', target: 'jp-keio', at: [1944, 5] },
  { buyer: 'jp-daiki', target: 'jp-nankai', at: [1944, 6] },
];

export const WAR_WIRES: Readonly<Record<string, readonly [number, number] | null>> = { 'jp-sanshin': null };

/** The private roads the state bought when it had a war to run them for, on their dates, and what each ¥100 of their shares had in bonds that could not be sold. */
export const WAR_PURCHASES: readonly { id: string; at: readonly [number, number]; pct: number; war?: true }[] = [
  { id: 'jp-geibi', at: [1937, 7], pct: 0.9 },
  { id: 'jp-ina-electric', at: [1943, 8], pct: 1.1, war: true },
  { id: 'jp-sanshin', at: [1943, 8], pct: 0.8, war: true },
  { id: 'jp-miyagi', at: [1944, 5], pct: 1.2, war: true },
  { id: 'jp-hanwa', at: [1944, 5], pct: 1.1, war: true },
  { id: 'jp-chugoku', at: [1944, 6], pct: 1.1, war: true },
];

/** Roads that changed their names, some of them for the second time. */
export const WAR_NAMES: readonly { id: string; at: readonly [number, number]; name: string; short: string; text: string; again?: true }[] = [
  { id: 'jp-hyogo', at: [1933, 6], again: true, name: 'Sanyo Electric Railway', short: 'Sanyo Electric', text: 'The Ujigawa Electric has set its road west of Kobe free, as the Sanyo Electric Railway. It has found out that it can sell a railroad current without owning it.' },
  { id: 'jp-aichi', at: [1935, 8], name: 'Nagoya Railroad', short: 'Meitetsu', text: 'The Aichi Electric and the old Nagoya company, which has the line to Gifu, are one road from today, the Nagoya Railroad. It goes east and it goes west, and there is a mile and a half between the two that has to be walked.' },
  { id: 'jp-meguro', at: [1939, 10], name: 'Tokyo Yokohama Electric Railway', short: 'Toyoko', text: 'Mr. Goto has put his two railroads together. The Meguro Kamata is the older, so it stays on the certificate, and the Toyoko is the larger, so it has the name.' },
  { id: 'jp-hanwa', at: [1940, 12], name: 'Nankai Railway, Hill Line', short: 'Nankai Hill', text: 'The Hanwa was built to beat the Nankai to Wakayama, and did, by fifteen minutes. From today it belongs to the Nankai, and is called its Hill Line. The super express has been slowed to an hour.' },
  { id: 'jp-daiki', at: [1941, 3], name: 'Kansai Express Railway', short: 'Kansai Express', text: 'The Osaka Electric and the Sangu Express, which it founded to go to Ise, are the Kansai Express from today. Mr. Taneda, who has it, used to be at the Railway Ministry, and still knows everyone there.' },
  { id: 'jp-meguro', at: [1942, 5], again: true, name: 'Tokyo Kyuko Electric Railway', short: 'Tokyu', text: 'Mr. Goto was president of three railroads and has asked himself to join them. The Keihin and the Odakyu go in with his own, share for share, as the Tokyo Kyuko. In the papers it is a contribution to the war. He had been contributing to it since 1939, when he bought the first of the shares.' },
  { id: 'jp-kyushu-electric', at: [1942, 9], name: 'Nishi-Nippon Railroad', short: 'Nishitetsu', text: 'The electric roads of Fukuoka, five of them, are one by order, with the name of the Nishi-Nippon Railroad. The line to Omuta has gone in under it. The streetcars of Kokura were the oldest and the largest, and their president has the chair.' },
  { id: 'jp-minoo', at: [1943, 10], again: true, name: 'Keihanshin Kyuko Railway', short: 'Keihanshin', text: 'The Keihan has gone in with Mr. Kobayashi\'s road, and the two are the Keihanshin Kyuko. The Keihan would sooner have had the Kansai Express, and the ministry would sooner have had neither. The uniforms are to be made alike when there is cloth.' },
  { id: 'jp-daiki', at: [1944, 6], again: true, name: 'Kinki Nippon Railway', short: 'Kintetsu', text: 'The Nankai has gone in with the Kansai Express, by the wish of the ministry, as the Kinki Nippon Railway. It has nearly four hundred miles in five prefectures, on two gauges and three voltages. The two halves do not touch anywhere, and are not on terms.' },
];
