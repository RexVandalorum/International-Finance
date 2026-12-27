import type { Course, MarketCenter, MarketMap } from './marketRegions';

// The regional markets of Britain, Germany and Japan. Their games run for forty
// to seventy years and trade with the world, so what goes out and comes in
// follows the record of the customs houses, and what the towns use keeps pace
// with what there is. The figures are rounded from the usual statistical
// histories and set to the measure each map's own towns are counted in. The split
// among the ports, and the iron of each town, are approximate.

/** One port's part of a country's trade. */
const part = (all: [year: number, value: number][], share: number): Course => all.map(([y, v]) => [y, Math.round(v * share * 10) / 10]);

// ---- Britain ----

/** Foreign corn landed in a year, at about a fourteenth of the true tonnage: a trickle under the Corn Laws, the famine year of 1847, and the prairie from the seventies. */
const FOREIGN_CORN: [number, number][] = [[1844, 50], [1846, 70], [1847, 160], [1848, 115], [1850, 125], [1860, 210], [1870, 265], [1880, 470], [1890, 570], [1900, 640], [1913, 715]];
/** What it cost landed. Peel cut the duty in 1846, and it was gone in February 1849. Steamers and the prairie brought it down from about 1878. */
const CORN_PRICE: Course = [[1844, 1.35], [1846.4, 1.35], [1846.6, 1.15], [1849, 1.15], [1849.2, 1], [1877, 1], [1885, 0.85], [1895, 0.75], [1913, 0.85]];
const corn = (share: number): MarketCenter['inward'] => ({ grain: [part(FOREIGN_CORN, share), CORN_PRICE] });

const BRITISH_CENTERS: MarketCenter[] = [
  { id: 'london', inward: corn(0.4) },
  { id: 'bristol', inward: corn(0.07) },
  { id: 'exeter' }, { id: 'southampton' }, { id: 'norwich' }, { id: 'birmingham' },
  { id: 'liverpool', inward: corn(0.27), outward: { iron: [[1844, 11], [1850, 18], [1860, 30], [1870, 50], [1890, 65], [1913, 80]] } },
  { id: 'leeds' },
  { id: 'hull', inward: corn(0.12), outward: { coal: [[1844, 2], [1860, 10], [1880, 40], [1900, 110], [1913, 340]], iron: [[1844, 3], [1850, 7], [1870, 25], [1890, 50], [1913, 65]] } },
  { id: 'newcastle', inward: corn(0.04), outward: { coal: [[1844, 45], [1850, 80], [1860, 140], [1870, 190], [1880, 270], [1890, 370], [1900, 520], [1913, 850]], iron: [[1844, 3], [1850, 7], [1860, 24], [1870, 100], [1880, 200], [1890, 230], [1900, 200], [1913, 290]] } },
  { id: 'cardiff', inward: corn(0.02), outward: { coal: [[1844, 10], [1850, 22], [1860, 75], [1870, 140], [1880, 270], [1890, 520], [1900, 790], [1913, 1280]], iron: [[1844, 22], [1850, 38], [1860, 62], [1870, 100], [1890, 80], [1900, 70], [1913, 100]] } },
  { id: 'glasgow', inward: corn(0.04), outward: { coal: [[1844, 6], [1860, 25], [1880, 60], [1890, 100], [1900, 160], [1913, 250]], iron: [[1844, 18], [1850, 28], [1860, 52], [1870, 75], [1880, 85], [1900, 60], [1913, 90]] } },
  { id: 'edinburgh', inward: corn(0.04), outward: { coal: [[1844, 5], [1860, 20], [1880, 55], [1890, 100], [1900, 170], [1913, 330]] } },
];

