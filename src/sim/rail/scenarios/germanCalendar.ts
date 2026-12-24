// The railroad calendar of Germany from 1844: the day each line opened, the
// companies founded after the game begins, and the roads a state took up.
// Opening dates and lengths follow the published lists of the first German
// railroads. Where a line opened in short pieces, the date is the last of them.

const M = 1_000_000;

/** A line of history: the road, from, to, its miles, and the year and month its trains began. */
export type Opening = readonly [road: string, from: string, to: string, miles: number, year: number, month: number];

export const GERMAN_OPENINGS: readonly Opening[] = [
  // Prussia's west.
  ['cologne-minden', 'cologne', 'dusseldorf', 24, 1845, 12],
  ['cologne-minden', 'dusseldorf', 'duisburg', 15, 1846, 2],
  ['cologne-minden', 'duisburg', 'oberhausen', 5, 1847, 5],
  ['cologne-minden', 'oberhausen', 'gelsenkirchen', 10, 1847, 5],
  ['cologne-minden', 'gelsenkirchen', 'dortmund', 19, 1847, 5],
  ['cologne-minden', 'dortmund', 'hamm', 20, 1847, 5],
  ['cologne-minden', 'hamm', 'bielefeld', 42, 1847, 10],
  ['cologne-minden', 'bielefeld', 'minden', 29, 1847, 10],
  ['cologne-minden', 'oberhausen', 'wesel', 18, 1856, 10],
  ['cologne-minden', 'cologne', 'siegen', 62, 1861, 1],
  ['cologne-minden', 'siegen', 'giessen', 47, 1862, 1],
  ['bergisch-markisch', 'elberfeld', 'hagen', 17, 1848, 12],
  ['bergisch-markisch', 'hagen', 'dortmund', 19, 1849, 6],
  ['bergisch-markisch', 'dortmund', 'bochum', 12, 1860, 10],
  ['bergisch-markisch', 'hagen', 'siegen', 66, 1861, 8],
  ['bergisch-markisch', 'bochum', 'essen', 10, 1862, 3],
  ['bergisch-markisch', 'essen', 'duisburg', 13, 1862, 5],
  ['rhenish', 'cologne', 'krefeld', 33, 1856, 1],
  ['rhenish', 'bonn', 'koblenz', 37, 1858, 11],
  ['rhenish', 'koblenz', 'mainz', 57, 1859, 12],
  ['aachen-dusseldorf', 'gladbach', 'krefeld', 13, 1849, 10],
  ['aachen-dusseldorf', 'krefeld', 'duisburg', 12, 1849, 10],
  ['aachen-dusseldorf', 'aachen', 'gladbach', 36, 1853, 1],
  ['aachen-dusseldorf', 'gladbach', 'dusseldorf', 17, 1854, 10],
  ['prussian-western', 'munster', 'hamm', 22, 1848, 5],
  ['prussian-western', 'hamm', 'paderborn', 48, 1850, 10],
  ['prussian-western', 'paderborn', 'kassel', 75, 1853, 7],
  ['prussian-western', 'munster', 'osnabruck', 40, 1856, 6],
  ['prussian-western', 'saarbrucken', 'trier', 54, 1860, 5],
  // Berlin and the center.
  ['berlin-potsdam', 'potsdam', 'brandenburg', 22, 1846, 8],
  ['berlin-potsdam', 'brandenburg', 'magdeburg', 50, 1846, 8],
  ['berlin-hamburg', 'berlin', 'wittenberge', 79, 1846, 10],
  ['berlin-hamburg', 'wittenberge', 'hamburg', 99, 1846, 12],
  ['magdeburg-wittenberge', 'magdeburg', 'stendal', 36, 1849, 7],
  ['magdeburg-wittenberge', 'stendal', 'wittenberge', 31, 1849, 8],
  ['berlin-stettin', 'stettin', 'stargard', 22, 1846, 5],
  ['berlin-stettin', 'stargard', 'koslin', 84, 1859, 6],
  ['berlin-stettin', 'koslin', 'kolberg', 26, 1859, 6],
  ['lower-silesian', 'breslau', 'liegnitz', 41, 1844, 10],
  ['lower-silesian', 'frankfurt-oder', 'guben', 30, 1846, 9],
  ['lower-silesian', 'guben', 'liegnitz', 92, 1846, 9],
  ['lower-silesian', 'liegnitz', 'gorlitz', 56, 1847, 9],
  ['thuringian', 'halle', 'weimar', 53, 1846, 12],
  ['thuringian', 'weimar', 'erfurt', 13, 1847, 4],
  ['thuringian', 'erfurt', 'gotha', 17, 1847, 5],
  ['thuringian', 'gotha', 'eisenach', 18, 1847, 6],
  // Silesia and the East.
  ['upper-silesian', 'oppeln', 'gleiwitz', 46, 1845, 11],
  ['upper-silesian', 'gleiwitz', 'konigshutte', 13, 1846, 10],
  ['upper-silesian', 'konigshutte', 'kattowitz', 4, 1846, 10],
  ['upper-silesian', 'breslau', 'posen', 103, 1856, 10],
  ['wilhelmsbahn', 'oppeln', 'ratibor', 45, 1846, 1],
  ['breslau-freiburg', 'schweidnitz', 'waldenburg', 14, 1853, 3],
  ['breslau-freiburg', 'schweidnitz', 'liegnitz', 36, 1856, 12],
  ['stargard-posen', 'stargard', 'kreuz', 55, 1847, 11],
  ['stargard-posen', 'kreuz', 'posen', 51, 1848, 8],
  ['prussian-eastern', 'kreuz', 'bromberg', 90, 1851, 7],
  ['prussian-eastern', 'bromberg', 'dirschau', 80, 1852, 8],
  ['prussian-eastern', 'dirschau', 'danzig', 20, 1852, 8],
  ['prussian-eastern', 'marienburg', 'elbing', 18, 1852, 10],
  ['prussian-eastern', 'elbing', 'konigsberg', 62, 1853, 8],
  ['prussian-eastern', 'frankfurt-oder', 'kustrin', 19, 1857, 10],
  ['prussian-eastern', 'kustrin', 'landsberg', 27, 1857, 10],
  ['prussian-eastern', 'landsberg', 'kreuz', 40, 1857, 10],
  ['prussian-eastern', 'dirschau', 'marienburg', 11, 1857, 10],
  ['prussian-eastern', 'konigsberg', 'insterburg', 56, 1860, 6],
  ['prussian-eastern', 'insterburg', 'eydtkuhnen', 39, 1860, 8],
  ['prussian-eastern', 'bromberg', 'thorn', 32, 1861, 10],
  ['prussian-eastern', 'insterburg', 'tilsit', 33, 1865, 6],
  // Saxony.
  ['saxon-bavarian', 'leipzig', 'zwickau', 50, 1845, 9],
  ['saxon-bavarian', 'plauen', 'hof', 17, 1848, 11],
  ['saxon-bavarian', 'zwickau', 'plauen', 28, 1851, 7],
  ['saxon-silesian', 'dresden', 'bautzen', 35, 1846, 6],
  ['saxon-silesian', 'bautzen', 'gorlitz', 28, 1847, 9],
  ['chemnitz-riesa', 'riesa', 'chemnitz', 41, 1852, 9],
  ['saxony-state', 'dresden', 'prague', 118, 1851, 4],
  ['saxony-state', 'chemnitz', 'zwickau', 30, 1858, 11],
  ['saxony-state', 'dresden', 'freiberg', 25, 1862, 8],
  // Hanover, Brunswick and the coast.
  ['hanover-state', 'hanover', 'brunswick', 38, 1844, 5],
  ['hanover-state', 'hanover', 'celle', 28, 1845, 10],
  ['hanover-state', 'hanover', 'hildesheim', 22, 1846, 7],
  ['hanover-state', 'celle', 'luneburg', 53, 1847, 5],
  ['hanover-state', 'luneburg', 'harburg', 23, 1847, 5],
  ['hanover-state', 'hanover', 'minden', 40, 1847, 10],
  ['hanover-state', 'hanover', 'bremen', 76, 1847, 12],
  ['hanover-state', 'hanover', 'gottingen', 67, 1854, 7],
  ['hanover-state', 'minden', 'osnabruck', 45, 1855, 11],
  ['hanover-state', 'gottingen', 'kassel', 36, 1856, 5],
  ['hanover-state', 'osnabruck', 'emden', 100, 1856, 6],
  ['hanover-state', 'bremen', 'bremerhaven', 39, 1862, 1],
  ['altona-kiel', 'altona', 'kiel', 66, 1844, 9],
  ['altona-kiel', 'kiel', 'rendsburg', 36, 1845, 9],
  ['altona-kiel', 'rendsburg', 'flensburg', 44, 1854, 10],
  ['altona-kiel', 'altona', 'hamburg', 3, 1865, 7],
  ['mecklenburg', 'wittenberge', 'schwerin', 56, 1847, 5],
  ['mecklenburg', 'schwerin', 'wismar', 20, 1848, 7],
  ['mecklenburg', 'schwerin', 'rostock', 55, 1850, 5],
  ['lubeck-buchen', 'lubeck', 'hamburg', 52, 1851, 10],
  // Hesse, Nassau and the Palatinate.
  ['main-neckar', 'frankfurt', 'darmstadt', 17, 1846, 7],
  ['main-neckar', 'darmstadt', 'heidelberg', 37, 1846, 8],
  ['frankfurt-hanau', 'frankfurt', 'hanau', 11, 1848, 9],
  ['frankfurt-hanau', 'hanau', 'aschaffenburg', 15, 1854, 6],
  ['hesse-northern', 'kassel', 'eisenach', 62, 1849, 9],
  ['main-weser', 'kassel', 'marburg', 65, 1850, 4],
  ['main-weser', 'frankfurt', 'giessen', 41, 1850, 11],
  ['main-weser', 'marburg', 'giessen', 19, 1852, 5],
  ['hessian-ludwig', 'mainz', 'worms', 29, 1853, 8],
  ['hessian-ludwig', 'worms', 'ludwigshafen', 14, 1853, 11],
  ['hessian-ludwig', 'mainz', 'darmstadt', 20, 1858, 8],
  ['hessian-ludwig', 'darmstadt', 'aschaffenburg', 27, 1858, 11],
  ['hessian-ludwig', 'mainz', 'frankfurt', 22, 1863, 1],
  ['nassau-state', 'wiesbaden', 'koblenz', 61, 1864, 6],
  ['palatine-ludwigs', 'ludwigshafen', 'speyer', 14, 1847, 6],
  ['palatine-ludwigs', 'ludwigshafen', 'kaiserslautern', 37, 1848, 12],
  ['palatine-ludwigs', 'kaiserslautern', 'saarbrucken', 41, 1850, 11],
  // Baden, Württemberg and Bavaria.
  ['baden-state', 'karlsruhe', 'baden-baden', 23, 1844, 5],
  ['baden-state', 'baden-baden', 'offenburg', 25, 1844, 6],
  ['baden-state', 'offenburg', 'freiburg', 39, 1845, 8],
  ['baden-state', 'freiburg', 'basel', 38, 1855, 2],
  ['baden-state', 'offenburg', 'strasbourg', 13, 1861, 5],
  ['baden-state', 'karlsruhe', 'pforzheim', 18, 1861, 7],
  ['baden-state', 'basel', 'konstanz', 88, 1863, 6],
  ['wurttemberg-state', 'stuttgart', 'esslingen', 9, 1845, 11],
  ['wurttemberg-state', 'stuttgart', 'heilbronn', 33, 1848, 7],
  ['wurttemberg-state', 'esslingen', 'ulm', 50, 1850, 6],
  ['wurttemberg-state', 'ulm', 'friedrichshafen', 65, 1850, 6],
  ['wurttemberg-state', 'stuttgart', 'karlsruhe', 57, 1853, 10],
  ['wurttemberg-state', 'esslingen', 'reutlingen', 26, 1859, 9],
  ['bavaria-state', 'nuremberg', 'bamberg', 38, 1844, 10],
  ['bavaria-state', 'bamberg', 'hof', 79, 1848, 11],
  ['bavaria-state', 'augsburg', 'nuremberg', 106, 1849, 10],
  ['bavaria-state', 'augsburg', 'kempten', 64, 1852, 4],
  ['bavaria-state', 'bamberg', 'schweinfurt', 35, 1852, 11],
  ['bavaria-state', 'kempten', 'lindau', 55, 1853, 10],
  ['bavaria-state', 'bamberg', 'bayreuth', 47, 1853, 11],
  ['bavaria-state', 'augsburg', 'ulm', 53, 1854, 5],
  ['bavaria-state', 'schweinfurt', 'wurzburg', 27, 1854, 7],
  ['bavaria-state', 'wurzburg', 'aschaffenburg', 55, 1854, 10],
  ['bavaria-state', 'munich', 'rosenheim', 40, 1857, 10],
  ['bavaria-state', 'nuremberg', 'wurzburg', 64, 1865, 7],
  ['bavarian-eastern', 'munich', 'landshut', 45, 1858, 11],
  ['bavarian-eastern', 'landshut', 'regensburg', 44, 1859, 12],
  ['bavarian-eastern', 'regensburg', 'nuremberg', 90, 1859, 12],
  ['bavarian-eastern', 'regensburg', 'passau', 74, 1860, 9],
  // From over the borders.
  ['austrian-state', 'vienna', 'prague', 250, 1845, 8],
  ['austrian-northern', 'vienna', 'ratibor', 190, 1848, 9],
  ['warsaw-vienna', 'warsaw', 'kattowitz', 190, 1848, 4],
  ['french-eastern', 'paris', 'strasbourg', 312, 1852, 8],
  ['french-eastern', 'paris', 'metz', 215, 1852, 7],
  ['french-eastern', 'metz', 'saarbrucken', 48, 1852, 11],
  ['dutch-rhenish', 'amsterdam', 'oberhausen', 110, 1856, 10],
  ['austrian-state', 'vienna', 'rosenheim', 240, 1860, 8],
  ['austrian-state', 'vienna', 'passau', 185, 1861, 9],
  ['warsaw-vienna', 'warsaw', 'thorn', 140, 1862, 12],
  // Between the war with Austria and the Empire.
  ['bergisch-markisch', 'hagen', 'hamm', 30, 1866, 1],
  ['bergisch-markisch', 'elberfeld', 'cologne', 27, 1868, 4],
  ['rhenish', 'krefeld', 'essen', 24, 1866, 9],
  ['rhenish', 'cologne', 'trier', 112, 1871, 7],
  ['cologne-minden', 'gelsenkirchen', 'munster', 43, 1870, 1],
  ['cologne-minden', 'munster', 'osnabruck', 31, 1871, 9],
  ['magdeburg-leipzig', 'halle', 'nordhausen', 60, 1866, 7],
  ['magdeburg-leipzig', 'nordhausen', 'gottingen', 54, 1867, 8],
  ['magdeburg-halberstadt', 'berlin', 'stendal', 65, 1871, 7],
  ['magdeburg-halberstadt', 'stendal', 'hanover', 93, 1871, 11],
  ['berlin-gorlitz', 'berlin', 'cottbus', 71, 1866, 9],
  ['berlin-gorlitz', 'cottbus', 'gorlitz', 58, 1867, 12],
  ['prussian-eastern', 'berlin', 'kustrin', 51, 1867, 10],
  ['berlin-stettin', 'koslin', 'stolp', 42, 1869, 7],
  ['berlin-stettin', 'stolp', 'danzig', 82, 1870, 9],
  ['right-oder', 'breslau', 'beuthen', 110, 1868, 11],
  ['nordhausen-erfurt', 'erfurt', 'nordhausen', 44, 1869, 8],
  ['markisch-posen', 'frankfurt-oder', 'posen', 108, 1870, 6],
  ['halle-sorau', 'guben', 'cottbus', 24, 1871, 9],
  ['oldenburg-state', 'bremen', 'oldenburg', 28, 1867, 7],
  ['mecklenburg', 'lubeck', 'wismar', 40, 1870, 7],
  ['saxony-state', 'freiberg', 'chemnitz', 26, 1869, 3],
  ['main-weser', 'hanau', 'fulda', 50, 1866, 12],
  ['main-weser', 'fulda', 'eisenach', 45, 1868, 10],
  ['hessian-ludwig', 'darmstadt', 'worms', 27, 1869, 4],
  ['baden-state', 'heidelberg', 'wurzburg', 99, 1866, 11],
  ['baden-state', 'mannheim', 'karlsruhe', 38, 1870, 8],
  ['bavaria-state', 'munich', 'ingolstadt', 50, 1867, 11],
  // Lines of the fifties and sixties off the main road of the story.
  ['thuringian', 'halle', 'gera', 55, 1859, 3],
  ['berlin-stettin', 'stettin', 'stralsund', 104, 1863, 11],
  ['bavarian-eastern', 'regensburg', 'bayreuth', 93, 1863, 12],
  ['wurttemberg-state', 'heilbronn', 'wurzburg', 75, 1869, 9],
  ['bavaria-state', 'ingolstadt', 'nuremberg', 63, 1870, 4],
  // The founders' years, and what was finished after them.
  ['breslau-freiburg', 'liegnitz', 'glogau', 38, 1871, 10],
  ['magdeburg-leipzig', 'nordhausen', 'kassel', 68, 1872, 3],
  ['saxony-state', 'leipzig', 'chemnitz', 51, 1872, 4],
  ['upper-silesian', 'posen', 'bromberg', 94, 1872, 5],
  ['halle-sorau', 'halle', 'cottbus', 104, 1872, 6],
  ['berlin-potsdam', 'magdeburg', 'brunswick', 54, 1872, 9],
  ['cologne-minden', 'hamburg', 'harburg', 7, 1872, 12],
  ['hanover-altenbeken', 'hanover', 'paderborn', 78, 1872, 12],
  ['prussian-eastern', 'insterburg', 'allenstein', 88, 1872, 12],
  ['bergisch-markisch', 'hagen', 'kassel', 118, 1873, 1],
  ['bavaria-state', 'munich', 'kempten', 80, 1873, 5],
  ['magdeburg-halberstadt', 'stendal', 'bremen', 125, 1873, 5],
  ['cologne-minden', 'osnabruck', 'bremen', 76, 1873, 8],
  ['prussian-eastern', 'kreuz', 'dirschau', 134, 1873, 8],
  ['prussian-eastern', 'thorn', 'allenstein', 106, 1873, 8],
  ['thuringian', 'leipzig', 'gera', 44, 1873, 10],
  ['baden-state', 'offenburg', 'konstanz', 111, 1873, 11],
  ['cologne-minden', 'bremen', 'harburg', 64, 1874, 6],
  ['bavaria-state', 'ingolstadt', 'regensburg', 46, 1874, 6],
  ['berlin-anhalt', 'dessau', 'magdeburg', 37, 1874, 7],
  ['rhenish', 'essen', 'bochum', 10, 1874, 10],
  ['rhenish', 'bochum', 'dortmund', 12, 1874, 11],
  ['rhenish', 'cologne', 'dusseldorf', 25, 1874, 11],
  ['rhenish', 'dusseldorf', 'duisburg', 16, 1874, 11],
  ['berlin-hamburg', 'wittenberge', 'luneburg', 73, 1874, 12],
  ['breslau-freiburg', 'glogau', 'kustrin', 98, 1875, 5],
  ['hanover-altenbeken', 'minden', 'hildesheim', 60, 1875, 6],
  ['berlin-dresden', 'berlin', 'dresden', 108, 1875, 6],
  ['wurttemberg-state', 'stuttgart', 'nuremberg', 122, 1875, 6],
  ['main-weser', 'fulda', 'gottingen', 84, 1876, 5],
  ['oldenburg-state', 'oldenburg', 'osnabruck', 70, 1876, 11],
  ['breslau-freiburg', 'kustrin', 'stettin', 65, 1877, 5],
  ['bavaria-state', 'nuremberg', 'bayreuth', 58, 1877, 7],
  ['berlin-northern', 'berlin', 'stralsund', 138, 1878, 1],
  ['prussian-western', 'trier', 'metz', 62, 1878, 5],
  // The state builds, whoever owns what it joins.
  ['prussian-western', 'koblenz', 'trier', 69, 1879, 5],
  ['main-weser', 'berlin', 'nordhausen', 147, 1879, 5],
  ['prussian-eastern', 'posen', 'koslin', 158, 1879, 5],
  ['rhenish', 'duisburg', 'oldenburg', 148, 1879, 7],
  ['rhenish', 'dusseldorf', 'elberfeld', 17, 1879, 9],
  ['rhenish', 'elberfeld', 'dortmund', 30, 1879, 9],
  ['hessian-ludwig', 'frankfurt', 'mannheim', 50, 1879, 11],
  ['prussian-eastern', 'bromberg', 'graudenz', 48, 1879, 11],
  ['main-weser', 'nordhausen', 'marburg', 118, 1880, 5],
  ['baden-state', 'karlsruhe', 'heilbronn', 45, 1880, 8],
  ['altona-kiel', 'kiel', 'flensburg', 50, 1881, 12],
  ['hessian-ludwig', 'hanau', 'heilbronn', 88, 1882, 5],
  ['prussian-eastern', 'thorn', 'graudenz', 38, 1882, 11],
  ['prussian-eastern', 'graudenz', 'marienburg', 46, 1883, 8],
  ['prussian-eastern', 'allenstein', 'elbing', 60, 1883, 11],
  ['thuringian', 'erfurt', 'schweinfurt', 98, 1884, 8],
  ['prussian-eastern', 'allenstein', 'konigsberg', 68, 1884, 11],
  ['thuringian', 'gera', 'bamberg', 112, 1885, 10],
  ['wurttemberg-state', 'stuttgart', 'offenburg', 104, 1886, 11],
  ['upper-silesian', 'oppeln', 'neisse', 32, 1887, 10],
  ['berlin-northern', 'stralsund', 'rostock', 45, 1889, 6],
  ['prussian-eastern', 'konigsberg', 'tilsit', 73, 1891, 8],
  ['baden-state', 'karlsruhe', 'strasbourg', 52, 1895, 5],
  ['wurttemberg-state', 'friedrichshafen', 'lindau', 14, 1899, 10],
  ['baden-state', 'konstanz', 'friedrichshafen', 48, 1901, 10],
];

