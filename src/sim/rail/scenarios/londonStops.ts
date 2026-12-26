import type { City } from '../types';

// London on a larger scale, in a frame out in the North Sea. Its termini and
// the stations of the Underground are stops there, each at its true place in
// the town. A stop is a town as the map sees it, so lines are built and drawn
// between stops as they are anywhere, but no line runs from the frame to the
// country outside it. The main lines come in at London itself.

export interface LondonStop {
  id: string;
  name: string;
  /** Its true place, as [longitude, latitude]. */
  at: readonly [number, number];
  /** How handy it is for the West End and for the City, from 0 to 1. */
  west: number;
  city: number;
  /** Passengers a year it sends and takes by the Underground at the start, in millions, were every other stop on it too. */
  people: number;
  /** Room for so many termini, and what the first would cost in 1850, in pounds. None when missing. */
  sites?: number;
  cost?: number;
  /** Inside the ring that the Royal Commission of 1846 drew round the middle of the town, north of the river. */
  ring?: boolean;
  /** South of the Thames. */
  south?: boolean;
  /** Reached only in a tube: nobody digs to it, and the map does not show it, before this year. */
  from?: number;
  /** Where its name stands on the map: the side of the dot. */
  label?: 'left' | 'above' | 'below';
  note: string;
}

/** The year a tube first had its Act. */
export const TUBES_FROM = 1884;

export const LONDON_STOPS: readonly LondonStop[] = [
  { id: 'lon-hammersmith', name: 'Hammersmith', at: [-0.2245, 51.493], west: 0.05, city: 0, people: 3, label: 'below', note: 'Market gardens, a suspension bridge and a great many new terraces.' },
  { id: 'lon-south-kensington', name: 'South Kensington', at: [-0.1738, 51.494], west: 0.4, city: 0.02, people: 4.5, label: 'below', note: 'The Exhibition of 1851 paid for the land, and it is being covered with museums.' },
  { id: 'lon-victoria', name: 'Victoria', at: [-0.1443, 51.4953], west: 0.85, city: 0.15, people: 7, sites: 2, cost: 650_000, label: 'below', note: 'The old basin of the Grosvenor Canal, half a mile from the Palace.' },
  { id: 'lon-charing-cross', name: 'Charing Cross', at: [-0.1247, 51.508], west: 1, city: 0.35, people: 9, sites: 1, cost: 1_200_000, ring: true, label: 'left', note: 'Dr. Johnson thought the full tide of human existence was here. Hungerford Market stands on the ground a station would want.' },
  { id: 'lon-paddington', name: 'Paddington', at: [-0.1764, 51.516], west: 0.35, city: 0.05, people: 8, sites: 1, cost: 450_000, label: 'left', note: 'Mr. Brunel\'s end of the Great Western, and a long way from anywhere its passengers are going.' },
  { id: 'lon-swiss-cottage', name: 'Swiss Cottage', at: [-0.1746, 51.543], west: 0.02, city: 0, people: 2.5, label: 'left', note: 'A tavern with a wooden balcony, at the bottom of the hill to Hampstead.' },
  { id: 'lon-baker-street', name: 'Baker Street', at: [-0.1574, 51.5226], west: 0.55, city: 0.05, people: 5, sites: 1, cost: 850_000, label: 'above', note: 'Good houses, Madame Tussaud\'s waxworks, and the edge of the Regent\'s Park.' },
  { id: 'lon-euston', name: 'Euston', at: [-0.133, 51.528], west: 0.35, city: 0.2, people: 5.5, sites: 1, cost: 450_000, label: 'above', note: 'The Doric arch of the North Western, and Gower Street beside it.' },
  { id: 'lon-kings-cross', name: 'King\'s Cross', at: [-0.1185, 51.5318], west: 0.3, city: 0.3, people: 6, sites: 2, cost: 500_000, label: 'above', note: 'The smallpox hospital has been bought by a railway. There is room for another station beside it, where St. Pancras churchyard is.' },
  { id: 'lon-farringdon', name: 'Farringdon Street', at: [-0.105, 51.52], west: 0.2, city: 0.7, people: 8, sites: 1, cost: 800_000, ring: true, label: 'left', note: 'The valley of the Fleet, cleared of its slums and never built on since.' },
  { id: 'lon-blackfriars', name: 'Blackfriars', at: [-0.1038, 51.512], west: 0.4, city: 0.8, people: 6.5, sites: 1, cost: 900_000, ring: true, label: 'left', note: 'At the end of the bridge, below Ludgate Hill. A railway across the bottom of the hill would spoil the view of St. Paul\'s.' },
  { id: 'lon-moorgate', name: 'Moorgate Street', at: [-0.0886, 51.5186], west: 0.1, city: 0.95, people: 12, sites: 2, cost: 950_000, ring: true, label: 'above', note: 'The clerks\' end of the City. Broad Street and Finsbury are round the corner.' },
  { id: 'lon-cannon-street', name: 'Cannon Street', at: [-0.0905, 51.5113], west: 0.15, city: 1, people: 11, sites: 1, cost: 1_100_000, ring: true, label: 'below', note: 'Warehouses on the river, two minutes from the Bank.' },
  { id: 'lon-bishopsgate', name: 'Bishopsgate', at: [-0.0725, 51.5245], west: 0.05, city: 0.55, people: 7, sites: 1, cost: 700_000, label: 'above', note: 'The Eastern Counties stops at the edge of Shoreditch, among the silk weavers.' },
  { id: 'lon-aldgate', name: 'Aldgate', at: [-0.0757, 51.514], west: 0.05, city: 0.7, people: 7, sites: 1, cost: 600_000, note: 'The Minories, the Tower and the way to the docks. The Blackwall railway comes into Fenchurch Street on arches.' },
  { id: 'lon-waterloo', name: 'Waterloo', at: [-0.1132, 51.5025], west: 0.5, city: 0.3, people: 6, sites: 1, cost: 550_000, south: true, label: 'below', note: 'Lambeth, over the bridge from the Strand. The company says it means to go farther.' },
  { id: 'lon-london-bridge', name: 'London Bridge', at: [-0.0857, 51.504], west: 0.1, city: 0.75, people: 8, sites: 2, cost: 400_000, south: true, label: 'below', note: 'The oldest station in London, at the wrong end of the busiest bridge in the world.' },
  // The stops of the tubes. The first company to dig one had its Act in 1884.
  { id: 'lon-shepherds-bush', name: 'Shepherd\'s Bush', at: [-0.2265, 51.5045], west: 0.05, city: 0, people: 9, from: TUBES_FROM, label: 'below', note: 'A triangular green with trams going round it, and streets of new brick for people who work somewhere else.' },
  { id: 'lon-oxford-circus', name: 'Oxford Circus', at: [-0.1415, 51.5152], west: 1, city: 0.2, people: 11, from: TUBES_FROM, label: 'above', note: 'The drapers of two streets meet here. Their customers would come twice as often if they did not have to come by omnibus.' },
  { id: 'lon-holborn', name: 'Holborn', at: [-0.1198, 51.5172], west: 0.6, city: 0.5, people: 4.5, from: TUBES_FROM, label: 'below', note: 'The County Council is driving a new street from here to the Strand, through the worst of the courts and most of the booksellers.' },
  { id: 'lon-elephant', name: 'Elephant and Castle', at: [-0.1005, 51.4945], west: 0.1, city: 0.15, people: 3.2, south: true, from: TUBES_FROM, label: 'below', note: 'A public house where six roads meet, with all of South London on the wrong side of the river behind it.' },
  { id: 'lon-angel', name: 'The Angel', at: [-0.1058, 51.5322], west: 0.05, city: 0.3, people: 4, from: TUBES_FROM, note: 'The top of the hill at Islington, where the drovers used to stop for the night before Smithfield.' },
  { id: 'lon-camden-town', name: 'Camden Town', at: [-0.1426, 51.5392], west: 0.1, city: 0.05, people: 4.5, from: TUBES_FROM, note: 'Piano makers, cab horses and theatrical lodgings.' },
  { id: 'lon-finsbury-park', name: 'Finsbury Park', at: [-0.1062, 51.5642], west: 0.02, city: 0, people: 4.5, from: TUBES_FROM, note: 'The Great Northern sets down thirty thousand clerks here every morning, to finish the journey as they can.' },
  { id: 'lon-highgate', name: 'Highgate', at: [-0.135, 51.5653], west: 0.02, city: 0, people: 3, from: TUBES_FROM, note: 'The Archway Tavern, at the foot of the hill where Whittington turned round.' },
  { id: 'lon-golders-green', name: 'Golders Green', at: [-0.1942, 51.5722], west: 0, city: 0, people: 2, from: TUBES_FROM, label: 'below', note: 'A crossroads, a farm and a signpost. It is proposed to run a train here every three minutes.' },
];