const BRITAIN: Omit<MarketMap, 'opens' | 'iron' | 'fields' | 'rivers'> = {
  centers: BRITISH_CENTERS,
  foreign: true,
  paced: true,
  exports: { tons: [[1844, 0]], ports: {} },
  // The colliers from the Tyne and the coasters. The canals carry nearly as much as the railroads and charge nearly as much, with a lock every mile.
  coast: ['london', 'bristol', 'exeter', 'southampton', 'norwich', 'liverpool', 'hull', 'newcastle', 'cardiff', 'glasgow', 'edinburgh'],
  waters: [{ centers: ['london', 'birmingham', 'liverpool'], toll: 2.4 }, { centers: ['liverpool', 'leeds', 'hull'], toll: 2.2 }, { centers: ['birmingham', 'bristol'], toll: 2 }, { centers: ['glasgow', 'edinburgh'], toll: 2 }],
  // British corn held its ground until the seventies, and then a third of the wheat land went back to grass.
  farms: [[1844, 1], [1868, 1.06], [1875, 1], [1885, 0.88], [1895, 0.76], [1913, 0.76]],
  // Consols were the safest paper in the world, and a good debenture stood close above them.
  interest: [[1844, 0.67], [1850, 0.72], [1860, 0.7], [1870, 0.68], [1880, 0.63], [1890, 0.5], [1897, 0.44], [1905, 0.52], [1914, 0.66]],
  spread: { grain: 0, coal: 0.008, iron: 0.004 },
  exchange: { 'gb-wheat': { good: 'grain', at: 'london' }, 'wallsend-coal': { good: 'coal', at: 'london' }, 'scotch-pig': { good: 'iron', at: 'glasgow' } },
};

/** The great lockouts and strikes, by the miners' own histories. */
const NORTHERN = { id: 'great-northern', name: 'Northumberland and Durham' };
const WALES = { id: 'south-wales', name: 'South Wales' };
const NATIONAL: [[number, number], [number, number]] = [[1912, 3], [1912, 4]];
const FEDERATED: [[number, number], [number, number]] = [[1893, 7], [1893, 11]];

const BRITISH_RIVERS: MarketMap['rivers'] = [
  { name: 'Thames', towns: ['oxford', 'reading', 'windsor'], floods: [[1852, 11], [1875, 11], [1894, 11]] },
  { name: 'Severn', towns: ['shrewsbury', 'worcester', 'gloucester'], floods: [[1852, 11], [1869, 1], [1886, 5]] },
  { name: 'Trent', towns: ['nottingham', 'newark-notts'], floods: [[1852, 11], [1875, 10], [1910, 12]] },
  { name: 'Yorkshire Ouse', towns: ['york', 'selby'], floods: [[1866, 11], [1892, 10]] },
  { name: 'Tweed', towns: ['berwick', 'kelso'], floods: [[1846, 9], [1881, 3]] },
  { name: 'Tyne', towns: ['hexham'], floods: [[1856, 12], [1881, 3]] },
  { name: 'Tay', towns: ['perth'], floods: [[1847, 10], [1868, 2]] },
];

// ---- Germany ----

/** Foreign grain landed or brought up the Rhine, at about two fifths of the true tonnage. The country fed itself until the seventies. */
const FOREIGN_GRAIN: [number, number][] = [[1844, 60], [1847, 260], [1848, 80], [1860, 130], [1870, 280], [1873, 550], [1880, 750], [1890, 1100], [1900, 1700], [1913, 2300]];
/** What it cost landed. Bismarck's duties of 1879, 1885 and 1887 held it up, Caprivi's treaties let it down in 1892, and Bülow raised it again in 1906. */
const GRAIN_PRICE: Course = [[1844, 1.2], [1853, 1.1], [1878, 1], [1880, 1], [1885, 1.02], [1888, 1.1], [1891.9, 1.1], [1892.2, 0.98], [1906, 0.98], [1906.3, 1.1], [1914, 1.1]];
const grain = (share: number): NonNullable<MarketCenter['inward']>['grain'] => [part(FOREIGN_GRAIN, share), GRAIN_PRICE];
/** English coal at the seaports, and pig iron from Middlesbrough and Glasgow. */
const ENGLISH_COAL: [number, number][] = [[1844, 380], [1860, 800], [1870, 1600], [1880, 2000], [1890, 4000], [1900, 5900], [1913, 9200]];
const ENGLISH_IRON: [number, number][] = [[1844, 75], [1850, 70], [1860, 110], [1870, 230], [1873, 650], [1878, 420], [1880, 230], [1890, 380], [1900, 750], [1905, 180], [1913, 140]];