/** A company founded after the game begins, on its date. */
export interface GermanFounding {
  id: string;
  name: string;
  short: string;
  at: readonly [number, number];
  stock: number;
  control: string;
  insiders: number;
  blurb: string;
  news: string;
  /** A state's own road. */
  crown?: string;
}

export const GERMAN_FOUNDINGS: readonly GermanFounding[] = [
  {
    id: 'hesse-northern', name: 'Elector Frederick William Northern Railway', short: 'Hesse Northern', at: [1844, 10], stock: 8 * M, control: 'Kassel bankers', insiders: 0.15,
    blurb: 'A long name for a road from Kassel to the Thuringian line at Gerstungen. Its shares are a favorite toy of the Berlin and Frankfurt exchanges.',
    news: 'The Elector of Hesse grants a concession for a railroad from Kassel to the Thuringian line, and lends it his name.',
  },
  {
    id: 'frankfurt-hanau', name: 'Frankfurt and Hanau Railway', short: 'Frankfurt & Hanau', at: [1844, 12], stock: 1.2 * M, control: 'A Hanau board', insiders: 0.15,
    blurb: 'Eleven miles up the Main from Frankfurt, across a border.',
    news: 'The goldsmiths of Hanau get a concession for a railroad to Frankfurt, eleven miles and one border away.',
  },
  {
    id: 'magdeburg-wittenberge', name: 'Magdeburg and Wittenberge Railway', short: 'Magdeburg-Wittenberge', at: [1845, 7], stock: 4.5 * M, control: 'The merchants of Magdeburg', insiders: 0.15,
    blurb: 'Magdeburg to the Hamburg road at Wittenberge, with a great timber bridge over the Elbe at the end of it.',
    news: 'Magdeburg founds a fourth railroad, down the Elbe to meet the Hamburg line at Wittenberge.',
  },
  {
    id: 'hessian-ludwig', name: 'Hessian Ludwig Railway', short: 'Hessian Ludwig', at: [1845, 8], stock: 5 * M, control: 'The merchants of Mainz', insiders: 0.18,
    blurb: 'Mainz\'s own road, up the left bank of the Rhine to Worms and the Palatinate.',
    news: 'The Grand Duke of Hesse licenses the Hessian Ludwig Railway, which the merchants of Mainz mean to build up the Rhine to Worms.',
  },
  {
    id: 'mecklenburg', name: 'Mecklenburg Railway', short: 'Mecklenburg', at: [1846, 3], stock: 4.5 * M, control: 'The Grand Duke and the Estates of Mecklenburg', insiders: 0.3,
    blurb: 'From the Berlin and Hamburg to Schwerin, Wismar and Rostock, through estates whose owners would sooner it did not.',
    news: 'Mecklenburg gets a railroad company. The Grand Duke and the Estates take a third of the stock, since few others will.',
  },
  {
    id: 'aachen-dusseldorf', name: 'Aachen, Düsseldorf and Ruhrort Railway', short: 'Aachen-Düsseldorf', at: [1846, 8], stock: 6 * M, control: 'The spinners of Gladbach and Krefeld', insiders: 0.15,
    blurb: 'Two companies under one management, joining Aachen, Gladbach and Krefeld to the Rhine at Düsseldorf and Duisburg, where the cars cross by ferry.',
    news: 'The silk and cotton towns left of the Rhine found a railroad from Aachen to Gladbach, Krefeld and the river.',
  },
  {
    id: 'lubeck-buchen', name: 'Lübeck and Büchen Railway', short: 'Lübeck-Büchen', at: [1850, 2], stock: 2.5 * M, control: 'The Senate of Lübeck', insiders: 0.3,
    blurb: 'Lübeck asked Denmark for a railroad for ten years. The Danes, who hold the land around it, have given in at last.',
    news: 'Denmark lets Lübeck have its railroad. The Senate and the merchants of the old Hanse city subscribe for a line to Büchen and Hamburg.',
  },
  {
    id: 'bavarian-eastern', name: 'Royal Privileged Bavarian Eastern Railway', short: 'Bavarian Eastern', at: [1856, 4], stock: 14 * M, control: 'The Prince of Thurn and Taxis, Cramer-Klett and Maffei', insiders: 0.3,
    blurb: 'Bavaria has run out of money for the east of the kingdom and let a private company in. The Prince of Thurn and Taxis, two engine builders and the Munich bankers hold it, and Denis is to build it.',
    news: 'Bavaria gives up building everything itself. A company of princes, bankers and engine builders gets the concession for the east of the kingdom, with four and a half percent guaranteed.',
  },
  {
    id: 'berlin-gorlitz', name: 'Berlin and Görlitz Railway', short: 'Berlin-Görlitz', at: [1864, 5], stock: 11 * M, control: 'Bethel Henry Strousberg', insiders: 0.3,
    blurb: 'The first of Dr. Strousberg\'s own railroads. He pays his contractors in its shares, and is his own contractor.',
    news: 'A company forms to build from Berlin by Cottbus to Görlitz. A Dr. Strousberg, lately of London, will do the work and take the shares in payment.',
  },
  {
    id: 'right-oder', name: 'Right Bank of the Oder Railway', short: 'Right Oder', at: [1865, 8], stock: 10 * M, control: 'The magnates of Upper Silesia', insiders: 0.3,
    blurb: 'Coal owners who think the Upper Silesian charges them too much are building their own line to Breslau, on the other side of the river.',
    news: 'The mine owners of Upper Silesia, tired of the Upper Silesian\'s rates, found a second railroad to Breslau on the right bank of the Oder.',
  },
  {
    id: 'oldenburg-state', name: 'Grand Ducal Oldenburg State Railways', short: 'Oldenburg State', at: [1865, 10], stock: 1.5 * M, control: 'The Grand Duchy of Oldenburg', insiders: 1, crown: 'Oldenburg',
    blurb: 'Oldenburg sold Prussia a harbor on the Jade, and had a railroad promised for it.',
    news: 'Oldenburg, which has never had a mile of railroad, sets up a state railway to build to Bremen and to Prussia\'s new naval harbor on the Jade.',
  },
  {
    id: 'nordhausen-erfurt', name: 'Nordhausen and Erfurt Railway', short: 'Nordhausen-Erfurt', at: [1867, 9], stock: 2.6 * M, control: 'A Nordhausen board', insiders: 0.2,
    blurb: 'The distillers of Nordhausen want a line south to the Thuringian towns that drink what they make.',
    news: 'Nordhausen founds a railroad to Erfurt, to take its corn brandy south.',
  },
  {
    id: 'markisch-posen', name: 'Märkisch-Posen Railway', short: 'Märkisch-Posen', at: [1867, 11], stock: 11 * M, control: 'Berlin contractors', insiders: 0.3,
    blurb: 'From Frankfurt on the Oder straight to Posen, built by a contractor who is paid in its shares.',
    news: 'Berlin contractors get the concession for a railroad from Frankfurt on the Oder to Posen. They will pay themselves in its stock.',
  },
  {
    id: 'halle-sorau', name: 'Halle, Sorau and Guben Railway', short: 'Halle-Sorau', at: [1868, 7], stock: 13 * M, control: 'Bethel Henry Strousberg', insiders: 0.35,
    blurb: 'Dr. Strousberg\'s line across the sand of Lusatia. The papers call him the railroad king, and wonder who holds the paper.',
    news: 'Dr. Strousberg has another concession, from Halle across Lusatia to Guben. He is building five railroads at once now, and an ironworks to roll the rails for them.',
  },
  {
    id: 'hanover-altenbeken', name: 'Hanover and Altenbeken Railway', short: 'Hanover-Altenbeken', at: [1868, 11], stock: 8 * M, control: 'Bethel Henry Strousberg', insiders: 0.35,
    blurb: 'Dr. Strousberg\'s road from Hanover through the Weser hills toward the Ruhr. He built it for its own shares, and sold them.',
    news: 'Dr. Strousberg gets the concession for a railroad from Hanover by Hameln to Altenbeken, and will take the whole of his pay in its shares.',
  },
  {
    id: 'berlin-northern', name: 'Berlin Northern Railway', short: 'Berlin Northern', at: [1870, 9], stock: 7.5 * M, control: 'Prince Putbus and a Berlin contractor', insiders: 0.3,
    blurb: 'Berlin to Stralsund through Mecklenburg, on a prince\'s name and a contractor\'s estimate.',
    news: 'Prince Putbus, who owns the island of Rügen, lends his name to a Northern Railway from Berlin to Stralsund. A contractor will build it for a round sum, most of it in shares.',
  },
  {
    id: 'berlin-dresden', name: 'Berlin and Dresden Railway', short: 'Berlin-Dresden', at: [1872, 6], stock: 10.5 * M, control: 'Berlin bankers', insiders: 0.25,
    blurb: 'Seven miles shorter than the old way from Berlin to Dresden, and founded in the summer when that was reason enough.',
    news: 'Berlin bankers float a Berlin and Dresden Railway to run beside the two there are already. It will be seven miles shorter, and the shares are taken in a day.',
  },
];

