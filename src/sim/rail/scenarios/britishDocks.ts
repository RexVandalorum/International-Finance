// The coal that went out by sea, and the docks it went from. Tons are millions
// a year shipped from each stretch of coast, and a dock's room is what it could
// put aboard in a year. Barry's opening, its share capital and the tons of
// Cardiff and Barry follow the published figures; most of the rest are round
// numbers of the right size, drawn from general histories of the coal trade.

export type Figures = readonly (readonly [year: number, value: number])[];

export interface CoalCoast {
  id: string;
  /** As "of South Wales" reads. */
  name: string;
  tons: Figures;
  /** Towns where a coal dock can stand. */
  ports: readonly string[];
}

export interface DatedDock {
  id: string;
  name: string;
  port: string;
  /** The railway company it belongs to, by the id it was founded under. When missing, `owner` has it. */
  road?: string;
  owner?: string;
  at: readonly [number, number];
  room: Figures;
  text?: string;
}

export const COAL_COASTS: readonly CoalCoast[] = [
  { id: 'wales', name: 'South Wales', tons: [[1848, 0.9], [1860, 2.9], [1870, 4.2], [1880, 8], [1890, 14.5], [1900, 21.5], [1913, 33]], ports: ['cardiff', 'barry', 'newport-wales', 'swansea'] },
  { id: 'humber', name: 'The Humber', tons: [[1848, 0.1], [1870, 0.6], [1880, 1.1], [1890, 2.4], [1900, 3.8], [1913, 9]], ports: ['hull', 'grimsby', 'goole'] },
  { id: 'tyne', name: 'Tyne, Wear and Tees', tons: [[1848, 4], [1860, 6.5], [1870, 8.5], [1880, 11], [1890, 13.5], [1900, 17], [1913, 23]], ports: ['newcastle', 'sunderland', 'hartlepool'] },
  { id: 'forth', name: 'The Forth', tons: [[1848, 0.4], [1870, 0.9], [1880, 1.5], [1890, 3.2], [1900, 5.5], [1913, 9.5]], ports: ['kirkcaldy', 'falkirk'] },
];

export const DATED_DOCKS: readonly DatedDock[] = [
  { id: 'bute', name: 'Bute Docks', port: 'cardiff', owner: 'The Marquess of Bute', at: [1839, 10], room: [[1839, 1], [1859, 3.5], [1874, 5], [1887, 8], [1907, 11.5]] },
  { id: 'penarth', name: 'Penarth Dock', port: 'cardiff', road: 'taff-vale', at: [1865, 6], room: [[1865, 2.5], [1884, 4.5]], text: 'The Taff Vale has a dock at Penarth, across the river mouth from Lord Bute\'s. It ships coal without paying his lordship anything, and he has been to the House of Lords about it.' },
  {
    id: 'barry', name: 'Barry Dock', port: 'barry', road: 'barry', at: [1889, 7], room: [[1889, 5], [1898, 11]],
    text: 'Barry Dock is open. The coal owners of the Rhondda were tired of waiting for a berth at Cardiff, so they have built the largest dock in the country on an island with seventeen cottages, and a railway to bring their own coal to it. Lord Bute\'s trustees have cut their charges the same week.',
  },
  { id: 'newport', name: 'Alexandra Dock', port: 'newport-wales', owner: 'The Newport dock company', at: [1842, 10], room: [[1842, 0.6], [1875, 2], [1893, 4], [1907, 6]] },
  { id: 'swansea', name: 'Swansea Harbor', port: 'swansea', owner: 'The harbor trust', at: [1852, 1], room: [[1852, 0.8], [1881, 2], [1909, 5]] },
  { id: 'hull', name: 'Hull Docks', port: 'hull', owner: 'The Hull Dock Company', at: [1778, 9], room: [[1778, 0.4], [1869, 1]] },
  {
    id: 'alexandra', name: 'Alexandra Dock', port: 'hull', road: 'hull-barnsley', at: [1885, 7], room: [[1885, 2.5]],
    text: 'Hull has a dock that does not belong to the Hull Dock Company and a railway that does not belong to the North Eastern, and has had to spend six millions to get them. The Alexandra Dock opens with every ship in the port dressed. The North Eastern has cut its rates to meet it.',
  },
  { id: 'goole', name: 'Goole Docks', port: 'goole', road: 'lancashire-yorkshire', at: [1850, 1], room: [[1850, 0.4], [1885, 1.5], [1912, 3]] },
  { id: 'grimsby', name: 'Grimsby Docks', port: 'grimsby', road: 'manchester-sheffield', at: [1852, 5], room: [[1852, 0.4], [1879, 1.2]] },
  { id: 'immingham', name: 'Immingham Dock', port: 'grimsby', road: 'manchester-sheffield', at: [1912, 7], room: [[1912, 5]], text: 'The King opens the dock at Immingham, on a mud bank five miles from Grimsby, and knights the chairman of the Great Central on the platform. It has forty-five acres of water and can load a collier at any state of the tide.' },
  { id: 'tyne', name: 'Tyne Dock', port: 'newcastle', road: 'york-newcastle-berwick', at: [1859, 3], room: [[1859, 4], [1894, 8]], text: 'The North Eastern has opened Tyne Dock in Jarrow Slake. Coal that used to go down the river in keels, forty tons at a time, now goes from the wagon to the collier.' },
  { id: 'tyne-staiths', name: 'The river staithes', port: 'newcastle', owner: 'The coal owners', at: [1800, 1], room: [[1800, 4]] },
  { id: 'wear', name: 'Sunderland Docks', port: 'sunderland', owner: 'The Wear commissioners', at: [1850, 6], room: [[1850, 3], [1868, 5]] },
  { id: 'hartlepool', name: 'Hartlepool Docks', port: 'hartlepool', road: 'stockton-hartlepool', at: [1847, 6], room: [[1847, 1.5], [1880, 3]] },
  { id: 'burntisland', name: 'Burntisland Harbor', port: 'kirkcaldy', road: 'edinburgh-northern', at: [1848, 1], room: [[1848, 0.3], [1876, 1.5], [1901, 2.5]] },
  { id: 'methil', name: 'Methil Dock', port: 'kirkcaldy', road: 'edinburgh-northern', at: [1889, 1], room: [[1889, 1.5], [1900, 2.5], [1913, 4]], text: 'The North British has bought Mr. Wemyss\'s new dock at Methil and means to send all Fife through it. Burntisland is holding a public meeting.' },
  { id: 'grangemouth', name: 'Grangemouth Docks', port: 'falkirk', road: 'caledonian', at: [1867, 11], room: [[1867, 0.6], [1882, 1.8], [1906, 3.5]] },
];