const GERMANY: MarketMap = {
  opens: 1844,
  centers: [
    { id: 'konigsberg', inward: { coal: [part(ENGLISH_COAL, 0.07), 1.35] } },
    { id: 'danzig', inward: { coal: [part(ENGLISH_COAL, 0.09), 1.3] } },
    { id: 'posen' }, { id: 'breslau' },
    { id: 'beuthen', outward: { coal: [[1844, 20], [1860, 200], [1875, 900], [1890, 3500], [1900, 6500], [1913, 11500]] } },
    { id: 'stettin', inward: { coal: [part(ENGLISH_COAL, 0.17), 1.2], iron: [part(ENGLISH_IRON, 0.15), 1.1], grain: grain(0.05) } },
    { id: 'berlin' },
    { id: 'hamburg', inward: { coal: [part(ENGLISH_COAL, 0.62), 1.2], iron: [part(ENGLISH_IRON, 0.4), 1.1], grain: grain(0.4) } },
    { id: 'hanover' }, { id: 'magdeburg' }, { id: 'leipzig' }, { id: 'dresden' },
    { id: 'dortmund', outward: { coal: [[1844, 60], [1860, 700], [1870, 2500], [1880, 6000], [1890, 7500], [1900, 12000], [1913, 27000]], iron: [[1844, 0], [1875, 20], [1880, 700], [1890, 700], [1900, 1100], [1913, 4500]] } },
    { id: 'cologne', inward: { iron: [part(ENGLISH_IRON, 0.45), 1.05], grain: grain(0.3) } },
    { id: 'frankfurt' },
    { id: 'mannheim', inward: { grain: grain(0.25) } },
    { id: 'saarbrucken', outward: { coal: [[1850, 0], [1860, 300], [1870, 500], [1890, 900], [1913, 2500]], iron: [[1871, 0], [1880, 80], [1900, 300], [1913, 1600]] } },
    { id: 'nuremberg' }, { id: 'munich' }, { id: 'stuttgart' },
  ],
  foreign: true,
  paced: true,
  // The Baltic ports sent bread corn to England until the empire ate it all itself.
  exports: { tons: [[1844, 260], [1847, 160], [1850, 280], [1862, 420], [1870, 330], [1875, 230], [1880, 100], [1893, 60], [1900, 120], [1913, 450]], ports: { konigsberg: 0.3, danzig: 0.35, stettin: 0.2, hamburg: 0.15 } },
  coast: ['konigsberg', 'danzig', 'stettin', 'hamburg'],
  waters: [
    { centers: ['dortmund', 'cologne', 'frankfurt', 'mannheim'], ice: true }, { centers: ['hamburg', 'magdeburg', 'dresden', 'berlin'], ice: true }, { centers: ['breslau', 'berlin', 'stettin'], ice: true },
    { centers: ['danzig', 'posen'], ice: true, toll: 1.4 },
    // King Ludwig's canal from the Main to the Danube, and the rafts and barges of the Neckar.
    { centers: ['frankfurt', 'nuremberg'], ice: true, toll: 1.6 }, { centers: ['mannheim', 'stuttgart'], ice: true, toll: 1.8 },
  ],
  farms: [[1844, 1], [1860, 1.2], [1870, 1.3], [1880, 1.35], [1890, 1.5], [1900, 1.9], [1913, 2.4]],
  railsHere: 0.6,
  // About 170,000 tons in 1844, most of it still made with charcoal in the Siegerland and the Harz.
  iron: {
    gleiwitz: 14, konigshutte: 14, beuthen: 6, siegen: 28, hagen: 8, dortmund: 3, oberhausen: 5, duisburg: 2, essen: 2, aachen: 8, koblenz: 14, trier: 7, saarbrucken: 9, kaiserslautern: 6,
    gottingen: 3, nordhausen: 5, hanover: 3, zwickau: 4, chemnitz: 2, regensburg: 6, bayreuth: 4, ulm: 4, giessen: 5, kassel: 3, bremen: 1,
  },
  // The brown coal of the Mark and of Saxony, the pits in the Deister, and the pitch coal, the peat and the wood the South burned.
  pits: { berlin: 60, magdeburg: 90, hanover: 80, bayreuth: 25, munich: 65, stuttgart: 20 },
  interest: [[1844, 0.7], [1850, 0.8], [1860, 0.78], [1870, 0.83], [1880, 0.75], [1888, 0.6], [1895, 0.56], [1905, 0.6], [1913, 0.72]],
  spread: { grain: 0, coal: 0, iron: 0.005 },
  // The Ruhr was out in the summer of 1872, in May 1889 when it spread to every field in the empire, in January 1905 and in March 1912.
  fields: [
    { id: 'ruhr', name: 'Ruhr', towns: ['dortmund', 'bochum', 'essen', 'gelsenkirchen', 'oberhausen', 'duisburg'], strikes: [[[1872, 6], [1872, 7]], [[1889, 5], [1889, 6]], [[1905, 1], [1905, 2]], [[1912, 3], [1912, 3]]] },
    { id: 'saar', name: 'Saar', towns: ['saarbrucken'], strikes: [[[1889, 5], [1889, 5]], [[1889, 12], [1889, 12]], [[1893, 1], [1893, 1]]] },
    { id: 'upper-silesia', name: 'Upper Silesia', towns: ['beuthen', 'kattowitz', 'konigshutte', 'gleiwitz'], strikes: [[[1889, 5], [1889, 5]], [[1913, 4], [1913, 5]]] },
    { id: 'waldenburg', name: 'Waldenburg', towns: ['waldenburg'], strikes: [[[1869, 12], [1870, 1]], [[1889, 5], [1889, 5]]] },
    { id: 'zwickau', name: 'Zwickau', towns: ['zwickau'], strikes: [[[1889, 5], [1889, 5]], [[1900, 1], [1900, 3]]] },
  ],
  rivers: [
    { name: 'Rhine', towns: ['mannheim', 'worms', 'mainz', 'koblenz', 'bonn', 'cologne', 'dusseldorf'], floods: [[1845, 3], [1850, 2], [1876, 3], [1882, 11], [1882, 12]] },
    { name: 'Elbe', towns: ['dresden', 'riesa', 'wittenberg', 'magdeburg'], floods: [[1845, 3], [1862, 2], [1876, 2], [1890, 9]] },
    { name: 'Oder', towns: ['ratibor', 'oppeln', 'brieg', 'breslau', 'glogau', 'frankfurt-oder'], floods: [[1854, 8], [1880, 8], [1897, 8], [1903, 7]] },
    { name: 'Vistula', towns: ['thorn', 'graudenz', 'marienburg', 'dirschau'], floods: [[1855, 3], [1888, 3]] },
    { name: 'Danube', towns: ['ulm', 'ingolstadt', 'regensburg', 'passau'], floods: [[1845, 3], [1862, 2], [1882, 12], [1899, 9]] },
    { name: 'Main', towns: ['wurzburg', 'schweinfurt', 'frankfurt', 'hanau'], floods: [[1845, 3], [1882, 11], [1909, 2]] },
  ],
  exchange: { 'de-rye': { good: 'grain', at: 'berlin' }, 'de-wheat': { good: 'grain', at: 'berlin' }, 'de-coal': { good: 'coal', at: 'dortmund' }, 'de-pig': { good: 'iron', at: 'cologne' } },
};

