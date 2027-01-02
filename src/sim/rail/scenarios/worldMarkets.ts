import type { Course, MarketCenter, MarketMap } from './marketRegions';

// The regional markets of the five sandbox maps: South America, Europe,
// Western Russia, India and China. What goes out and comes in follows the
// record of the customs houses in round figures, set to the measure each map's
// towns are counted in. The split among the ports, the iron of each town and
// the pits that sold beside the shaft are approximate.

/** One port's part of a country's trade. */
const part = (all: [year: number, value: number][], share: number): Course => all.map(([y, v]) => [y, Math.round(v * share * 10) / 10]);

/** A map's tables are written with the towns' short names, as its own file has them, and get the map's prefix here. */
function onMap(prefix: string, map: MarketMap): MarketMap {
  const at = (id: string) => `${prefix}-${id}`;
  const keys = <T>(r: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(r).map(([k, v]) => [at(k), v]));
  return {
    ...map,
    centers: map.centers.map((c) => ({ ...c, id: at(c.id) })),
    waters: map.waters?.map((w) => ({ ...w, centers: w.centers.map(at) })),
    ...(map.coast ? { coast: map.coast.map(at) } : {}),
    ...(map.exports ? { exports: { ...map.exports, ports: keys(map.exports.ports) } } : {}),
    iron: keys(map.iron),
    ...(map.pits ? { pits: keys(map.pits) } : {}),
    fields: map.fields.map((f) => ({ ...f, towns: f.towns.map(at) })),
    rivers: map.rivers.map((r) => ({ ...r, towns: r.towns.map(at) })),
    exchange: Object.fromEntries(Object.entries(map.exchange).map(([k, x]) => [k, { ...x, at: at(x.at) }])),
  };
}

// ---- South America, 1890 to 1920 ----

/** British coal for the railroads, the gasworks and the steamers. The war all but stopped it, and what came was from Virginia at three times the price. */
const COAL_TO_THE_PLATE: [number, number][] = [[1890, 560], [1900, 760], [1913, 2300], [1915, 1400], [1917, 500], [1920, 1100]];
const COAL_FREIGHT: Course = [[1890, 1.4], [1914.6, 1.4], [1917, 2.4], [1920, 2.2], [1922, 1.5]];
const welsh = (share: number): NonNullable<MarketCenter['inward']>['coal'] => [part(COAL_TO_THE_PLATE, share), COAL_FREIGHT];
/** Rails, bridges and bar iron from England, Belgium and Germany, and from Pittsburgh in the war. */
const IRON_TO_THE_PLATE: [number, number][] = [[1890, 340], [1892, 120], [1900, 260], [1913, 900], [1917, 130], [1920, 450]];
const IRON_FREIGHT: Course = [[1890, 1.1], [1914.6, 1.1], [1917, 1.8], [1920, 1.6], [1922, 1.1]];
const english = (share: number): NonNullable<MarketCenter['inward']>['iron'] => [part(IRON_TO_THE_PLATE, share), IRON_FREIGHT];