/** One company taken up by another, on its date, where neither is yours. */
export interface GermanMerger {
  buyer: string;
  target: string;
  at: readonly [number, number];
}

export const GERMAN_MERGERS: readonly GermanMerger[] = [
  { buyer: 'rhenish', target: 'bonn-cologne', at: [1857, 1] },
  { buyer: 'bergisch-markisch', target: 'dusseldorf-elberfeld', at: [1857, 1] },
  { buyer: 'bergisch-markisch', target: 'aachen-dusseldorf', at: [1866, 1] },
  { buyer: 'bergisch-markisch', target: 'hesse-northern', at: [1868, 4] },
  { buyer: 'magdeburg-halberstadt', target: 'magdeburg-leipzig', at: [1876, 3] },
];

/** A road a government took up, on its date, and what it paid for a share. */
export interface StateBuy {
  railroad: string;
  at: readonly [number, number];
  crown: string;
  /** Percent of par, or null for what the market said and a twentieth over. */
  price: number | null;
  control: string;
  text: string;
}

export const GERMAN_STATE_BUYS: readonly StateBuy[] = [
  {
    railroad: 'saxon-bavarian', at: [1847, 4], crown: 'Saxony', price: 80, control: 'The Kingdom of Saxony',
    text: 'The Saxon-Bavarian has spent its capital and has two valleys still to cross. The Kingdom of Saxony takes over the railroad and pays its shareholders in state bonds at eighty.',
  },
  {
    railroad: 'chemnitz-riesa', at: [1850, 12], crown: 'Saxony', price: 40, control: 'The Kingdom of Saxony',
    text: 'The Chemnitz and Riesa is out of money within sight of Chemnitz. Saxony takes over the works, and the shareholders get forty for a hundred.',
  },
  {
    railroad: 'saxon-silesian', at: [1851, 1], crown: 'Saxony', price: 92, control: 'The Kingdom of Saxony',
    text: 'Saxony buys the Saxon-Silesian Railway. The kingdom now runs every line in Dresden but the one to Leipzig.',
  },
  {
    railroad: 'lower-silesian', at: [1852, 1], crown: 'Prussia', price: 100, control: 'The Kingdom of Prussia',
    text: 'August von der Heydt, the minister of commerce, buys the Lower Silesian-Märkisch for the Prussian state. He has run it for two years already, over the shareholders\' heads, on the ground that it could not pay its interest.',
  },
  {
    railroad: 'bavarian-eastern', at: [1875, 5], crown: 'Bavaria', price: 117, control: 'The Kingdom of Bavaria',
    text: 'Bavaria buys the Eastern Railway, and gives a four percent bond of four hundred marks for every share. Munich says it is good housekeeping. Berlin understands that a railroad which belongs to the King of Bavaria cannot be sold to the Empire.',
  },
  {
    railroad: 'berlin-northern', at: [1875, 12], crown: 'Prussia', price: 15, control: 'The Kingdom of Prussia',
    text: 'The Berlin Northern winds itself up with its line half dug. Prussia buys the embankments for a trifle and will finish them itself. The prince\'s name fetched a good deal more than the railroad did.',
  },
  {
    railroad: 'leipzig-dresden', at: [1876, 7], crown: 'Saxony', price: null, control: 'The Kingdom of Saxony',
    text: 'Saxony buys the Leipzig and Dresden, the oldest long railroad in Germany, while the Reichstag\'s lobbies are still talking of imperial railroads. There will be none in Saxony to take.',
  },
  {
    railroad: 'mecklenburg', at: [1890, 2], crown: 'Mecklenburg', price: null, control: 'The Grand Duchy of Mecklenburg-Schwerin',
    text: 'The Grand Duke of Mecklenburg-Schwerin takes his railroad back. His father sold it to a company in 1873, when everybody was buying railroads, and it has done very well out of the arrangement since.',
  },
  {
    railroad: 'hessian-ludwig', at: [1897, 4], crown: 'Hesse-Darmstadt', price: null, control: 'Prussia and the Grand Duchy of Hesse',
    text: 'Prussia and Hesse buy the Hessian Ludwig Railway together, and will run their lines as one. The Grand Duke is to have a fixed part of the profits. Mainz, whose merchants began it, hears of it from the newspapers.',
  },
  {
    railroad: 'palatine-ludwigs', at: [1909, 1], crown: 'Bavaria', price: null, control: 'The Kingdom of Bavaria',
    text: 'Bavaria buys the Palatine Railways, the largest private system it had left. They have carried Saar coal to the Rhine at a profit for sixty years.',
  },
];