// ---- Japan ----

/** Rice from Korea and Formosa, and from Saigon and Rangoon in the bad years, in thousands of tons. */
const FOREIGN_RICE: [number, number][] = [[1881, 5], [1890, 180], [1892, 60], [1898, 350], [1900, 180], [1904, 550], [1913, 650], [1918, 800], [1922, 1100], [1930, 1400], [1938, 2100], [1940, 1700], [1943, 1300], [1945, 250]];
const RICE_PRICE: Course = [[1881, 1.2], [1895, 1.05], [1913, 1], [1945, 0.95]];
const rice = (share: number): NonNullable<MarketCenter['inward']>['grain'] => [part(FOREIGN_RICE, share), RICE_PRICE];
/** Iron and steel from England and Germany, then India's pig and American scrap, until the embargo of 1940. */
const FOREIGN_IRON: [number, number][] = [[1881, 25], [1890, 60], [1900, 250], [1913, 560], [1917, 750], [1920, 1200], [1922, 800], [1929, 1500], [1931, 700], [1937, 3000], [1940, 1900], [1942, 700], [1944, 250], [1945, 30]];
const iron = (share: number): NonNullable<MarketCenter['inward']>['iron'] => [part(FOREIGN_IRON, share), [[1881, 1], [1901, 0.95], [1940, 1], [1942, 1.4]]];
/** Coal from Fushun and Kaiping. */
const FOREIGN_COAL: [number, number][] = [[1881, 1], [1910, 150], [1920, 800], [1930, 2700], [1937, 4500], [1941, 6500], [1943, 5000], [1945, 200]];
const coal = (share: number): NonNullable<MarketCenter['inward']>['coal'] => [part(FOREIGN_COAL, share), 1.15];