const SOUTH_AMERICA = onMap('sa', {
  opens: 1890,
  centers: [
    { id: 'buenos-aires', inward: { coal: welsh(0.42), iron: english(0.45) } },
    { id: 'rosario', inward: { coal: welsh(0.12), iron: english(0.1) } },
    { id: 'cordoba' },
    // Flour and cattle went over the Andes to Chile by mule.
    { id: 'mendoza', outward: { grain: 30 } },
    { id: 'bahia-blanca', inward: { coal: welsh(0.05) } },
    { id: 'montevideo', inward: { coal: welsh(0.1), iron: english(0.05) } },
    { id: 'asuncion' },
    { id: 'valparaiso', inward: { coal: welsh(0.06), iron: english(0.1) } },
    { id: 'concepcion' },
    { id: 'antofagasta', inward: { coal: welsh(0.06), iron: english(0.03) } },
    { id: 'lima', inward: { coal: welsh(0.02), iron: english(0.03) } },
    { id: 'guayaquil', inward: { coal: welsh(0.005) } },
    { id: 'panama', inward: { coal: welsh(0.02) } },
    { id: 'barranquilla' }, { id: 'caracas', inward: { coal: welsh(0.01), iron: english(0.01) } },
    { id: 'georgetown', inward: { coal: welsh(0.005) } },
    { id: 'belem', inward: { coal: welsh(0.02) } },
    { id: 'recife', inward: { coal: welsh(0.03), iron: english(0.02) } },
    { id: 'bahia', inward: { coal: welsh(0.02), iron: english(0.02) } },
    { id: 'rio', inward: { coal: welsh(0.13), iron: english(0.12) } },
    { id: 'sao-paulo', inward: { coal: welsh(0.05), iron: english(0.07) } },
    { id: 'porto-alegre' },
  ],
  foreign: true,
  paced: true,
  stores: 0.5,
  // Wheat and corn from the Plate, and coffee from Santos and Rio. The locusts and the drought of 1897 left little to ship, and in 1916 there were no ships.
  exports: {
    tons: [[1890, 700], [1894, 1100], [1897, 600], [1900, 1450], [1904, 2300], [1908, 2900], [1914, 2550], [1917, 1750], [1920, 3800]],
    ports: { rosario: 0.33, 'buenos-aires': 0.27, 'bahia-blanca': 0.12, montevideo: 0.02, 'sao-paulo': 0.17, rio: 0.09 },
  },
  // Two coasts, with the Horn between them until the canal is cut. The steamers of the Paraná go up to Asunción.
  waters: [
    { centers: ['buenos-aires', 'bahia-blanca', 'montevideo', 'porto-alegre', 'rio', 'bahia', 'recife', 'belem', 'georgetown', 'caracas', 'barranquilla'], toll: 1.5 },
    { centers: ['concepcion', 'valparaiso', 'antofagasta', 'lima', 'guayaquil', 'panama'], toll: 1.5 },
    { centers: ['buenos-aires', 'rosario', 'asuncion', 'montevideo'], toll: 1.2 },
  ],
  // The pampas were plowed in twenty years.
  farms: [[1890, 1], [1900, 1.5], [1908, 2.2], [1914, 2.4], [1920, 2.9]],
  railsHere: 0.3,
  // The old Ipanema works, the forges of Minas on charcoal, and little else.
  iron: { sorocaba: 4, 'ouro-preto': 5, concepcion: 1 },
  // The wood the railroads and the sugar mills burned, which stood where coal would have, and the small pits of Rio Grande, Peru and Naricual.
  pits: { tucuman: 12, cordoba: 12, mendoza: 5, asuncion: 6, 'porto-alegre': 15, 'sao-paulo': 15, rio: 15, belem: 6, recife: 8, bahia: 8, bogota: 8, medellin: 5, caracas: 6, guayaquil: 5, trujillo: 6 },
  // Money was dear after Barings fell, and cheap in the years before the war.
  interest: [[1890, 1.1], [1891, 1.5], [1895, 1.25], [1905, 0.95], [1912, 0.85], [1915, 1.05], [1920, 1.2]],
  spread: { grain: 0, coal: 0.01, iron: 0.02 },
  fields: [{ id: 'lota', name: 'Lota', towns: ['concepcion'], strikes: [[[1902, 1], [1902, 2]], [[1920, 3], [1920, 4]]] }],
  // In June 1905 the Paraná stood higher than anyone had seen it, and Santa Fe was an island.
  rivers: [
    { name: 'Paraná', towns: ['rosario', 'santa-fe', 'parana', 'corrientes'], floods: [[1905, 5], [1905, 6], [1912, 4]] },
    { name: 'Paraíba', towns: ['campos', 'barra-mansa'] },
    { name: 'Magdalena', towns: ['honda', 'barranquilla'] },
  ],
  exchange: { 'sa-wheat': { good: 'grain', at: 'buenos-aires' }, 'sa-maize': { good: 'grain', at: 'rosario' } },
});

// ---- Europe, 1870 to 1900 ----

/** Grain from beyond the map: America's, and what Odessa and Bombay send. The prairie comes in after 1875. */
const OVERSEAS_GRAIN: [number, number][] = [[1870, 420], [1874, 560], [1880, 1050], [1885, 950], [1891, 1250], [1900, 1700]];
const OVERSEAS_PRICE: Course = [[1870, 1], [1877, 1], [1885, 0.85], [1894, 0.72], [1900, 0.78]];
const prairie = (share: number): NonNullable<MarketCenter['inward']>['grain'] => [part(OVERSEAS_GRAIN, share), OVERSEAS_PRICE];

