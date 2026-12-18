import { PLAYER } from './control';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// New York, 1853 to 1869: the Erie gauge war, the Schuyler frauds, the panic
// of 1857, secession and the war, greenbacks, and Vanderbilt's winter
// blockade at East Albany. The consolidations themselves are kept with the
// scenario (consolidation.ts); these are the events around them.

const NYC = 'ny-central-1853';

/** A historical event, fired once in its month. */
export interface NewYorkEvent {
  scenario: string;
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

/** Push business conditions toward a level for some months. */
function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

export const NEW_YORK_TIMELINE: NewYorkEvent[] = [
  {
    scenario: NYC, id: 'canal-enlargement', year: 1853, month: 2,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The legislature votes nine millions more to enlarge the Erie Canal. The canal men want the railroads made to pay tolls on their freight again, as they did until 1851, and the railroad men want the canal men drowned in it.' });
    },
  },
  {
    scenario: NYC, id: 'erie-gauge-war', year: 1853, month: 12,
    run: (s, news) => {
      const ene = s.companies['erie-northeast'];
      if (ene) ene.price = Math.max(2, Math.round(ene.price * 0.85 * 8) / 8);
      news.push({ kind: 'event', text: 'The Erie gauge war. The railroad means to relay its track to the Ohio gauge so trains can run through from Buffalo to Cleveland, and the town of Erie, which lives by the change of cars, turns out with picks and crowbars. The mayor leads the crowd that tears up the rails and burns the bridges, and the papers call it the Peanut War, after what the stranded passengers buy while they wait.' });
    },
  },
  {
    scenario: NYC, id: 'erie-gauge-settled', year: 1854, month: 2,
    run: (s, news) => {
      const ene = s.companies['erie-northeast'];
      if (!ene || worldOf(s).network.railroads.get('erie-northeast')?.gauge !== 'broad' || ene.controller === PLAYER) return;
      s.gauges = { ...s.gauges, 'erie-northeast': 'standard' };
      news.push({ kind: 'event', text: 'The Erie and North East is relaid to the standard gauge under guard, and through cars run from Buffalo to Cleveland. The town of Erie sues, and the legislature at Harrisburg threatens to take away the company\'s charter.' });
    },
  },
  {
    scenario: NYC, id: 'schuyler-frauds', year: 1854, month: 7,
    run: (s, news) => {
      const nh = s.companies['new-haven'];
      if (nh && worldOf(s).network.railroads.get('new-haven')?.name === 'New York and New Haven Railroad') {
        nh.shares += 19_500;
        nh.price = Math.max(2, Math.round(nh.price * 0.6 * 8) / 8);
      }
      s.market *= 0.93;
      s.creditCrunch = Math.max(s.creditCrunch, 3);
      news.push({ pop: 'panic', kind: 'event', text: 'The Schuyler frauds. The New Haven\'s own president, keeping its transfer book, has issued nearly two millions of its stock to himself and borrowed on it all over Wall Street. The courts will have to say which shares are good. The same week the Harlem\'s secretary is found to have done the same thing on a smaller scale. Every railroad share in New York is suspect, and the banks call their loans.' });
    },
  },
  {
    scenario: NYC, id: 'parker-vein', year: 1854, month: 10,
    run: (s, news) => {
      s.market *= 0.93;
      trend(s, 0.97, 0.94, 8);
      news.push({ kind: 'event', text: 'The Parker Vein Coal Company is found to have sold far more stock than it had any right to, and its directors cannot find the coal. Money is tight all autumn, and costly money stops half the new railroad schemes in the state.' });
    },
  },
  {
    scenario: NYC, id: 'suspension-bridge', year: 1855, month: 3,
    run: (s, news) => {
      trend(s, 1.04, 1.04, 12);
      news.push({ kind: 'event', text: 'The first train crosses Roebling\'s suspension bridge over the Niagara gorge. The Great Western of Canada now hands its traffic from Detroit and the West to the roads at Niagara Falls, and the grain trade from the war in the Crimea keeps every car busy.' });
    },
  },
  {
    scenario: NYC, id: 'boom-1856', year: 1856, month: 3,
    run: (s, news) => {
      trend(s, 1.05, 1.08, 14);
      news.push({ kind: 'event', text: 'Wheat is two dollars a bushel at New York, the western roads are building into Iowa and Wisconsin on land-grant bonds, and money is easy. Every railroad share is up, and the bears are said to be broke.' });
    },
  },
  {
    scenario: NYC, id: 'ohio-life', year: 1857, month: 8,
    run: (s, news) => {
      s.market *= 0.75;
      s.economy = Math.max(0.78, s.economy - 0.07);
      s.creditCrunch = 14;
      trend(s, 0.86, 0.85, 20);
      if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. The New York office of the Ohio Life Insurance and Trust Company stops payment. Its cashier has lent the whole of its capital on railroad bonds. The Illinois Central, the Michigan Central and the Erie cannot pay their floating debts. The ship Central America goes down off Hatteras with a year\'s gold from California, and western land is unsaleable at any price.' });
    },
  },
  {
    scenario: NYC, id: 'suspension-1857', year: 1857, month: 10,
    run: (s, news) => {
      s.market *= 0.92;
      news.push({ kind: 'event', text: 'The New York banks suspend specie payments, all but the Chemical. Eighteen of them stop in a single day, and there are crowds in Wall Street from morning to night. Thirty thousand men are out of work in the city by winter.' });
    },
  },
  {
    scenario: NYC, id: 'trunk-convention', year: 1858, month: 4,
    run: (s, news) => {
      trend(s, 0.97, 1.0, 10);
      news.push({ kind: 'event', text: 'The presidents of the Central, the Erie, the Pennsylvania and the Baltimore and Ohio meet in New York and agree on through rates to the West. It is the first trunk line pool, and it holds for nearly a month.' });
    },
  },
  {
    scenario: NYC, id: 'secession', year: 1860, month: 12,
    run: (s, news) => {
      s.market *= 0.85;
      s.economy = Math.max(0.85, s.economy - 0.04);
      trend(s, 0.92, 0.9, 6);
      news.push({ pop: 'panic', kind: 'event', text: 'South Carolina secedes from the Union. Southern merchants will not pay their New York debts, the banks stop discounting, and stocks have their worst week since 1857.' });
    },
  },
  {
    scenario: NYC, id: 'sumter', year: 1861, month: 4,
    run: (s, news) => {
      s.market *= 0.9;
      trend(s, 0.95, 0.95, 8);
      news.push({ kind: 'event', text: 'Fort Sumter is fired on. The President calls for seventy-five thousand volunteers, and the New York regiments go down the Hudson River Railroad to the war.' });
    },
  },
  {
    scenario: NYC, id: 'specie-1861', year: 1861, month: 12,
    run: (s, news) => {
      s.creditCrunch = Math.max(s.creditCrunch, 3);
      news.push({ kind: 'event', text: 'The banks suspend specie payments again, and gold goes to a premium. The Treasury cannot pay the army.' });
    },
  },
  {
    scenario: NYC, id: 'greenbacks', year: 1862, month: 2,
    run: (s, news) => {
      trend(s, 1.08, 1.12, 30);
      news.push({ kind: 'event', text: 'The Legal Tender Act. The Government will pay its way in greenbacks, paper money that no one has to redeem in gold. Prices rise, the roads carry soldiers, supplies and the western grain that can no longer go down the Mississippi, and railroad shares go up and up.' });
    },
  },
  {
    scenario: NYC, id: 'pacific-act', year: 1862, month: 7,
    run: (_s, news) => {
      news.push({ kind: 'politics', text: 'The President signs the Pacific Railway Act. A Union Pacific is to build west from the Missouri and a Central Pacific east from Sacramento, with government bonds and twenty sections of land for every mile.' });
    },
  },
  {
    scenario: NYC, id: 'draft-riots', year: 1863, month: 7,
    run: (s, news) => {
      s.market *= 0.96;
      news.push({ kind: 'event', text: 'Draft riots in New York. For four days mobs burn the draft office, an orphan asylum and whole blocks of the East Side, and tear up the Harlem\'s rails on Fourth Avenue. Troops come straight from Gettysburg to put them down.' });
    },
  },
  {
    scenario: NYC, id: 'panic-1864', year: 1864, month: 4,
    run: (s, news) => {
      s.market *= 0.85;
      news.push({ pop: 'panic', kind: 'event', text: 'The stock panic of April. Anthony Morse, who has been buying everything on margin for a year, fails, and the Street falls with him. Mr. Chase sells gold to break the speculators in the Gold Room, and the bulls are carried out.' });
    },
  },
  {
    scenario: NYC, id: 'appomattox', year: 1865, month: 4,
    run: (s, news) => {
      s.market *= 0.92;
      trend(s, 0.96, 0.95, 8);
      news.push({ kind: 'event', text: 'Lee surrenders at Appomattox, and five days later the President is shot at Ford\'s Theatre. The war contracts stop, gold falls, and the war fortunes of the Street go with it.' });
    },
  },
  {
    scenario: NYC, id: 'albany-bridge', year: 1866, month: 2,
    run: (_s, news) => {
      news.push({ kind: 'event', text: 'The first railroad bridge across the Hudson opens at Albany. The ferries are done, and the Central\'s cars and the Hudson River\'s may run through, when their owners let them.' });
    },
  },
  {
    scenario: NYC, id: 'winter-blockade', year: 1867, month: 1,
    run: (s, news) => {
      const hr = s.companies['hudson-river'];
      const nyc = s.companies['utica-schenectady'];
      if (!hr || !nyc || hr.controller !== 'vanderbilt' || nyc.controller === 'vanderbilt') return;
      nyc.price = Math.max(2, Math.round(nyc.price * 0.85 * 8) / 8);
      news.push({ kind: 'event', text: 'Vanderbilt stops his Hudson River trains at East Albany, two miles short of the bridge, and will not take the Central\'s passengers or freight. Travelers walk across the ice with their bags in a snowstorm, and the Central\'s freight piles up at Albany with the river frozen. Central shares fall every day of the blockade.' });
    },
  },
];

/** Events of the trunk line wars that New York sees too. */
export const SHARED_WITH_NEW_YORK = ['overend', 'erie-war', 'golden-spike', 'black-friday'];