/** Where the frame stands on the map, and the part of London it shows. */
export const LONDON_FRAME = { west: -1.12, east: 1.92, south: 55.2, north: 57.51 };
const SHOWN = { west: -0.238, east: -0.058, south: 51.4835, north: 51.578 };

/** A place in London, as a place in the frame. */
export function inFrame([lon, lat]: readonly [number, number]): [number, number] {
  const x = (lon - SHOWN.west) / (SHOWN.east - SHOWN.west);
  const y = (lat - SHOWN.south) / (SHOWN.north - SHOWN.south);
  return [
    Math.round((LONDON_FRAME.west + x * (LONDON_FRAME.east - LONDON_FRAME.west)) * 1000) / 1000,
    Math.round((LONDON_FRAME.south + y * (LONDON_FRAME.north - LONDON_FRAME.south)) * 1000) / 1000,
  ];
}

/** The Thames from Hammersmith to the Pool, at its true place. */
export const THAMES: readonly (readonly [number, number])[] = [
  [-0.238, 51.4865], [-0.2305, 51.4882], [-0.226, 51.4862], [-0.221, 51.4838], [-0.21, 51.4835],
  [-0.19, 51.4838], [-0.178, 51.4815], [-0.168, 51.4835], [-0.15, 51.4848], [-0.138, 51.4852], [-0.1275, 51.4875], [-0.1238, 51.4925], [-0.1222, 51.4985], [-0.1205, 51.5045], [-0.116, 51.5085], [-0.108, 51.51], [-0.098, 51.5095], [-0.0885, 51.5075], [-0.078, 51.5058], [-0.071, 51.5042], [-0.064, 51.5025], [-0.058, 51.5035],
];