const JAPAN: MarketMap = {
  opens: 1881,
  centers: [
    { id: 'jp-otaru', outward: { coal: [[1881, 2], [1890, 60], [1900, 250], [1913, 450], [1920, 250], [1935, 100], [1941, 0]] } },
    { id: 'jp-aomori' }, { id: 'jp-akita' }, { id: 'jp-sendai' }, { id: 'jp-niigata' }, { id: 'jp-kanazawa' },
    { id: 'jp-tokyo', inward: { grain: rice(0.4), iron: iron(0.4), coal: coal(0.45) } },
    { id: 'jp-nagoya', inward: { grain: rice(0.08), iron: iron(0.05), coal: coal(0.1) } },
    { id: 'jp-osaka', inward: { grain: rice(0.45), iron: iron(0.45), coal: coal(0.45) } },
    { id: 'jp-hiroshima' }, { id: 'jp-takamatsu' }, { id: 'jp-kochi' },
    { id: 'jp-fukuoka', inward: { grain: rice(0.07), iron: iron(0.1) }, outward: { coal: [[1881, 120], [1885, 220], [1890, 700], [1900, 1900], [1913, 2000], [1920, 1300], [1930, 1300], [1937, 600], [1942, 0]] } },
    { id: 'jp-kumamoto', outward: { coal: [[1881, 130], [1890, 500], [1900, 1100], [1913, 1300], [1920, 600], [1930, 700], [1937, 300], [1942, 0]] } },
    { id: 'jp-kagoshima' },
  ],
  foreign: true,
  paced: true,
  exports: { tons: [[1881, 20], [1888, 200], [1892, 90], [1896, 100], [1905, 30], [1930, 40], [1940, 10]], ports: { 'jp-osaka': 0.5, 'jp-tokyo': 0.2, 'jp-fukuoka': 0.3 } },
  // Everything that can goes by sea, in junks and then in steamers. The railroads came to a country that had none of its towns far from the water.
  coast: ['jp-otaru', 'jp-aomori', 'jp-akita', 'jp-sendai', 'jp-niigata', 'jp-kanazawa', 'jp-tokyo', 'jp-nagoya', 'jp-osaka', 'jp-hiroshima', 'jp-takamatsu', 'jp-kochi', 'jp-fukuoka', 'jp-kumamoto', 'jp-kagoshima'],
  waters: [],
  farms: [[1881, 1], [1890, 1.2], [1900, 1.4], [1913, 1.75], [1920, 2.1], [1937, 2.2], [1942, 2.1], [1945, 1.25]],
  railsHere: 0.5,
  // The state furnaces at Kamaishi, and the charcoal iron of Izumo. Yawata was blown in twenty years later and grew with its town.
  iron: { 'jp-kamaishi': 6, 'jp-matsue': 5, 'jp-yonago': 4, 'jp-miyoshi': 1, 'jp-yahata': 1, 'jp-muroran': 0.5, 'jp-tokyo': 0.5, 'jp-osaka': 0.5 },
  interest: [[1881, 1.5], [1887, 1.1], [1895, 1.15], [1901, 1.35], [1906, 1.1], [1910, 0.9], [1914, 1.05], [1920, 1.35], [1927, 1.1], [1932, 0.9], [1937, 0.72], [1945, 0.7]],
  spread: { grain: 0, coal: 0.01, iron: 0.01 },
  // The rising at Horonai in 1907, the rice riots of 1918 that spread to the pits, Miike in 1924 and Iwaki in 1927.
  fields: [
    { id: 'chikuho', name: 'Chikuho', towns: ['jp-nogata', 'jp-iizuka', 'jp-tagawa'], strikes: [[[1918, 8], [1918, 9]]] },
    { id: 'miike', name: 'Miike', towns: ['jp-omuta'], strikes: [[[1918, 9], [1918, 9]], [[1924, 6], [1924, 7]]] },
    { id: 'ishikari', name: 'Ishikari', towns: ['jp-yubari', 'jp-iwamizawa', 'jp-utashinai'], strikes: [[[1907, 4], [1907, 5]]] },
    { id: 'joban', name: 'Joban', towns: ['jp-taira'], strikes: [[[1927, 1], [1927, 3]]] },
  ],
  rivers: [
    { name: 'Tone', towns: ['jp-maebashi', 'jp-tsuchiura', 'jp-kuki'], floods: [[1885, 7], [1896, 9], [1907, 8], [1910, 8], [1935, 9], [1938, 6]] },
    { name: 'Yodo', towns: ['jp-osaka', 'jp-kyoto', 'jp-otsu'], floods: [[1885, 6], [1896, 9], [1917, 10]] },
    { name: 'Shinano', towns: ['jp-nagaoka', 'jp-niigata'], floods: [[1896, 7], [1917, 10]] },
    { name: 'Kiso', towns: ['jp-gifu', 'jp-ogaki', 'jp-nagoya'], floods: [[1884, 7], [1896, 7], [1896, 9]] },
    { name: 'Kitakami', towns: ['jp-morioka', 'jp-ichinoseki', 'jp-ishinomaki'], floods: [[1910, 9], [1913, 8]] },
    { name: 'Ishikari', towns: ['jp-iwamizawa', 'jp-asahikawa', 'jp-sapporo'], floods: [[1898, 9], [1904, 7], [1932, 8]] },
    { name: 'Chikugo', towns: ['jp-kurume', 'jp-tosu'], floods: [[1889, 7], [1921, 6]] },
  ],
  exchange: { 'jp-rice': { good: 'grain', at: 'jp-osaka' }, 'jp-coal': { good: 'coal', at: 'jp-fukuoka' } },
};

