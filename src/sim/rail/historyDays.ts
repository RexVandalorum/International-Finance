// The day of the month on which history's best recorded events fell. An event
// with a day here happens on it. The rest are known only to the month, or
// fell on its first day, and settle with the month's end. Where the news text
// tells of more than one day, the day is the last it speaks of.
const DAYS: Record<string, number> = {
  // The Pacific, the trunk lines and the South.
  'pacific-railway-act': 2, appomattox: 9, 'eads-bridge': 4, 'thurman-act': 7,
  overend: 10, 'erie-war': 11, 'golden-spike': 10, 'black-friday': 24, 'chicago-fire': 10,
  'tariff-cut': 6, 'credit-mobilier': 4, 'panic-1873': 20, 'tariff-restored': 3, 'great-strike': 23, resumption: 2,
  // The Railway Mania.
  'bank-charter-act': 19, 'railway-act': 9, 'gauge-commission': 9, 'deposit-day': 30,
  'corn-laws': 30, 'gauge-act': 18, 'panic-1847': 25, chartists: 10,
  // New York.
  'erie-gauge-war': 7, 'schuyler-frauds': 5, 'suspension-bridge': 18, 'ohio-life': 24, 'suspension-1857': 14,
  secession: 20, sumter: 15, 'specie-1861': 30, greenbacks: 25, 'pacific-act': 2, 'draft-riots': 16,
  'panic-1864': 18, 'albany-bridge': 22, 'ny-central-1853/appomattox': 15,
  // Indiana.
  'in-black-tariff': 30, 'in-texas-war': 13, 'in-walker-tariff': 30, 'in-union-depot': 28, 'in-panic-1857': 24,
  'in-lincoln': 7, 'in-war': 15, 'in-morgan': 13, 'in-peace': 15, 'in-spike': 10, 'in-black-friday': 24,
  // Germany.
  'de-ban': 24, 'de-weavers': 6, 'de-royal-bank': 5, 'de-union': 10, 'de-hunger': 23, 'de-united-diet': 8, 'de-paris': 24, 'de-march': 18,
  'de-ministry': 29, 'de-paulskirche': 18, 'de-von-der-heydt': 5, 'de-crown-refused': 3, 'de-baden-rising': 23, 'de-east-voted': 7, 'de-olmutz': 29,
  'de-mines': 12, 'de-darmstadt': 2, 'de-crimea': 28, 'de-hamburg': 23, 'de-regency': 7, 'de-villafranca': 11,
  'de-french-treaty': 29, 'de-bismarck': 30, 'de-danish-war': 2, 'de-duppel': 18, 'de-gastein': 14,
  'de-loan-notes': 18, 'de-koniggratz': 5, 'de-indemnity': 3, 'de-reichstag': 12, 'de-luxembourg': 1, 'de-zollparlament': 27, 'de-trade-code': 21, 'de-deutsche-bank': 10,
  'de-company-law': 11, 'de-ems': 16, 'de-sedan': 3, 'de-empire': 19, 'de-reichstag-1871': 3, 'de-french-gold': 27, 'de-gold-mark': 4,
  'de-new-measures': 2, 'de-rents': 26, 'de-three-emperors': 7, 'de-cannon-line': 18, 'de-lasker': 8, 'de-vienna-crash': 10, 'de-may-laws': 14, 'de-reich-railway-office': 27,
  'de-last-payment': 16, 'de-krach': 9, 'de-surcharge': 12, 'de-railway-bill': 9, 'de-mark-only': 2, 'de-reich-railways': 27, 'de-reich-railways-law': 5, 'de-iron-duties': 2,
  'de-maybach': 30, 'de-assassins': 3, 'de-socialist-law': 20,
  'de-rumors': 21, 'de-electric-train': 31, 'de-tariff': 14, 'de-alliance': 18, 'de-secession': 30, 'de-cathedral': 16, 'de-lichterfelde': 17, 'de-reichstag-1881': 29, 'de-message': 18,
  'de-bontoux': 31, 'de-stadtbahn': 8, 'de-gotthard': 2, 'de-sickness': 16, 'de-niederwald': 29, 'de-freeminded': 6, 'de-luderitz': 25, 'de-reichstag-1884': 30, 'de-congo': 16,
  'de-rye-duty': 23, 'de-benz': 4, 'de-war-scare': 15, 'de-reichstag-1887': 23, 'de-canal': 4, 'de-lombard': 11, 'de-william-dies': 10, 'de-frederick-dies': 16, 'de-frankfurt-station': 19,
  'de-anatolia': 6, 'de-miners': 15, 'de-old-age': 23,
  'de-reichstag-1890': 21, 'de-pilot': 20, 'de-baring': 16, 'de-thielen': 23, 'de-income-tax': 25, 'de-lauffen': 26, 'de-caprivi': 19, 'de-cholera': 24,
  'de-reichstag-1893': 16, 'de-northern-pacific': 16, 'de-russian-treaty': 17, 'de-hohenlohe': 29, 'de-kiel-canal': 21, 'de-kruger': 3, 'de-exchange-act': 22,
  'de-unions': 7, 'de-kiautschou': 16, 'de-navy': 28, 'de-bismarck-dies': 31, 'de-orient': 19, 'de-henrichenburg': 12, 'de-boxer': 28, 'de-bulow': 18,
  'de-leipziger-bank': 26, 'de-hochbahn': 18, 'de-fritz-krupp': 23, 'de-bulow-tariff': 15, 'de-reichstag-1903': 17, 'de-zossen': 28, 'de-hibernia': 28,
  'de-ruhr-strike': 17, 'de-kopenick': 18, 'de-hamburg-station': 6, 'de-reichstag-1907': 26, 'de-crisis-1907': 9, 'de-young-turks': 25, 'de-echterdingen': 6,
  'de-daily-telegraph': 11, 'de-ferry': 7, 'de-bethmann': 15, 'de-bitterfeld': 19, 'de-agadir': 2, 'de-september-1911': 11, 'de-reichstag-1912': 13, 'de-ruhr-1912': 12,
  'de-balkan': 14, 'de-jubilee': 16, 'de-leipzig-monument': 18, 'de-zabern': 5, 'de-baghdad-agreement': 16, 'de-sarajevo': 29, 'de-july': 28,
  // Britain after the Mania.
  'gb-paris': 28, 'gb-chartists': 10, 'gb-stephenson-dies': 12, 'gb-prance': 20, 'gb-navigation': 26, 'gb-high-level': 28, 'gb-britannia': 18, 'gb-abandonment': 14, 'gb-crimea': 28, 'gb-cardwell': 10,
  'gb-gold-robbery': 16, 'gb-limited': 14, 'gb-peace-1856': 30, 'gb-panic-1857': 12, 'gb-brunel-dies': 15, 'gb-cobden': 23, 'gb-clayton': 25, 'gb-metropolitan': 10, 'gb-staplehurst': 9,
  'gb-overend': 11, 'gb-companies-act': 20, 'gb-abergele': 20, 'gb-suez': 17, 'gb-telegraphs': 5, 'gb-french-war': 19, 'gb-bank-holiday': 7, 'gb-commission': 21, 'gb-shipton': 24,
  'gb-jubilee-darlington': 27, 'gb-turks': 6, 'gb-abbots-ripton': 21, 'gb-city-of-glasgow': 2, 'gb-tay-bridge': 28, 'gb-great-snow': 18, 'gb-cheap-trains': 20, 'gb-unemployed': 8,
  'gb-armagh': 12, 'gb-forth-bridge': 4, 'gb-baring': 15, 'gb-last-broad': 23, 'gb-rates-frozen': 25, 'gb-race-1895': 23, 'gb-motor-cars': 14, 'gb-diamond-jubilee': 22, 'gb-boer-war': 11,
  'gb-queen-dies': 22, 'gb-taff-vale': 22, 'gb-truro': 9, 'gb-trade-disputes': 21, 'gb-1907': 7, 'gb-budget': 29, 'gb-king-dies': 20, 'gb-strike-1911': 19, 'gb-nur': 29,
  'gb-sarajevo': 28, 'gb-crisis-1914': 31, 'gb-war': 5,
  // The country at large, in a sandbox.
  'us-specie-circular': 11, 'us-panic-1837': 10, 'us-suspension-1839': 9, 'us-tariff-1842': 30, 'us-mexican-war': 13,
  'us-walker-tariff': 30, 'us-panic-1857': 24, 'us-secession': 20, 'us-civil-war': 15, 'us-greenbacks': 25,
  'us-pacific-act': 2, 'us-peace': 9, 'us-golden-spike': 10, 'us-black-friday': 24, 'us-panic-1873': 20,
  'us-great-strike': 23, 'us-resumption': 2, 'us-panic-1884': 14, 'us-interstate-commerce': 4, 'us-sherman-act': 2,
  'us-baring': 15, 'us-panic-1893': 5, 'us-pullman-strike': 26, 'us-sound-money': 4, 'us-spanish-war': 25,
  'us-northern-pacific-corner': 9, 'us-hepburn-act': 29, 'us-panic-1907': 22, 'us-federal-reserve': 23,
  'us-great-war': 4, 'us-enters-war': 6, 'us-railroad-administration': 26, 'us-crash-1929': 29,
};

export const historyDay = (scenario: string, id: string): number | undefined => DAYS[`${scenario}/${id}`] ?? DAYS[id];
