import type { City, Freight } from '../types';

// More towns for the map of Britain, for both British games. Each carries its
// people, in thousands, at every census from 1841 to 1911, as the Railway
// Interest's own list does (britishTowns.ts).
//
// The first list is in both games, from 1844: towns that were already places
// of size when the Mania began. The second is the Railway Interest's alone,
// places that grew in the sixty years after it or that fill out its map.

export type Extra = Partial<Pick<City, 'port' | 'water' | 'hilly' | 'farBank' | 'ships' | 'draws' | 'industry'>>;
export type Census = [number, number, number, number, number, number, number, number];
export type Row = [id: string, name: string, state: string, lat: number, lon: number, census: Census, note: string, extra?: Extra];

export const SEA: Extra = { port: 'sea' };
export const COAL = (n: number): Extra => ({ industry: 'coal', ships: { coal: n } });

/** Towns in both games. */
export const BRITISH_MORE_TOWNS: Row[] = [
  ['warrington', 'Warrington', 'England', 53.39, -2.59, [18.9, 22.9, 26.4, 32.1, 41.5, 52.7, 64, 72], 'Wire, files and soap at the first bridge over the Mersey, where the line from Crewe comes up to the Liverpool and Manchester.', { water: 'canal', ships: { merchandise: 70 } }],
  ['bolton', 'Bolton', 'England', 53.58, -2.43, [51, 61, 70.4, 82.9, 105, 135, 168, 181], 'Fine spinning. Crompton\'s mule was made here and its inventor died poor.', { ships: { merchandise: 180, passengers: 200 } }],
  ['oldham', 'Oldham', 'England', 53.54, -2.11, [42.6, 52.8, 72.3, 82.6, 111, 131, 137, 147.5], 'Hats, and coarse cotton by the thousand bales. It will have more spindles than any town in the world.', { hilly: true, ships: { merchandise: 160, passengers: 180 } }],
  ['blackburn', 'Blackburn', 'England', 53.75, -2.48, [36.6, 46.5, 63.1, 76.3, 104, 120, 127.6, 133], 'Weavers of cotton for India, by the mile.', { water: 'canal', ships: { merchandise: 140, passengers: 160 } }],
  ['macclesfield', 'Macclesfield', 'England', 53.26, -2.13, [32.6, 39, 36.1, 35.4, 37.5, 36, 34.6, 34.8], 'Silk, thrown and woven under the edge of the Peak.', { hilly: true, water: 'canal', ships: { merchandise: 60 } }],
  ['whitehaven', 'Whitehaven', 'England', 54.55, -3.59, [16, 18.9, 18.8, 18.5, 19.3, 19.4, 19.3, 19], 'Lord Lonsdale\'s town, with pits that run out under the sea.', { ...SEA, ...COAL(220) }],
  ['barnsley', 'Barnsley', 'England', 53.55, -1.48, [12.3, 13.4, 17.9, 23, 29.8, 35.4, 41.1, 50.6], 'Linen on top and the best steam coal in Yorkshire underneath.', { ...COAL(260), water: 'canal' }],
  ['burton', 'Burton-on-Trent', 'England', 52.8, -1.64, [7, 8, 13.7, 20.4, 39.3, 46, 50.4, 48.3], 'Bass, Allsopp and the hard water that makes pale ale. The breweries send it to India, and would send it to London if it did not go round by the canal.', { water: 'canal', ships: { merchandise: 160, passengers: 50 } }],  ['walsall', 'Walsall', 'England', 52.59, -1.98, [20.8, 25.7, 37.8, 46.4, 59.4, 71.8, 86.4, 92.1], 'Saddlers\' ironmongery, bits and buckles, and lime and coal on the edge of the Black Country. The Grand Junction passes it at Bescot.', { water: 'canal', ships: { merchandise: 60, coal: 60 } }],
  ['rotherham', 'Rotherham', 'England', 53.43, -1.36, [13.4, 15.9, 19.6, 25.9, 34.8, 42.1, 54.3, 62.5], 'Iron foundries and stoves on the Don. The North Midland comes through at Masbrough and the line to Sheffield, one of the oldest in Yorkshire, begins here.', { industry: 'iron', water: 'canal', ships: { coal: 80, merchandise: 50 } }],
  ['dewsbury', 'Dewsbury', 'England', 53.69, -1.63, [10.6, 14.1, 18.1, 24.8, 29.6, 30.5, 34, 40], 'Shoddy, the cloth made again from rags, and blankets. The Manchester and Leeds runs along the Calder below the town.', { ships: { merchandise: 60 } }],
  ['loughborough', 'Loughborough', 'England', 52.77, -1.2, [10.9, 11, 11.7, 14.6, 17.7, 18.2, 21.5, 22.6], 'Hosiery and bell founding on the Soar, half way from Derby to Leicester.', { water: 'canal' }],
  ['mansfield', 'Mansfield', 'England', 53.14, -1.2, [9.8, 10.7, 10.2, 11.8, 13.7, 15.9, 21.4, 36.9], 'Stockings and stone at the edge of Sherwood Forest, with coal under it that nobody has sunk to yet.', { ships: { merchandise: 30 } }],
  ['beverley', 'Beverley', 'England', 53.84, -0.43, [8.7, 9.4, 9.6, 10.2, 11.4, 12.5, 13.2, 13.7], 'The Minster and the county business of the East Riding, with tanneries and the Wolds\' corn.', { ships: { grain: 30 } }],
  ['south-shields', 'South Shields', 'England', 55.0, -1.43, [23, 29, 35, 45, 56.9, 78.4, 97.3, 108.6], 'Coal staithes, chemical works and shipyards at the mouth of the Tyne.', { ...SEA, ships: { coal: 120, merchandise: 60 } }],
  ['penrith', 'Penrith', 'England', 54.66, -2.75, [6.4, 7.2, 7.9, 8.3, 8.3, 8.8, 9.2, 9.4], 'A red sandstone market town under the fells, on the road from Kendal over Shap to Carlisle.', { hilly: true, ships: { livestock: 40 } }],
  ['bridgwater', 'Bridgwater', 'England', 51.13, -3.0, [10.4, 10.9, 11.3, 12.1, 12.7, 13.2, 15.2, 16.8], 'Bath bricks, tiles and the Parrett barges, on the Bristol and Exeter.', { port: 'river', ships: { merchandise: 40, grain: 30 } }],
  ['croydon', 'Croydon', 'England', 51.37, -0.1, [16.7, 20.4, 30.2, 55.7, 78.9, 102.7, 133.9, 169.6], 'A Surrey market town ten miles from London Bridge, where the Brighton line and the Croydon company\'s atmospheric trains both call.', { ships: { passengers: 140 } }],
  ['watford', 'Watford', 'England', 51.66, -0.4, [5, 5.9, 6.5, 7.5, 10.1, 16.8, 29.3, 40.9], 'Malt, beer and silk mills on the Colne, the first stop of the Birmingham line out of London.', { ships: { passengers: 60 } }],
  ['gainsborough', 'Gainsborough', 'England', 53.4, -0.77, [7.9, 8.3, 7, 7.5, 11, 14.4, 17.7, 20.6], 'A Trent port for sea-going keels, with Marshall\'s engine works coming.', { port: 'river', ships: { grain: 40, merchandise: 30 } }],
  ['neath', 'Neath', 'Wales', 51.66, -3.8, [5.8, 6.8, 7.2, 9.3, 10.4, 11.1, 13.7, 17.6], 'Copper, tin and the coal of the Vale of Neath, with a canal to the sea.', { ...COAL(80), water: 'canal' }],
  ['caernarvon', 'Caernarvon', 'Wales', 53.14, -4.27, [8, 8.7, 8.5, 9.4, 10.3, 9.8, 9.8, 9.1], 'King Edward\'s castle, and the slate quays on the Menai Strait.', { ...SEA, hilly: true, ships: { merchandise: 40 } }],
  ['dumbarton', 'Dumbarton', 'Scotland', 55.94, -4.57, [3.8, 5.4, 8.3, 11.4, 13.8, 17.2, 19.9, 21.9], 'The Rock, glassworks and the shipyards at the mouth of the Leven, on the north bank of the Clyde.', { port: 'river', ships: { merchandise: 40 } }],
];