export const FOREIGN_MAPS: Record<string, MarketMap> = {
  'railway-mania-1844': {
    ...BRITAIN,
    opens: 1844,
    // About two million tons were made in 1847, a third of it in South Wales. These are an eighth of the true tonnage.
    iron: {
      merthyr: 55, 'newport-wales': 24, swansea: 6, wolverhampton: 40, shrewsbury: 11, stoke: 8, chesterfield: 7, derby: 4, sheffield: 5, bradford: 3, leeds: 1, auckland: 5, newcastle: 4, middlesbrough: 1, stockton: 1,
      wrexham: 2, glasgow: 34, falkirk: 15, kilmarnock: 14, dunfermline: 2,
    },
    fields: [
      { ...NORTHERN, towns: ['newcastle', 'durham', 'auckland', 'sunderland', 'stockton', 'middlesbrough'], strikes: [[[1844, 4], [1844, 8]]] },
      { ...WALES, towns: ['merthyr', 'swansea', 'llanelly'] },
      { id: 'lancashire', name: 'Lancashire', towns: ['wigan', 'manchester'], strikes: [[[1844, 8], [1844, 9]]] },
    ],
    rivers: BRITISH_RIVERS,
  },
  'railway-interest-1848': {
    ...BRITAIN,
    opens: 1848,
    iron: {
      merthyr: 55, 'newport-wales': 24, abergavenny: 6, swansea: 6, wolverhampton: 42, shrewsbury: 12, stoke: 9, chesterfield: 8, derby: 4, sheffield: 5, bradford: 3, leeds: 1, barnsley: 1, auckland: 6, newcastle: 4, middlesbrough: 4, stockton: 1, hartlepool: 0.5,
      wrexham: 2, barrow: 0.5, whitehaven: 2, glasgow: 20, motherwell: 24, falkirk: 15, kilmarnock: 16, dunfermline: 2,
    },
    fields: [
      { ...NORTHERN, towns: ['newcastle', 'durham', 'auckland', 'sunderland', 'stockton', 'hartlepool'], strikes: [[[1879, 4], [1879, 5]], [[1892, 3], [1892, 6]], NATIONAL] },
      { ...WALES, towns: ['merthyr', 'swansea', 'llanelly', 'pontypridd'], strikes: [[[1871, 6], [1871, 8]], [[1873, 1], [1873, 3]], [[1875, 1], [1875, 5]], [[1893, 8], [1893, 8]], [[1898, 4], [1898, 9]], NATIONAL] },
      { id: 'lancashire', name: 'Lancashire', towns: ['wigan', 'manchester', 'st-helens', 'burnley'], strikes: [[[1853, 10], [1854, 2]], [[1881, 1], [1881, 2]], FEDERATED, NATIONAL] },
      { id: 'yorkshire', name: 'Yorkshire', towns: ['barnsley', 'sheffield', 'leeds', 'wakefield', 'normanton'], strikes: [[[1858, 11], [1859, 1]], FEDERATED, NATIONAL] },
      { id: 'midland', name: 'Midland', towns: ['chesterfield', 'nottingham', 'derby', 'wolverhampton', 'stoke'], strikes: [FEDERATED, NATIONAL] },
      { id: 'scotland', name: 'Scottish', towns: ['motherwell', 'glasgow', 'ayr', 'kilmarnock', 'dunfermline', 'falkirk', 'kirkcaldy'], strikes: [[[1856, 3], [1856, 6]], [[1894, 6], [1894, 10]], NATIONAL] },
    ],
    rivers: BRITISH_RIVERS,
    railsHere: 0.6,
  },
  'germany-1844': GERMANY,
  'japan-1881': JAPAN,
};