const EUROPE = onMap('eu', {
  opens: 1870,
  centers: [
    { id: 'london', inward: { grain: prairie(0.26) } },
    { id: 'liverpool', inward: { grain: prairie(0.24) }, outward: { iron: [[1870, 25], [1882, 45], [1900, 35]] } },
    { id: 'newcastle', inward: { grain: prairie(0.05) }, outward: { coal: [[1870, 60], [1885, 110], [1900, 200]], iron: [[1870, 12], [1882, 25], [1900, 25]] } },
    { id: 'glasgow', inward: { grain: prairie(0.07) }, outward: { iron: [[1870, 20], [1882, 25], [1900, 22]] } },
    { id: 'cardiff', inward: { grain: prairie(0.05) }, outward: { coal: [[1870, 160], [1880, 330], [1890, 550], [1900, 800]], iron: [[1870, 28], [1882, 30], [1900, 14]] } },
    { id: 'paris' }, { id: 'lille' }, { id: 'lyon' },
    { id: 'marseille', inward: { grain: prairie(0.07) } },
    { id: 'bordeaux' }, { id: 'madrid' }, { id: 'barcelona', inward: { grain: prairie(0.02) } }, { id: 'bilbao' }, { id: 'lisbon' },
    { id: 'antwerp', inward: { grain: prairie(0.14) }, outward: { iron: [[1870, 8], [1880, 16], [1900, 35]] } },
    { id: 'essen' }, { id: 'hamburg', inward: { grain: prairie(0.07) }, outward: { iron: [[1870, 0], [1880, 12], [1900, 20]] } },
    { id: 'berlin' }, { id: 'munich' }, { id: 'kattowitz' }, { id: 'danzig' }, { id: 'stockholm' },
    { id: 'milan' }, { id: 'genoa', inward: { grain: prairie(0.03) } }, { id: 'naples' }, { id: 'trieste' }, { id: 'vienna' }, { id: 'prague' }, { id: 'budapest' }, { id: 'warsaw' }, { id: 'galatz' }, { id: 'constantinople' },
  ],
  foreign: true,
  paced: true,
  stores: 0.5,
  exports: { tons: [[1870, 0]], ports: {} },
  coast: ['london', 'liverpool', 'newcastle', 'glasgow', 'cardiff', 'marseille', 'bordeaux', 'barcelona', 'bilbao', 'lisbon', 'antwerp', 'hamburg', 'danzig', 'stockholm', 'genoa', 'naples', 'trieste', 'galatz', 'constantinople'],
  waters: [
    // The Welsh and Tyne colliers go out cheap to load grain, ore or timber for home.
    { centers: ['cardiff', 'lisbon', 'barcelona', 'marseille', 'genoa', 'naples', 'trieste', 'constantinople', 'galatz'], toll: 0.8 }, { centers: ['newcastle', 'london', 'hamburg', 'danzig', 'stockholm'], toll: 1 },
    { centers: ['antwerp', 'essen'], ice: true }, { centers: ['hamburg', 'berlin', 'prague'], ice: true, toll: 1.2 }, { centers: ['munich', 'vienna', 'budapest', 'galatz'], ice: true, toll: 1.3 },
    { centers: ['danzig', 'warsaw'], ice: true, toll: 1.3 },
    // The canals of the north of France, and the towboats on the Rhône.
    { centers: ['lille', 'paris'], toll: 1.8 }, { centers: ['antwerp', 'lille'], toll: 1.8 }, { centers: ['lyon', 'marseille'], toll: 1.6 },
  ],
  // The West stopped plowing more and the plains of Hungary and Romania did not.
  farms: [[1870, 1], [1880, 1.08], [1890, 1.2], [1900, 1.35]],
  railsHere: 0.8,
  // About ten million tons were made in 1870, six of them in Britain. These are a twentieth of it, the measure the coal is in.
  iron: {
    newcastle: 85, glasgow: 55, cardiff: 45, birmingham: 40, leeds: 16, carlisle: 32, lille: 11, nancy: 10, 'saint-etienne': 10, dijon: 6, liege: 15, charleroi: 12,
    essen: 24, dortmund: 20, cologne: 10, kattowitz: 11, bilbao: 3, oviedo: 2, graz: 7, ostrau: 3, prague: 3, pilsen: 2, kaschau: 5, orebro: 14, warsaw: 2, milan: 1,
  },
  // The brown coal of Saxony and Bohemia, the smaller French and Spanish basins, the pits of Serbia and the Danube, and the peat and wood of countries with no coal.
  pits: {
    leipzig: 90, magdeburg: 90, berlin: 30, munich: 30, prague: 110, vienna: 25, budapest: 40, montpellier: 60, toulouse: 35, dijon: 30, nantes: 8, cordoba: 8, madrid: 12, lisbon: 5, milan: 25, florence: 10,
    'le-mans': 6, malmo: 6, stockholm: 15, christiania: 8, warsaw: 20, vilna: 10, riga: 8, bucharest: 10, galatz: 6, belgrade: 5, constantinople: 12, salonica: 5,
  },
  interest: [[1870, 0.85], [1880, 0.72], [1890, 0.62], [1896, 0.55], [1900, 0.62]],
  spread: { grain: 0, coal: 0.008, iron: 0.012 },
  // The strikes the miners' own histories tell of. The Durham men stood out for three months in 1892, and the whole of the English Midlands for four in 1893.
  fields: [
    { id: 'south-wales', name: 'South Wales', towns: ['cardiff'], strikes: [[[1871, 6], [1871, 8]], [[1873, 1], [1873, 3]], [[1875, 1], [1875, 5]], [[1898, 4], [1898, 8]]] },
    { id: 'durham', name: 'Durham', towns: ['newcastle'], strikes: [[[1879, 4], [1879, 5]], [[1892, 3], [1892, 5]]] },
    { id: 'midlands', name: 'English Midland', towns: ['birmingham', 'leeds', 'manchester'], strikes: [[[1893, 7], [1893, 11]]] },
    { id: 'nord', name: 'Nord', towns: ['lille'], strikes: [[[1884, 2], [1884, 4]], [[1893, 9], [1893, 11]]] },
    { id: 'borinage', name: 'Belgian', towns: ['charleroi', 'liege'], strikes: [[[1886, 3], [1886, 4]], [[1893, 4], [1893, 4]], [[1899, 4], [1899, 5]]] },
    { id: 'ruhr', name: 'Ruhr', towns: ['essen', 'dortmund'], strikes: [[[1872, 6], [1872, 7]], [[1889, 5], [1889, 6]]] },
    { id: 'upper-silesia', name: 'Upper Silesia', towns: ['kattowitz'], strikes: [[[1889, 5], [1889, 5]]] },
    { id: 'ostrau', name: 'Ostrau', towns: ['ostrau'], strikes: [[[1894, 5], [1894, 5]], [[1900, 1], [1900, 3]]] },
  ],
  // Rome was under the Tiber when the King first came to it. Toulouse lost a quarter of its houses in 1875, and Szegedin all but a few hundred in 1879.
  rivers: [
    { name: 'Rhine', towns: ['mannheim', 'cologne', 'strasbourg', 'basel'], floods: [[1876, 3], [1882, 11], [1882, 12]] },
    { name: 'Elbe', towns: ['dresden', 'magdeburg'], floods: [[1876, 2], [1890, 9]] },
    { name: 'Oder', towns: ['breslau'], floods: [[1880, 8], [1897, 8]] },
    { name: 'Seine', towns: ['paris', 'rouen'], floods: [[1876, 3]] },
    { name: 'Garonne', towns: ['toulouse', 'bordeaux'], floods: [[1875, 6]] },
    { name: 'Theiss', towns: ['szegedin'], floods: [[1879, 3]] },
    { name: 'Danube', towns: ['budapest', 'vienna', 'pressburg', 'linz'], floods: [[1876, 2], [1897, 8], [1899, 9]] },
    { name: 'Tiber', towns: ['rome'], floods: [[1870, 12], [1900, 12]] },
    { name: 'Vistula', towns: ['cracow', 'warsaw'], floods: [[1884, 6], [1888, 3]] },
    { name: 'Guadalquivir', towns: ['seville', 'cordoba'], floods: [[1876, 12], [1892, 3]] },
  ],
  exchange: { 'eu-wheat': { good: 'grain', at: 'paris' }, 'eu-maize': { good: 'grain', at: 'galatz' }, 'eu-pig': { good: 'iron', at: 'glasgow' } },
});

