import { housesHere } from './bankHouses';
import { bishopsgate, may1884, shaken } from './housePanics';
import { PLAYER } from './control';
import { federal, passed } from './federal';
import type { RailGameState, RailNews } from './railGame';

// The country's history from Jackson's war on the Bank to the end of the
// Second World War, for a sandbox whose calendar runs wherever you set it. The panics, wars, tariffs
// and laws that touched every railroad, whatever map it ran on. Where a map's
// own history tells the same story in its own words, the map's version is
// the one that runs: `covers` names those.

export interface NationalEvent {
  id: string;
  year: number;
  month: number;
  /** Events of the maps' own histories that tell the same story. */
  covers?: string[];
  run: (state: RailGameState, news: RailNews[]) => void;
}

function trend(s: RailGameState, economy: number, market: number, months: number): void {
  s.trend = { economy, market, months };
}

/** A panic: shares fall, trade falls off, the banks lend nothing, and the roads cut wages. */
function panic(s: RailGameState, depth: number, months: number): void {
  s.market *= 1 - 0.3 * depth;
  s.economy = Math.max(0.72, s.economy - 0.08 * depth);
  s.creditCrunch = Math.max(s.creditCrunch, Math.round(18 * depth));
  trend(s, 1 - 0.2 * depth, 1 - 0.2 * depth, months);
  if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
  for (const c of Object.values(s.companies)) if (c.controller !== PLAYER) c.wages = 'cut';
}