/** Towns in the Railway Interest only. */
export const INTEREST_MORE_TOWNS: Row[] = [
  ['keighley', 'Keighley', 'England', 53.87, -1.91, [13.4, 18.3, 18.8, 19.3, 25.2, 30.8, 41.6, 43.5], 'Worsted spinning and the machine shops that make the looms, in the Aire valley below the moors.', { hilly: true, ships: { merchandise: 60 } }],
  ['stroud', 'Stroud', 'England', 51.74, -2.22, [8.6, 8.8, 8.8, 9.5, 9.6, 9.2, 9.2, 8.6], 'West of England broadcloth from the mills in five steep valleys. The cloth is dyed scarlet for the Army.', { hilly: true, water: 'canal', ships: { merchandise: 40 } }],
  ['maidenhead', 'Maidenhead', 'England', 51.52, -0.72, [3.6, 4, 5, 6.2, 8.2, 10.6, 12.9, 15.2], 'A Thames town on Mr. Brunel\'s flattest brick arches, where the boating set will come for the river.', { ships: { passengers: 40 } }],
  ['louth', 'Louth', 'England', 53.37, 0.0, [9, 10.5, 10.5, 10.5, 10.7, 10, 9.5, 9.5], 'The tallest spire in England and the corn and sheep of the Wolds.', { water: 'canal' }],
  ['tiverton', 'Tiverton', 'England', 50.9, -3.49, [10.4, 11.1, 10.4, 10, 10.5, 10.9, 10.4, 10.3], 'Mr. Heathcoat\'s lace factory on the Exe, which he brought down from Loughborough when the Luddites broke his frames.', { hilly: true, ships: { merchandise: 40 } }],
  ['wellingborough', 'Wellingborough', 'England', 52.3, -0.69, [5.1, 5.1, 6.4, 7.9, 13.8, 15.1, 18.4, 19.8], 'Boots and shoes and the Nene valley, with iron ore under the fields.', {}],
  ['kettering', 'Kettering', 'England', 52.4, -0.73, [4.8, 5.1, 6, 7.2, 11.1, 19.5, 28.7, 29.1], 'Boots and stays and the ironstone of Northamptonshire, a long way from any railway.', {}],
  ['galashiels', 'Galashiels', 'Scotland', 55.62, -2.81, [2.1, 6.1, 6.4, 9.7, 15.3, 17.4, 13.6, 13.6], 'The tweed mills of the Gala Water, growing as fast as the fashion for them.', { hilly: true, ships: { merchandise: 40 } }],
  ['workington', 'Workington', 'England', 54.64, -3.55, [6.3, 6.3, 6.5, 7.9, 14.1, 23.5, 26.1, 26.5], 'A coal harbor on the Derwent, where Bessemer steel will be made from the hematite of the fells.', { ...SEA, ...COAL(80) }],
  ['aberdare', 'Aberdare', 'Wales', 51.71, -3.45, [6.5, 14.9, 32.3, 37.8, 35.5, 38.4, 43.4, 50.8], 'An iron valley where the steam coal has just been found. The Taff Vale has a branch up to it.', { hilly: true, ...COAL(60) }],
  ['coatbridge', 'Coatbridge', 'Scotland', 55.86, -4.03, [7, 9, 15, 21, 27.4, 30, 36.9, 43.3], 'The Bairds\' furnaces on the blackband ironstone of Old Monkland, the most famous smoke in Scotland.', { industry: 'iron', water: 'canal', ships: { coal: 80, merchandise: 40 } }],
  ['jarrow', 'Jarrow', 'England', 54.98, -1.48, [3.8, 4, 5, 18.2, 25.4, 33.7, 34.3, 33.7], 'Bede\'s monastery and a pit village on the south bank of the Tyne. Mr. Palmer will build iron ships here.', { ...SEA, ships: { coal: 40 } }],
  ['widnes', 'Widnes', 'England', 53.36, -2.73, [2.2, 3.2, 6.2, 14.4, 24.9, 30, 28.6, 31.5], 'A dock for the St. Helens coal on the Mersey, where the alkali makers have begun to come.', { port: 'river', ships: { coal: 40, merchandise: 30 } }],
  ['spalding', 'Spalding', 'England', 52.79, -0.15, [7.8, 8.7, 8.8, 9.1, 9.3, 9, 9.4, 10], 'The corn and potatoes of the Holland fens, on the Welland.', { port: 'river', ships: { grain: 40 } }],
  ['horsham', 'Horsham', 'England', 51.06, -0.33, [5.8, 6.7, 6.7, 7.8, 9.5, 9.5, 10, 11.5], 'A Sussex market town in the Weald, with its stone roofs and its corn.', { ships: { grain: 20 } }],
  ['alnwick', 'Alnwick', 'England', 55.41, -1.71, [6.6, 7.3, 7.4, 7.8, 7.4, 7.4, 7, 6.9], 'The Duke of Northumberland\'s castle and his market town.', { ships: { livestock: 30 } }],
  ['cupar', 'Cupar', 'Scotland', 56.32, -3.01, [5.2, 5.7, 5, 4.7, 4.9, 4.7, 4.5, 4.5], 'The county town of Fife, with the corn of the Howe of Fife.', { ships: { grain: 30 } }],
  ['haverfordwest', 'Haverfordwest', 'Wales', 51.8, -4.97, [5.9, 6.6, 6.6, 6.8, 6.2, 6.1, 6, 5.9], 'The county town of Pembrokeshire, at the head of the tide on the Cleddau.', { port: 'river', ships: { livestock: 30 } }],
  ['weston-super-mare', 'Weston-super-Mare', 'England', 51.35, -2.98, [4, 4, 8, 10.6, 12.9, 15.9, 19, 23.2], 'A bathing place on the Bristol Channel, with a branch of the Bristol and Exeter drawn by horses.', { ...SEA, ships: { passengers: 50 } }],
  ['ilfracombe', 'Ilfracombe', 'England', 51.21, -4.12, [3.7, 3.7, 3.9, 4, 4.7, 7.7, 8.6, 8.9], 'A fishing harbor in the cliffs of north Devon, with the Bristol steamers in summer.', { ...SEA, hilly: true, ships: { passengers: 30 } }],
];