// ---- Western Russia, 1870 to 1900 ----

/** English coal and iron at the Baltic and Black Sea ports, until the duties of the eighties and of 1891 kept them out. */
const ENGLISH_COAL: [number, number][] = [[1870, 300], [1880, 520], [1886, 560], [1892, 480], [1900, 700]];
const ENGLISH_IRON: [number, number][] = [[1870, 190], [1877, 140], [1880, 220], [1885, 120], [1892, 60], [1898, 100], [1900, 40]];

const RUSSIA = onMap('ru', {
  opens: 1870,
  centers: [
    { id: 'petersburg', inward: { coal: [part(ENGLISH_COAL, 0.62), 1.2], iron: [part(ENGLISH_IRON, 0.5), 1.1] } },
    { id: 'moscow' },
    { id: 'riga', inward: { coal: [part(ENGLISH_COAL, 0.2), 1.2], iron: [part(ENGLISH_IRON, 0.2), 1.1] } },
    { id: 'konigsberg', inward: { coal: [part(ENGLISH_COAL, 0.06), 1.25] } },
    { id: 'warsaw' }, { id: 'sosnowiec' }, { id: 'minsk' }, { id: 'kiev' }, { id: 'orel' }, { id: 'kharkov' },
    { id: 'odessa', inward: { coal: [[[1870, 60], [1886, 90], [1892, 40], [1900, 30]], 1.2], iron: [part(ENGLISH_IRON, 0.3), 1.1] } },
    { id: 'yuzovka' }, { id: 'rostov' }, { id: 'saratov' }, { id: 'samara' },
    // The Ural ironmasters send their year's make down the Kama to the fair.
    { id: 'nizhny', inward: { iron: [[[1870, 70], [1880, 90], [1890, 130], [1900, 180]], 0.95] } },
  ],
  foreign: true,
  paced: true,
  stores: 0.5,
  // Rye and wheat for Germany and England. The Tsar shut the ports in the famine of 1891.
  exports: {
    tons: [[1870, 1500], [1874, 1750], [1878, 2400], [1881, 1500], [1888, 3000], [1891, 2600], [1891.7, 450], [1892.5, 450], [1893, 2350], [1897, 3000], [1900, 2600]],
    ports: { petersburg: 0.2, riga: 0.13, konigsberg: 0.1, odessa: 0.37, rostov: 0.2 },
  },
  waters: [
    { centers: ['nizhny', 'samara', 'saratov'], ice: true }, { centers: ['nizhny', 'petersburg'], ice: true, toll: 1.3 }, { centers: ['nizhny', 'moscow'], ice: true, toll: 1.3 },
    { centers: ['minsk', 'kiev'], ice: true, toll: 1.4 }, { centers: ['kiev', 'odessa'], ice: true, toll: 1.8 },
    // The Baltic freezes in to the quays at Petersburg, and the Sea of Azov from shore to shore.
    { centers: ['petersburg', 'riga', 'konigsberg'], ice: true, toll: 1.5 }, { centers: ['rostov', 'odessa', 'yuzovka'], ice: true, toll: 1.5 },
  ],
  farms: [[1870, 1], [1880, 1.1], [1890.6, 1.25], [1891.6, 0.9], [1892.6, 1.15], [1900, 1.5]],
  railsHere: 0.4,
  // The old state foundries and the first of the mills of the South. Krivoy Rog and the Donets were not joined by rail until 1884.
  iron: { petersburg: 8, kielce: 14, sosnowiec: 12, tula: 14, bryansk: 16, petrozavodsk: 4, yuzovka: 14, lugansk: 5, ekaterinoslav: 4, 'krivoy-rog': 1, kharkov: 2, vladimir: 6, warsaw: 3 },
  // Most of the country burned wood, and this is what stood where coal would have.
  pits: { moscow: 130, petersburg: 60, nizhny: 45, saratov: 35, samara: 20, kiev: 50, minsk: 25, riga: 15, orel: 25, odessa: 15, warsaw: 25, kharkov: 10, konigsberg: 10 },
  interest: [[1870, 0.95], [1877, 1.05], [1885, 0.9], [1894, 0.68], [1900, 0.74]],
  spread: { grain: 0, coal: 0.04, iron: 0.05 },
  // The rising at Yuzovka in the cholera summer of 1892, and the men of the Dombrova pits in the spring of 1892 and 1897.
  fields: [
    { id: 'donets', name: 'Donets', towns: ['yuzovka', 'lugansk', 'shakhty'], strikes: [[[1887, 5], [1887, 5]], [[1892, 8], [1892, 9]]] },
    { id: 'dombrova', name: 'Dombrova', towns: ['sosnowiec'], strikes: [[[1892, 5], [1892, 5]], [[1897, 5], [1897, 5]]] },
  ],
  rivers: [
    { name: 'Volga', towns: ['nizhny', 'yaroslavl', 'saratov', 'samara', 'kazan'] },
    { name: 'Oka', towns: ['orel', 'ryazan', 'kaluga'] },
    { name: 'Dnieper', towns: ['kiev', 'kremenchug', 'smolensk', 'ekaterinoslav'] },
    { name: 'Don', towns: ['voronezh', 'rostov', 'liski'] },
    { name: 'Vistula', towns: ['warsaw', 'cracow'], floods: [[1884, 6], [1888, 3]] },
  ],
  // The snow of half a continent goes at once.
  floodMonths: [0, 0, 0.01, 0.07, 0.03, 0.005, 0, 0, 0, 0, 0, 0],
  exchange: { 'ru-wheat': { good: 'grain', at: 'odessa' }, 'ru-rye': { good: 'grain', at: 'petersburg' } },
});

