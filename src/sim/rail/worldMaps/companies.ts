import type { Named } from '../otherFirms';

// Companies of the time on the five sandbox maps, each at the town on the map
// nearest its works, with the year it was founded or first sold shares. Names
// are given in English where the company's own were in another language. The
// years are from general histories and a few may be out by one or two.

type Known = Omit<Named, 'maps'>;

const SOUTH_AMERICA: Known[] = [
  { town: 'Buenos Aires', kinds: ['packing'], name: 'River Plate Fresh Meat Company', founded: 1882, owner: 'London capitalists' },
  { town: 'Buenos Aires', kinds: ['wharves'], name: 'Catalinas Warehouses and Mole Company', founded: 1872, owner: 'London capitalists' },
  { town: 'La Plata', kinds: ['packing'], name: 'La Plata Cold Storage Company', founded: 1902, owner: 'Cape Town capitalists' },
  { town: 'Paysandú', kinds: ['packing'], name: 'Liebig\'s Extract of Meat Company', founded: 1865, owner: 'London and Antwerp capitalists' },
  { town: 'Montevideo', kinds: ['packing'], name: 'Uruguay Freezing Company', founded: 1902 },
  { town: 'Rio de Janeiro', kinds: ['flourmill'], name: 'Rio de Janeiro Flour Mills Company', founded: 1886, owner: 'London capitalists' },
  { town: 'Santos', kinds: ['wharves'], name: 'Santos Dock Company', founded: 1888, owner: 'Gaffrée and Guinle' },
  { town: 'Concepción', kinds: ['colliery'], name: 'Lota and Coronel Company', founded: 1870, owner: 'Cousiño family' },
  { town: 'Piura', kinds: ['oilwells'], name: 'London and Pacific Petroleum Company', founded: 1889, owner: 'London capitalists' },
  { town: 'Cerro de Pasco', kinds: ['mine', 'colliery'], name: 'Cerro de Pasco Mining Company', founded: 1902, owner: 'New York capitalists' },
];

const EUROPE: Known[] = [
  { town: 'London', kinds: ['wharves'], name: 'East and West India Dock Company', founded: 1838 },
  { town: 'Cardiff', kinds: ['furnace', 'rollingmill'], name: 'Dowlais Iron Company', founded: 1759, owner: 'trustees of Sir John Guest' },
  { town: 'Cardiff', kinds: ['colliery'], name: 'Powell Duffryn Steam Coal Company', founded: 1864, owner: 'London capitalists' },
  { town: 'Newcastle', kinds: ['furnace', 'rollingmill'], name: 'Palmer\'s Shipbuilding and Iron Company', founded: 1865 },
  { town: 'Birmingham', kinds: ['rollingmill'], name: 'Patent Shaft and Axletree Company', founded: 1864 },
  { town: 'Manchester', kinds: ['rollingmill'], name: 'Ashbury Railway Carriage and Iron Company', founded: 1862 },
  { town: 'Glasgow', kinds: ['furnace', 'rollingmill'], name: 'Steel Company of Scotland', founded: 1872 },
  { town: 'Dijon', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'Schneider and Company', founded: 1836, owner: 'Schneider family of Le Creusot' },
  { town: 'Nancy', kinds: ['furnace'], name: 'Pont-à-Mousson Iron Company', founded: 1856 },
  { town: 'Lille', kinds: ['colliery'], name: 'Anzin Mining Company', founded: 1757, owner: 'old families of Valenciennes' },
  { town: 'Liège', kinds: ['furnace', 'rollingmill'], name: 'John Cockerill Company', founded: 1842, owner: 'Brussels bankers' },
  { town: 'Essen', kinds: ['furnace', 'rollingmill'], name: 'Krupp Company', founded: 1811, owner: 'heirs of Friedrich Krupp' },
  { town: 'Dortmund', kinds: ['colliery'], name: 'Harpen Mining Company', founded: 1856 },
  { town: 'Kattowitz', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'King\'s and Laura Iron Company', founded: 1871, owner: 'Berlin bankers' },
  { town: 'Bilbao', kinds: ['furnace', 'rollingmill'], name: 'Altos Hornos of Bilbao Company', founded: 1882, owner: 'Basque shipowners' },
  { town: 'Barcelona', kinds: ['textile'], name: 'España Industrial Company', founded: 1847, owner: 'Muntadas brothers' },
  { town: 'Genoa', kinds: ['rollingmill'], name: 'Ansaldo Company', founded: 1853 },
  { town: 'Milan', kinds: ['textile'], name: 'Cantoni Cotton Company', founded: 1872, owner: 'Cantoni family' },
  { town: 'Prague', kinds: ['furnace', 'rollingmill'], name: 'Prague Iron Company', founded: 1857, owner: 'Vienna bankers' },
  { town: 'Pilsen', kinds: ['furnace', 'rollingmill'], name: 'Skoda Works Company', founded: 1899, owner: 'heirs of Emil Skoda' },
  { town: 'Ostrau', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'Witkowitz Mining and Iron Company', founded: 1873, owner: 'Rothschild and Gutmann families' },
  { town: 'Graz', kinds: ['furnace', 'rollingmill'], name: 'Alpine Mining Company', founded: 1881, owner: 'Vienna bankers' },
  { town: 'Kaschau', kinds: ['furnace'], name: 'Rimamurány Iron Company', founded: 1852, owner: 'Budapest capitalists' },
  { town: 'Warsaw', kinds: ['rollingmill'], name: 'Lilpop, Rau and Loewenstein Company', founded: 1868 },
  { town: 'Norrköping', kinds: ['textile'], name: 'Holmen Company', founded: 1854 },
  { town: 'Ploesti', kinds: ['oilwells'], name: 'Steaua Romana Oil Company', founded: 1895, owner: 'Berlin bankers' },
  { town: 'Salonica', kinds: ['tobacco'], name: 'Ottoman Tobacco Company', founded: 1883, owner: 'bankers of Paris and Vienna' },
  { town: 'Constantinople', kinds: ['wharves'], name: 'Constantinople Quays Company', founded: 1890, owner: 'Paris capitalists' },
];