export const NATIONAL_TIMELINE: NationalEvent[] = [
  {
    id: 'us-deposits', year: 1833, month: 10,
    run: (s, news) => {
      s.creditCrunch = Math.max(s.creditCrunch, 6);
      s.market *= 0.95;
      news.push({ kind: 'politics', text: 'President Jackson orders the government\'s deposits taken out of the Bank of the United States and put in banks friendly to his party. Mr. Biddle answers by calling in the Bank\'s loans, and money is tight from Boston to New Orleans.' });
    },
  },
  {
    id: 'us-specie-circular', year: 1836, month: 7,
    run: (s, news) => {
      if (s.cycle) s.cycle.strain = Math.min(1, s.cycle.strain + 0.2);
      news.push({ kind: 'politics', text: 'The Specie Circular. The land offices will take nothing but gold and silver for public land. Gold drains west out of the Eastern banks, and the land boom stops dead.' });
    },
  },
  {
    id: 'us-panic-1837', year: 1837, month: 5,
    run: (s, news) => {
      panic(s, 0.9, 48);
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. The New York banks stop paying specie, and the rest follow within the week. Cotton has collapsed, the land speculators are ruined, and half the canal and railroad companies in the country cannot pay their contractors.' });
    },
  },
  {
    id: 'us-suspension-1839', year: 1839, month: 10,
    covers: ['in-hard-times'],
    run: (s, news) => {
      s.market *= 0.9;
      s.creditCrunch = Math.max(s.creditCrunch, 10);
      s.tariff = 'reduced';
      trend(s, 0.9, 0.88, 30);
      news.push({ pop: 'panic', kind: 'event', text: 'The Bank of the United States, now chartered by Pennsylvania, suspends payment, and the banks of the South and West go with it. The hard times are back, and the states that borrowed for canals and railroads begin to talk of not paying.' });
    },
  },
  {
    id: 'us-tariff-1842', year: 1842, month: 8, covers: ['in-black-tariff'],
    run: (s, news) => {
      s.tariff = 'war';
      news.push({ kind: 'politics', text: 'The Whig tariff of 1842 doubles the duty on iron. The ironmasters of Pennsylvania cheer, and every road that buys its rails in Wales pays the difference.' });
    },
  },
  {
    id: 'us-recovery-1844', year: 1844, month: 3, covers: ['in-recovery'],
    run: (s, news) => {
      trend(s, 1.04, 1.08, 18);
      news.push({ kind: 'event', text: 'Times are mending. The banks have resumed, cotton and pork are up, and Eastern and English money is looking for something to buy again.' });
    },
  },
  {
    id: 'us-mexican-war', year: 1846, month: 5, covers: ['in-texas-war'],
    run: (s, news) => {
      trend(s, 1.03, 1.02, 12);
      news.push({ kind: 'event', text: 'War with Mexico. Congress votes the men and the money, and the army wants mules, flour and salt pork from every landing on the Ohio and the Mississippi.' });
    },
  },
  {
    id: 'us-walker-tariff', year: 1846, month: 7, covers: ['in-walker-tariff'],
    run: (s, news) => {
      s.tariff = 'reduced';
      news.push({ kind: 'politics', text: 'The Walker tariff cuts the duty on iron. English rails come in cheap, and the cost of a new road falls.' });
    },
  },
  {
    id: 'us-irish-famine', year: 1846, month: 12, covers: ['in-famine-grain'],
    run: (s, news) => {
      trend(s, 1.06, 1.06, 14);
      news.push({ kind: 'event', text: 'The potato has failed in Ireland and England has repealed the Corn Laws. Wheat is wanted in Liverpool at any price, and every road that reaches a grain country is busy.' });
    },
  },
  {
    id: 'us-gold-1849', year: 1849, month: 1, covers: ['in-gold'],
    run: (s, news) => {
      trend(s, 1.05, 1.1, 24);
      news.push({ kind: 'event', text: 'Gold in California. The President confirms it to Congress, the coin comes east by the steamer-load, money is easy, and a railroad charter is worth more than a farm.' });
    },
  },
  {
    id: 'us-crimea', year: 1855, month: 4, covers: ['in-crimean-wheat'],
    run: (s, news) => {
      trend(s, 1.04, 1.04, 14);
      news.push({ kind: 'event', text: 'War in the Crimea has closed the Black Sea, and Europe buys American wheat instead. Grain prices at the lake ports are the highest anyone remembers.' });
    },
  },
  {
    id: 'us-panic-1857', year: 1857, month: 8, covers: ['ohio-life', 'in-panic-1857'],
    run: (s, news) => {
      panic(s, 0.75, 30);
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. The New York office of the Ohio Life Insurance and Trust Company fails, its cashier having lent everything on railroad paper. Western roads that were selling bonds last month cannot sell them at any price, and the banks suspend by October.' });
    },
  },
  {
    id: 'us-secession', year: 1860, month: 12, covers: ['secession', 'in-lincoln'],
    run: (s, news) => {
      s.market *= 0.9;
      news.push({ kind: 'politics', text: 'South Carolina leaves the Union, and the cotton states are expected to follow. Southern debts to Northern merchants go unpaid, and shares fall on every exchange.' });
    },
  },
  {
    id: 'us-civil-war', year: 1861, month: 4, covers: ['sumter', 'in-war'],
    run: (s, news) => {
      s.market *= 0.9;
      s.tariff = 'war';
      trend(s, 1.05, 1.05, 36);
      news.push({ kind: 'event', text: 'Fort Sumter is fired on, and the President calls for seventy-five thousand volunteers. The Mississippi is closed to Northern trade. The war will move men and supplies by rail as no war has before, and the government will pay for the carriage.' });
    },
  },
  {
    id: 'us-greenbacks', year: 1862, month: 2, covers: ['greenbacks', 'in-greenbacks'],
    run: (s, news) => {
      trend(s, 1.05, 1.1, 30);
      news.push({ kind: 'politics', text: 'Congress makes the Treasury\'s notes legal tender. Greenbacks pay every debt, gold goes to a premium, and prices and railroad shares climb together.' });
    },
  },
  {
    id: 'us-pacific-act', year: 1862, month: 7, covers: ['pacific-act'],
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The Pacific Railway Act. Congress charters the Union Pacific and the Central Pacific to build to California, with bonds and land for every mile.' });
    },
  },
  {
    id: 'us-peace', year: 1865, month: 4, covers: ['appomattox', 'in-peace'],
    run: (s, news) => {
      s.market *= 1.05;
      news.push({ kind: 'event', text: 'Lee surrenders at Appomattox. The war is over, and a million men are coming home looking for work. The war contracts end, and the roads must find their freight in peace.' });
    },
  },
  {
    id: 'us-golden-spike', year: 1869, month: 5, covers: ['golden-spike', 'in-spike'],
    run: (s, news) => {
      s.market *= 1.03;
      news.push({ kind: 'event', text: 'The last spike is driven at Promontory Summit, and the telegraph clicks "Done." The continent is crossed by rail, and every road east of the Missouri hopes for a share of the through traffic.' });
    },
  },
  {
    id: 'us-black-friday', year: 1869, month: 9, covers: ['black-friday', 'in-black-friday'],
    run: (s, news) => {
      s.market *= 0.93;
      news.push({ kind: 'event', text: 'Black Friday. A ring has tried to corner the gold market, the Treasury sells four millions to break it, and gold falls from 160 to 133 in a quarter of an hour. Brokers fail all over Wall Street.' });
    },
  },
  {
    id: 'us-panic-1873', year: 1873, month: 9, covers: ['panic-1873'],
    run: (s, news) => {
      panic(s, 1, 60);
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. Jay Cooke and Company closes its doors over the Northern Pacific\'s bonds, and the Stock Exchange shuts for ten days. Banks call their loans, and the bond market is closed to all but the strongest roads.' });
    },
  },
  {
    id: 'us-great-strike', year: 1877, month: 7, covers: ['great-strike'],
    run: (s, news) => {
      for (const c of Object.values(s.companies)) if (c.wages === 'cut') c.strike = Math.max(c.strike ?? 0, 2);
      news.push({ kind: 'event', text: 'The Great Railroad Strike. It starts at Martinsburg on the Baltimore and Ohio over another wage cut and spreads to Pittsburgh, Buffalo and Chicago. Every line that cut wages is stopped.' });
    },
  },
  {
    id: 'us-resumption', year: 1879, month: 1, covers: ['resumption'],
    run: (s, news) => {
      s.creditCrunch = 0;
      trend(s, 1.07, 1.12, 18);
      news.push({ kind: 'event', text: 'The Treasury resumes paying gold for greenbacks. The depression is over, and money comes back to railroad shares.' });
    },
  },
  {
    id: 'us-panic-1884', year: 1884, month: 5,
    run: (s, news) => {
      if (housesHere(s)) return may1884(s, news);
      panic(s, 0.5, 18);
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. Grant and Ward, the firm of the General\'s son, fails with its partner Ward a swindler, and the Marine Bank goes with it. The president of the Metropolitan Bank flees, and railroad shares are thrown over by the thousand.' });
    },
  },
  {
    id: 'us-interstate-commerce', year: 1887, month: 2,
    run: (s, news) => {
      // Congress may have passed it already, on its own motion or yours.
      if (passed(s, 'interstate')) return;
      const f = federal(s);
      f.passed.push('interstate');
      f.bills = f.bills.filter((b) => b.id !== 'interstate');
      for (const c of Object.values(s.companies)) if (c.controller !== PLAYER) c.rateIndex = Math.min(c.rateIndex, 1.1);
      // A regional pool has deposits to give back, and closes its own books at the month's end.
      s.pools = s.pools.filter((p) => p.assoc);
      news.push({ kind: 'politics', text: 'The Interstate Commerce Act. Rates must be reasonable and published, the long haul may not be charged less than the short, and pooling is forbidden. Every pool in the country is dissolved.' });
    },
  },
  {
    id: 'us-sherman-act', year: 1890, month: 7,
    run: (s, news) => {
      s.market *= 0.97;
      news.push({ kind: 'politics', text: 'The Sherman Antitrust Act. Every contract or combination in restraint of trade is a crime. Nobody yet knows what it forbids, and the lawyers of every great road are reading it.' });
    },
  },
  {
    id: 'us-baring', year: 1890, month: 11,
    run: (s, news) => {
      if (housesHere(s)) return bishopsgate(s, news);
      s.market *= 0.9;
      s.creditCrunch = Math.max(s.creditCrunch, 6);
      news.push({ kind: 'event', text: 'Baring Brothers of London is found to be ruined by Argentine loans, and the Bank of England must save it. London sells American railroad shares to raise money, and call money in New York touches 186 percent.' });
    },
  },
  {
    id: 'us-panic-1893', year: 1893, month: 5,
    run: (s, news) => {
      if (housesHere(s)) shaken(s, 0.2, news);
      panic(s, 1, 54);
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. The Philadelphia and Reading has failed, and now the National Cordage Company. Gold runs out of the Treasury, banks fail by the hundred, and a quarter of the country\'s railroad mileage will be in receivership before it is over.' });
    },
  },
  {
    id: 'us-pullman-strike', year: 1894, month: 6,
    run: (s, news) => {
      for (const c of Object.values(s.companies)) if (c.wages === 'cut' || c.controller !== PLAYER) c.strike = Math.max(c.strike ?? 0, 1);
      news.push({ kind: 'event', text: 'The Pullman strike. The American Railway Union will not handle Pullman cars, and traffic stops on every line west of Chicago until the government sends troops and the courts jail Mr. Debs.' });
    },
  },
  {
    id: 'us-sound-money', year: 1896, month: 11,
    run: (s, news) => {
      trend(s, 1.05, 1.1, 24);
      news.push({ kind: 'politics', text: 'Mr. McKinley beats Mr. Bryan, and the gold standard is safe. Money comes out of hiding, and the reorganized roads find buyers for their new bonds.' });
    },
  },
  {
    id: 'us-spanish-war', year: 1898, month: 4,
    run: (s, news) => {
      s.market *= 0.95;
      trend(s, 1.04, 1.06, 12);
      news.push({ kind: 'event', text: 'War with Spain over Cuba. Troop trains run day and night to Tampa, and the market, after a fright, decides that a short war is good for business.' });
    },
  },
  {
    id: 'us-northern-pacific-corner', year: 1901, month: 5,
    run: (s, news) => {
      s.market *= 0.9;
      news.push({ kind: 'event', text: 'The Northern Pacific corner. Two great interests have bought more shares than exist, and the shorts must pay a thousand dollars a share. The rest of the market is sold to pay for it.' });
    },
  },
  {
    id: 'us-hepburn-act', year: 1906, month: 6,
    run: (s, news) => {
      for (const c of Object.values(s.companies)) c.rateIndex = Math.min(c.rateIndex, 1.05);
      news.push({ kind: 'politics', text: 'The Hepburn Act gives the Interstate Commerce Commission the power to set maximum rates. The free pass is abolished, and the roads must keep their books as the Commission says.' });
    },
  },
  {
    id: 'us-panic-1907', year: 1907, month: 10,
    run: (s, news) => {
      if (housesHere(s)) shaken(s, 0.18, news);
      panic(s, 0.8, 18);
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. A corner in copper fails, the Knickerbocker Trust closes its doors, and call money touches a hundred percent. Mr. Morgan locks the bankers in his library until they find the money to stop it.' });
    },
  },
  {
    id: 'us-federal-reserve', year: 1913, month: 12,
    run: (s, news) => {
      s.creditCrunch = 0;
      news.push({ kind: 'politics', text: 'The Federal Reserve Act. A central bank again, after eighty years, with notes that can stretch to meet a panic.' });
    },
  },
  {
    id: 'us-great-war', year: 1914, month: 8,
    run: (s, news) => {
      s.market *= 0.85;
      s.creditCrunch = Math.max(s.creditCrunch, 4);
      trend(s, 1.08, 1.05, 30);
      news.push({ kind: 'event', text: 'War in Europe. The Stock Exchange closes for four months so that Europe cannot sell its American shares all at once. When it opens, the Allies are buying everything America can make and ship.' });
    },
  },
  {
    id: 'us-enters-war', year: 1917, month: 4,
    run: (s, news) => {
      trend(s, 1.05, 0.95, 18);
      news.push({ kind: 'event', text: 'The United States declares war on Germany. Freight jams every yard from Pittsburgh to the Atlantic ports, and the government\'s orders come first.' });
    },
  },
  {
    id: 'us-railroad-administration', year: 1917, month: 12,
    run: (s, news) => {
      s.market *= 0.95;
      news.push({ kind: 'politics', text: 'The President takes possession of the railroads. The United States Railroad Administration will run them as one system for the war, pay the owners a rental, and raise wages as it sees fit.' });
    },
  },
  {
    id: 'us-transportation-act', year: 1920, month: 3,
    run: (s, news) => {
      trend(s, 0.9, 0.92, 18);
      news.push({ kind: 'politics', text: 'The Transportation Act returns the roads to their owners, worn and with wages higher than their rates. The Commission may now set minimum rates too, and plan consolidations. Business falls off sharply.' });
    },
  },
  {
    id: 'us-crash-1929', year: 1929, month: 10,
    run: (s, news) => {
      panic(s, 1, 60);
      news.push({ pop: 'panic', kind: 'event', text: 'The Crash. Shares fall day after day on volume the ticker cannot keep up with, and the bankers\' pool cannot hold them. Fortunes made on margin are gone by the end of the month.' });
    },
  },
  {
    id: 'us-bank-failures-1930', year: 1930, month: 12,
    run: (s, news) => {
      s.creditCrunch = Math.max(s.creditCrunch, 10);
      s.economy = Math.max(0.72, s.economy - 0.04);
      trend(s, 0.9, 0.9, 24);
      news.push({ kind: 'event', text: 'The Bank of United States closes its doors in New York, with four hundred thousand depositors. Banks fail across the farm states by the hundred, and those still open lend to nobody.' });
    },
  },
  {
    id: 'us-gold-1931', year: 1931, month: 9,
    run: (s, news) => {
      s.market *= 0.85;
      s.creditCrunch = Math.max(s.creditCrunch, 8);
      news.push({ kind: 'event', text: 'Britain goes off gold. Europe sells American bonds to raise dollars, railroad bonds among the first, and the Federal Reserve raises its rate to hold the gold in.' });
    },
  },
  {
    id: 'us-rfc-1932', year: 1932, month: 2,
    run: (s, news) => {
      s.creditCrunch = Math.max(0, s.creditCrunch - 4);
      news.push({ kind: 'politics', text: 'Congress sets up the Reconstruction Finance Corporation to lend to banks and railroads that cannot borrow anywhere else. The roads in receivership line up for its money, and the papers ask who it is really for.' });
    },
  },
  {
    id: 'us-bank-holiday', year: 1933, month: 3,
    run: (s, news) => {
      s.creditCrunch = Math.max(s.creditCrunch, 3);
      trend(s, 1.04, 1.12, 24);
      news.push({ pop: 'panic', kind: 'event', text: 'The new President closes every bank in the country for a week. When they open again the people put their money back in, and shares have their best month in memory.' });
    },
  },
  {
    id: 'us-emergency-railroad-act', year: 1933, month: 6,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The Emergency Railroad Transportation Act. A federal coordinator, Joseph Eastman, is to stop waste between the roads, and railroad holding companies come under the Commission. The same month the Securities Act makes every new issue tell the truth in a prospectus.' });
    },
  },
  {
    id: 'us-securities-exchange-act', year: 1934, month: 6,
    run: (s, news) => {
      s.market *= 0.97;
      news.push({ kind: 'politics', text: 'The Securities Exchange Act. A commission in Washington now polices the Exchange. Pools, wash sales and painted tape are crimes, and the Federal Reserve sets how much a broker may lend on margin.' });
    },
  },
  {
    id: 'us-holding-company-act', year: 1935, month: 8,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The Public Utility Holding Company Act breaks up the pyramids of holding companies, and the Motor Carrier Act puts the trucks under the Commission at last. The roads say it is ten years too late.' });
    },
  },
  {
    id: 'us-recession-1937', year: 1937, month: 10,
    run: (s, news) => {
      panic(s, 0.6, 18);
      news.push({ pop: 'panic', kind: 'event', text: 'The bottom falls out again. Shares lose a third between August and October, steel mills run at a fifth of capacity, and the roads lay off the men they took on in the recovery.' });
    },
  },
  {
    id: 'us-transportation-act-1940', year: 1940, month: 9,
    run: (s, news) => {
      trend(s, 1.05, 1.03, 18);
      news.push({ kind: 'politics', text: 'The Transportation Act of 1940 puts the barge lines under the Commission with the trucks and the railroads, and drops the plan to merge every road into a few great systems. Defense orders fill the freight yards.' });
    },
  },
  {
    id: 'us-pearl-harbor', year: 1941, month: 12,
    run: (s, news) => {
      s.market *= 0.9;
      trend(s, 1.12, 1, 44);
      news.push({ kind: 'event', text: 'The Japanese attack Pearl Harbor, and the country is at war. The government leaves the roads in their owners\' hands this time. The Office of Defense Transportation tells them what to carry, and the submarines off the coast send the oil trade onto the rails.' });
    },
  },
  {
    id: 'us-price-control-1942', year: 1942, month: 4,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The Office of Price Administration freezes prices at their March level, and the excess profits tax takes most of what the roads earn above their prewar best. The papers count the troop trains.' });
    },
  },
  {
    id: 'us-war-ends', year: 1945, month: 8,
    run: (s, news) => {
      trend(s, 0.94, 1.04, 18);
      news.push({ kind: 'event', text: 'The war is over. The roads have carried more than ever before, on engines and cars worn out by it, and the airlines and the truckers are waiting for the men coming home.' });
    },
  },
];