// ---- India, 1880 to 1910 ----

/** Welsh coal for the mills of Bombay and the steamers, until Bengal's took its place. */
const WELSH_COAL: [number, number][] = [[1880, 620], [1890, 800], [1896, 500], [1900, 160], [1907, 300], [1910, 340]];
const INDIAN_IRON: [number, number][] = [[1880, 150], [1890, 250], [1900, 290], [1910, 620]];

const INDIA = onMap('in', {
  opens: 1880,
  centers: [
    { id: 'calcutta', inward: { iron: [part(INDIAN_IRON, 0.38), 1] }, outward: { coal: [[1880, 0], [1894, 40], [1900, 350], [1906, 700], [1910, 600]] } },
    { id: 'raniganj' }, { id: 'patna' }, { id: 'dacca' }, { id: 'cawnpore' }, { id: 'delhi' }, { id: 'lahore' },
    { id: 'karachi', inward: { coal: [part(WELSH_COAL, 0.12), 1.35], iron: [part(INDIAN_IRON, 0.1), 1] } },
    { id: 'bombay', inward: { coal: [part(WELSH_COAL, 0.62), 1.3], iron: [part(INDIAN_IRON, 0.36), 1] } },
    { id: 'ahmedabad' },
    // Berar and Central Provinces wheat went down the Great Indian Peninsula to Bombay for Europe.
    { id: 'nagpur', outward: { grain: 60 } },
    { id: 'hyderabad' },
    { id: 'madras', inward: { coal: [part(WELSH_COAL, 0.08), 1.35], iron: [part(INDIAN_IRON, 0.1), 1] } },
    { id: 'trichinopoly' },
    { id: 'colombo', inward: { coal: [part([[1880, 100], [1895, 250], [1910, 450]], 1), 1.3] } },
    { id: 'rangoon', inward: { coal: [part(WELSH_COAL, 0.06), 1.35], iron: [part(INDIAN_IRON, 0.06), 1] } },
  ],
  foreign: true,
  paced: true,
  stores: 0.5,
  // Rice from Rangoon and wheat from Karachi. The famines of 1897 and 1900 kept it at home.
  exports: {
    tons: [[1880, 800], [1886, 1350], [1891, 1750], [1896, 1100], [1897, 600], [1899, 1350], [1900.5, 650], [1904, 2100], [1908, 900], [1910, 1750]],
    ports: { rangoon: 0.42, karachi: 0.26, calcutta: 0.16, bombay: 0.12, madras: 0.04 },
  },
  coast: ['calcutta', 'madras', 'trichinopoly', 'colombo', 'bombay', 'karachi', 'rangoon', 'ahmedabad'],
  waters: [{ centers: ['calcutta', 'dacca', 'patna', 'cawnpore'], toll: 1.6 }, { centers: ['karachi', 'lahore'], toll: 2 }],
  // The canals of the Punjab and the delta of the Irrawaddy added more than the famines took.
  farms: [[1880, 1], [1890, 1.12], [1896, 1.1], [1896.9, 0.82], [1898, 1.12], [1899.8, 1.1], [1900.5, 0.82], [1901.8, 1.12], [1907, 1.2], [1908.2, 1.05], [1910, 1.28]],
  railsHere: 0.3,
  // The Barrakur works made a little on and off. Mr. Tata's furnace was lit after this map is done.
  iron: { raniganj: 12, salem: 1, warangal: 1, bellary: 1, jamshedpur: 1 },
  // The wood and the cow dung the country cooked on, and the engines too until the coal came.
  pits: { cawnpore: 30, delhi: 34, lahore: 30, karachi: 5, bombay: 10, ahmedabad: 10, nagpur: 15, hyderabad: 5, madras: 20, trichinopoly: 15, colombo: 6, rangoon: 12, patna: 10, dacca: 10, jubbulpore: 30 },
  interest: [[1880, 0.78], [1890, 0.68], [1898, 0.6], [1905, 0.62], [1910, 0.66]],
  spread: { grain: 0, coal: 0.045, iron: 0.03 },
  fields: [{ id: 'raniganj', name: 'Raniganj', towns: ['raniganj', 'jharia'], strikes: [] }, { id: 'singareni', name: 'Singareni', towns: ['warangal'], strikes: [] }],
  rivers: [
    { name: 'Ganges', towns: ['patna', 'bhagalpur', 'benares', 'allahabad'] },
    { name: 'Jumna', towns: ['delhi', 'agra'] },
    { name: 'Indus', towns: ['sukkur', 'hyderabad-sind'] },
    { name: 'Mahanadi', towns: ['cuttack'] },
    { name: 'Godavari', towns: ['rajahmundry'] },
    { name: 'Tapti', towns: ['surat', 'bhusawal'] },
    { name: 'Brahmaputra', towns: ['gauhati', 'dibrugarh', 'mymensingh'] },
  ],
  // The rains break in June and are over by October.
  floodMonths: [0, 0, 0, 0, 0, 0.015, 0.05, 0.07, 0.05, 0.015, 0, 0],
  exchange: { 'ind-wheat': { good: 'grain', at: 'karachi' }, 'ind-rice': { good: 'grain', at: 'calcutta' } },
});