const RUSSIA: Known[] = [
  { town: 'Yuzovka', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'New Russia Company', founded: 1869, owner: 'London partners of John Hughes' },
  { town: 'St. Petersburg', kinds: ['furnace', 'rollingmill'], name: 'Putilov Works Company', founded: 1868, owner: 'Nikolai Putilov and his bankers' },
  { town: 'Bryansk', kinds: ['furnace', 'rollingmill'], name: 'Bryansk Rail and Iron Company', founded: 1873, owner: 'St. Petersburg capitalists' },
  { town: 'Ekaterinoslav', kinds: ['furnace', 'rollingmill'], name: 'South Russian Dnieper Iron Company', founded: 1886, owner: 'Belgian and Warsaw capitalists' },
  { town: 'Krivoy Rog', kinds: ['furnace', 'mine'], name: 'Krivoy Rog Iron Ore Company', founded: 1881, owner: 'Paris capitalists' },
  { town: 'Dombrova', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'Huta Bankowa Iron Company', founded: 1877, owner: 'Paris capitalists' },
  { town: 'Nizhny Novgorod', kinds: ['rollingmill', 'furnace'], name: 'Sormovo Works Company', founded: 1849, owner: 'Dmitri Benardaki and partners' },
  { town: 'Riga', kinds: ['rollingmill'], name: 'Russo-Baltic Wagon Works Company', founded: 1874 },
  { town: 'Warsaw', kinds: ['rollingmill'], name: 'Lilpop, Rau and Loewenstein Company', founded: 1868 },
  { town: 'Narva', kinds: ['textile'], name: 'Kreenholm Manufacturing Company', founded: 1857, owner: 'Ludwig Knoop and partners' },
  { town: 'Moscow', kinds: ['textile'], name: 'Prokhorov Three Hills Mill Company', founded: 1874, owner: 'Prokhorov family' },
  { town: 'Lodz', kinds: ['textile'], name: 'Scheibler Cotton Company', founded: 1881, owner: 'heirs of Karl Scheibler' },
];