/** The stops, as the map's towns. */
export const londonCities = (): City[] => LONDON_STOPS.map((s) => {
  const [lon, lat] = inFrame(s.at);
  return { id: s.id, name: s.name, state: 'England', lon, lat, population: 1_000, note: s.note, edge: true, inset: [s.at[0], s.at[1]] };
});

/** A terminus of history: the road, its stop, the name over the door, when it opened, and what came of it in the papers. */
export interface DatedTerminus {
  road: string;
  stop: string;
  name: string;
  at: readonly [number, number];
  /** The stop it leaves for this one. */
  leaves?: string;
  text?: string;
}

/** Dates are those the stations opened. The last few of them are for the years after 1870. */
export const LONDON_TERMINI: readonly DatedTerminus[] = [
  { road: 'london-north-western', stop: 'lon-euston', name: 'Euston', at: [1837, 7] },
  { road: 'great-western', stop: 'lon-paddington', name: 'Paddington', at: [1838, 6] },
  { road: 'south-eastern', stop: 'lon-london-bridge', name: 'London Bridge', at: [1842, 5] },
  { road: 'london-brighton', stop: 'lon-london-bridge', name: 'London Bridge', at: [1841, 7] },
  { road: 'eastern-counties', stop: 'lon-bishopsgate', name: 'Bishopsgate', at: [1840, 7] },
  { road: 'south-western', stop: 'lon-waterloo', name: 'Waterloo', at: [1848, 7], text: 'The South Western opens its station at Waterloo Bridge, two miles nearer to everything than Nine Elms. It is built on arches so that it can be carried on to London Bridge, which is expected to follow shortly.' },
  { road: 'great-northern', stop: 'lon-kings-cross', name: 'King\'s Cross', at: [1850, 8], text: 'The Great Northern has a temporary shed at Maiden Lane while it builds at King\'s Cross, where the smallpox hospital was. Two great brick arches and a clock, and not a penny spent on a Greek.' },
  { road: 'london-tilbury', stop: 'lon-aldgate', name: 'Fenchurch Street', at: [1856, 3] },
  { road: 'london-brighton', stop: 'lon-victoria', name: 'Victoria', at: [1860, 10], text: 'The Brighton company is over the river. Victoria Station opens on the old canal basin at Pimlico, and members of Parliament can be in Brighton for dinner.' },
  { road: 'london-chatham', stop: 'lon-victoria', name: 'Victoria', at: [1860, 12], text: 'The Chatham\'s trains come into the other half of Victoria, which has a separate wall, a separate clock and a separate opinion of the time.' },
  { road: 'south-eastern', stop: 'lon-charing-cross', name: 'Charing Cross', at: [1864, 1], text: 'The South Eastern opens Charing Cross, on the ground where Hungerford Market stood. It cost three millions with the bridges and the line from London Bridge. A gentleman may now leave his club and be in Paris in eleven hours.' },
  { road: 'london-chatham', stop: 'lon-blackfriars', name: 'Ludgate Hill', at: [1864, 12], text: 'The Chatham has come into the City. Its line crosses the foot of Ludgate Hill on an iron bridge, in front of St. Paul\'s. The artists have written to the newspapers. The company has painted the bridge.' },
  { road: 'london-north-western', stop: 'lon-moorgate', name: 'Broad Street', at: [1865, 11], text: 'The North London and the North Western open Broad Street, on the edge of the City. A clerk can live at Kingsland now and be at his desk by nine, and forty thousand of them mean to.' },
  { road: 'south-eastern', stop: 'lon-cannon-street', name: 'Cannon Street', at: [1866, 9], text: 'The South Eastern opens Cannon Street, two minutes from the Bank. Its bridge carries five tracks, and every Continental train goes in there, out again and on to Charing Cross.' },
  { road: 'midland', stop: 'lon-kings-cross', name: 'St. Pancras', at: [1868, 10], text: 'The Midland has a station of its own in London. Mr. Barlow\'s roof at St. Pancras is two hundred and forty feet across without a pillar, and stands on a cellar that holds the beer of Burton. Mr. Scott is to put a hotel in front.' },
  { road: 'eastern-counties', stop: 'lon-moorgate', name: 'Liverpool Street', at: [1874, 2], leaves: 'lon-bishopsgate', text: 'The Great Eastern opens Liverpool Street and leaves Shoreditch to the goods trains. Parliament makes it run workmen\'s trains for twopence, and they are full at five in the morning.' },
  { road: 'manchester-sheffield', stop: 'lon-baker-street', name: 'Marylebone', at: [1899, 3], text: 'The Great Central comes into Marylebone, the last main line into London. The station is quiet and well built. A porter has been seen reading.' },
];

/** Until this year Parliament keeps the railways out of the ring, as the Royal Commission of 1846 advised. */
export const RING_UNTIL = 1859;