/** How much a town of the new list ships by its size, before the scenario scales it, beside what is said of it. */
export function shipsFor(people: number): Partial<Record<Freight, number>> {
  const five = (n: number) => 5 * Math.round(n / 5);
  return {
    grain: Math.max(5, Math.min(30, five(people / 600))),
    livestock: Math.max(5, Math.min(25, five(people / 800))),
    merchandise: Math.max(5, Math.min(120, five(people / 400))),
    passengers: Math.max(5, Math.min(160, five(people / 180))),
  };
}

/** The most a town of this many people sends off, before the scenario scales it. */
const MOST: Partial<Record<Freight, (people: number) => number>> = {
  grain: () => 60, livestock: () => 60, coal: () => 5000, merchandise: (p) => p / 250, passengers: (p) => p / 120,
};

/**
 * A town's trade grows with its people, and some of these grew a hundredfold. What such a place sends off in 1848
 * is held down to what will be right for it in 1911, or the Rhondda would bury the country in coal.
 */
export function atFirst(ships: Partial<Record<Freight, number>>, people: number, census: readonly number[]): Partial<Record<Freight, number>> {
  const last = census.at(-1)! * 1000;
  const grows = last / people;
  if (grows < 5) return ships;
  return Object.fromEntries(Object.entries(ships).map(([f, v]) => [f, Math.min(v ?? 0, (MOST[f as Freight]?.(last) ?? 200) / grows)]));
}

export const roundPeople = (n: number) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : Math.max(100, Math.round(n / 100) * 100));

/** A town of the new lists as it was in a year, from its own counts, before the scenario scales what it ships. */
export function rowTown([id, name, state, lat, lon, census, note, extra]: Row, people: (census: Census) => number): City {
  const population = roundPeople(people(census) * 1000);
  const { ships, ...rest } = extra ?? {};
  return { id, name, state, lat, lon, population, note, town: true, ...rest, ships: atFirst({ ...shipsFor(population), ...ships }, population, census) };
}