const INDIA: Known[] = [
  { town: 'Raniganj', kinds: ['colliery'], name: 'Bengal Coal Company', founded: 1843, owner: 'Calcutta managing agents' },
  { town: 'Raniganj', kinds: ['furnace'], name: 'Bengal Iron Works Company', founded: 1874, owner: 'Calcutta managing agents' },
  { town: 'Sakchi', kinds: ['furnace', 'rollingmill'], name: 'Tata Iron and Steel Company', founded: 1907, owner: 'sons of Jamsetji Tata' },
  { town: 'Warangal', kinds: ['colliery'], name: 'Hyderabad Deccan Company', founded: 1886, owner: 'London capitalists' },
  { town: 'Bombay', kinds: ['textile'], name: 'Bombay Spinning and Weaving Company', founded: 1854, owner: 'Cowasji Davar and Parsi merchants' },
  { town: 'Nagpur', kinds: ['textile'], name: 'Central India Spinning and Weaving Company', founded: 1874, owner: 'Jamsetji Tata and friends' },
  { town: 'Ahmedabad', kinds: ['textile'], name: 'Ahmedabad Spinning and Weaving Company', founded: 1859, owner: 'Ranchhodlal Chhotalal and friends' },
  { town: 'Sholapur', kinds: ['textile'], name: 'Sholapur Spinning and Weaving Company', founded: 1874, owner: 'Morarji Goculdas and friends' },
  { town: 'Cawnpore', kinds: ['textile'], name: 'Elgin Mills Company', founded: 1864 },
  { town: 'Madras', kinds: ['textile'], name: 'Buckingham Mill Company', founded: 1876, owner: 'Binny and Company' },
  { town: 'Madura', kinds: ['textile'], name: 'Madura Mills Company', founded: 1889, owner: 'Harvey brothers' },
  { town: 'Calcutta', kinds: ['textile'], name: 'Bowreah Cotton Mills Company', founded: 1817, owner: 'Calcutta managing agents' },
  { town: 'Rangoon', kinds: ['sawmill'], name: 'Bombay Burmah Trading Company', founded: 1863, owner: 'Wallace brothers' },
  { town: 'Yenangyaung', kinds: ['oilwells'], name: 'Burmah Oil Company', founded: 1886, owner: 'Glasgow capitalists' },
  { town: 'Dibrugarh', kinds: ['oilwells'], name: 'Assam Oil Company', founded: 1899, owner: 'London capitalists' },
];

const CHINA: Known[] = [
  { town: 'Tongshan', kinds: ['colliery'], name: 'Chinese Engineering and Mining Company', founded: 1900, owner: 'London and Brussels capitalists' },
  { town: 'Hankow', kinds: ['furnace', 'rollingmill'], name: 'Hanyehping Iron and Coal Company', founded: 1908, owner: 'Sheng Hsuan-huai and friends' },
  { town: 'Shanghai', kinds: ['textile'], name: 'Ewo Cotton Spinning and Weaving Company', founded: 1895, owner: 'Jardine, Matheson and Company' },
  { town: 'Shanghai', kinds: ['wharves'], name: 'Shanghai and Hongkew Wharf Company', founded: 1875, owner: 'Jardine, Matheson and Company' },
  { town: 'Shanghai', kinds: ['flourmill'], name: 'Fou Foong Flour Mill Company', founded: 1898, owner: 'Sun family' },
  { town: 'Wusih', kinds: ['flourmill'], name: 'Mow Sing Flour Mill Company', founded: 1902, owner: 'Jung brothers' },
  { town: 'Kowloon', kinds: ['wharves'], name: 'Hongkong and Kowloon Wharf Company', founded: 1886, owner: 'Paul Chater and Jardine, Matheson' },
  { town: 'Taiyuan', kinds: ['colliery'], name: 'Pao Chin Mining Company', founded: 1907, owner: 'Shansi gentry and bankers' },
];

export const WORLD_COMPANIES: Named[] = Object.entries({
  'world-south-america': SOUTH_AMERICA, 'world-europe': EUROPE, 'world-russia': RUSSIA, 'world-india': INDIA, 'world-china': CHINA,
}).flatMap(([id, all]) => all.map((n) => ({ ...n, maps: [id] })));