// ---- China, 1905 to 1930 ----

/** Japanese coal at Shanghai, Hong Kong and Canton. */
const JAPANESE_COAL: [number, number][] = [[1905, 1100], [1913, 1300], [1920, 1100], [1925, 900], [1930, 600]];
const FOREIGN_IRON: [number, number][] = [[1905, 180], [1913, 260], [1918, 120], [1922, 340], [1930, 520]];
/** Rice from Siam and Saigon, and flour from Portland and Shanghai's own mills on foreign wheat. */
const SIAM_RICE: [number, number][] = [[1905, 200], [1910, 420], [1915, 440], [1922, 1000], [1927, 1200], [1930, 1100]];
const siam = (share: number): NonNullable<MarketCenter['inward']>['grain'] => [part(SIAM_RICE, share), 1.05];

const CHINA = onMap('cn', {
  opens: 1905,
  centers: [
    { id: 'tientsin', inward: { iron: [part(FOREIGN_IRON, 0.15), 1], grain: siam(0.12) } },
    { id: 'tangshan', outward: { coal: [[1905, 80], [1913, 250], [1922, 450], [1930, 600]] } },
    { id: 'tsinan' }, { id: 'taiyuan' }, { id: 'kaifeng' }, { id: 'sian' },
    { id: 'shanghai', inward: { coal: [part(JAPANESE_COAL, 0.42), 1.2], iron: [part(FOREIGN_IRON, 0.45), 1], grain: siam(0.25) } },
    { id: 'nanking' }, { id: 'hankow', outward: { iron: [[1905, 12], [1913, 30], [1918, 45], [1925, 20], [1930, 2]] } },
    { id: 'changsha' }, { id: 'foochow', inward: { grain: siam(0.08) } },
    { id: 'canton', inward: { coal: [part(JAPANESE_COAL, 0.58), 1.25], iron: [part(FOREIGN_IRON, 0.2), 1], grain: siam(0.55) } },
    { id: 'chungking' }, { id: 'mukden' },
    { id: 'dairen', inward: { iron: [part(FOREIGN_IRON, 0.2), 1] }, outward: { coal: [[1905, 20], [1910, 150], [1920, 350], [1930, 500]] } },
    { id: 'harbin', outward: { grain: [[1905, 60], [1913, 200], [1920, 40], [1929, 260]] } },
    { id: 'seoul' }, { id: 'taipeh' }, { id: 'hanoi' },
  ],
  foreign: true,
  paced: true,
  stores: 0.5,
  // The soybean of Manchuria, which nobody abroad had asked for before 1908.
  exports: { tons: [[1905, 150], [1909, 500], [1914, 550], [1920, 800], [1929, 1500]], ports: { dairen: 0.86, hankow: 0.14 } },
  coast: ['tientsin', 'tangshan', 'shanghai', 'foochow', 'canton', 'dairen', 'seoul', 'taipeh', 'hanoi'],
  waters: [
    { centers: ['shanghai', 'nanking', 'hankow', 'changsha'] }, { centers: ['hankow', 'chungking'], toll: 2.6 },
    { centers: ['tientsin', 'tsinan', 'nanking'], ice: true, toll: 2 }, { centers: ['kaifeng', 'sian', 'tsinan'], ice: true, toll: 2.4 }, { centers: ['mukden', 'dairen'], ice: true, toll: 2 },
  ],
  farms: [[1905, 1], [1914, 1.12], [1920, 1.2], [1930, 1.4]],
  railsHere: 0.3,
  // Hanyang, and the crucibles of Shansi and Hunan that made more than it did.
  iron: { hankow: 30, tayeh: 6, taiyuan: 22, pingyang: 8, changsha: 12, chungking: 9, chengtu: 5, fatshan: 4, tangshan: 2, anshan: 3, pyongyang: 3, foochow: 2 },
  // The country pits that a village dug, and the reeds and the straw of places with none.
  pits: { sian: 45, kaifeng: 40, tsinan: 50, chungking: 60, chengtu: 40, yunnanfu: 25, changsha: 50, hankow: 40, nanking: 40, canton: 30, foochow: 25, hanoi: 40, kirin: 40, harbin: 40, lanchow: 15, taipeh: 10, seoul: 20, shanghai: 20 },
  // The banks of the Consortium lent at five percent on the salt tax. After Yuan died nobody would.
  interest: [[1905, 0.8], [1911, 0.8], [1914, 0.95], [1917, 1.1], [1922, 1.3], [1930, 1.35]],
  spread: { grain: 0, coal: 0.03, iron: 0.03 },
  // The Kailan strike of October 1922, and the men of the Anyuan pit a month before it.
  fields: [
    { id: 'kailan', name: 'Kailan', towns: ['tangshan'], strikes: [[[1922, 10], [1922, 11]]] },
    { id: 'pingsiang', name: 'Pingsiang', towns: ['pingsiang'], strikes: [[[1922, 9], [1922, 9]]] },
    { id: 'fushun', name: 'Fushun', towns: ['fushun'], strikes: [] },
  ],
  rivers: [
    { name: 'Yangtze', towns: ['hankow', 'kiukiang', 'wuhu', 'nanking', 'chinkiang'], floods: [[1911, 7], [1911, 8], [1926, 8]] },
    { name: 'Hwai', towns: ['pengpu'], floods: [[1906, 8], [1910, 7], [1916, 7], [1921, 8]] },
    { name: 'Yellow River', towns: ['kaifeng', 'chengchow', 'tsinan'], floods: [[1917, 8], [1925, 9], [1926, 8]] },
    { name: 'Pei Ho', towns: ['tientsin', 'paotingfu'], floods: [[1917, 9], [1924, 7]] },
    { name: 'West River', towns: ['canton', 'wuchow'], floods: [[1908, 6], [1914, 6], [1915, 7]] },
    { name: 'Siang', towns: ['changsha', 'hengchow'], floods: [[1906, 5], [1924, 7]] },
  ],
  floodMonths: [0, 0, 0, 0, 0.01, 0.025, 0.06, 0.06, 0.03, 0.005, 0, 0],
  exchange: { 'cn-rice': { good: 'grain', at: 'shanghai' }, 'cn-beans': { good: 'grain', at: 'dairen' } },
});

export const WORLD_MARKETS: Record<string, MarketMap> = {
  'world-south-america': SOUTH_AMERICA, 'world-europe': EUROPE, 'world-russia': RUSSIA, 'world-india': INDIA, 'world-china': CHINA,
};
