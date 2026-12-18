import { INDIANA, reckoning } from './indiana';
import type { RailGameState, RailNews } from './railGame';

// The history of Railroad Fever: Indiana from the hard times after 1837 to
// the golden spike, with the state's ruin, the plank-road years, the boom of
// the early fifties, the wildcat banks, the panic of 1857 and the war.

interface IndianaEvent {
  scenario: string;
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

const at = (id: string, year: number, month: number, run: IndianaEvent['run']): IndianaEvent => ({ scenario: INDIANA, id, year, month, run });

export const INDIANA_TIMELINE: IndianaEvent[] = [
  at('in-hard-times', 1840, 2, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 10);
    s.tariff = 'reduced';
    trend(s, 0.92, 0.88, 24);
    news.push({ kind: 'event', text: 'Hard times. The banks of Philadelphia have stopped paying specie a second time, cotton is down by half, and the state of Indiana owes thirteen millions for canals, roads and railroads that are not half finished. The Mammoth Internal Improvement Act of 1836 promised a work through every county, and the work has stopped in all of them.' });
  }),
  at('in-harrison', 1840, 11, (_s, news) => {
    news.push({ kind: 'politics', text: 'Log cabins and hard cider. General Harrison of Tippecanoe is elected President, and Indiana goes Whig with him. The Whigs promise a national bank and roads and canals at the general expense. In April he is dead of a cold caught at his inauguration.' });
  }),
  at('in-default', 1841, 7, (s, news) => {
    s.market *= 0.9;
    s.creditCrunch = Math.max(s.creditCrunch, 12);
    if (!s.defaulted?.includes('Indiana')) (s.defaulted ??= []).push('Indiana');
    news.push({ pop: 'panic', kind: 'event', text: 'Indiana cannot pay the interest on her bonds. The state defaults, and the London houses that bought them strike every Western name off their books. The legislature hands the unfinished works to anyone who will take them on, the Madison road to a company, the canal to the bondholders. No one in Europe will lend to a Hoosier for ten years.' });
  }),
  at('in-black-tariff', 1842, 8, (s, news) => {
    s.tariff = 'war';
    news.push({ kind: 'politics', text: 'The Whig tariff of 1842 doubles the duty on iron. Pennsylvania cheers, and every railroad in the West that must buy its rails in Wales pays the difference.' });
  }),
  at('in-canal-lafayette', 1843, 7, (_s, news) => {
    news.push({ kind: 'event', text: 'The Wabash and Erie Canal is open from Toledo to Lafayette. Wheat that went down the Wabash to New Orleans now goes north to the lake by boat, and the towns of the upper Wabash expect to be cities.' });
  }),
  at('in-recovery', 1844, 3, (s, news) => {
    trend(s, 1.04, 1.08, 18);
    news.push({ kind: 'event', text: 'Times are mending. Pork is up at Cincinnati, the banks have resumed, and Eastern money is looking West again for something to buy.' });
  }),
  at('in-texas-war', 1846, 5, (s, news) => {
    trend(s, 1.03, 1.02, 12);
    news.push({ kind: 'event', text: 'War with Mexico. Five Indiana regiments go south, and the army wants mules, salt pork and flour from every landing on the Ohio.' });
  }),
  at('in-walker-tariff', 1846, 7, (s, news) => {
    s.tariff = 'reduced';
    news.push({ kind: 'politics', text: 'The Walker tariff cuts the duty on iron. English rails come in cheap, and the cost of a new road falls.' });
  }),
  at('in-famine-grain', 1846, 12, (s, news) => {
    trend(s, 1.06, 1.06, 14);
    news.push({ kind: 'event', text: 'The potato has failed in Ireland and the Corn Laws are gone in England. Wheat is wanted in Liverpool at any price, and the Wabash farmer who could not sell his crop for the cost of hauling it can now sell all he has.' });
  }),
  at('in-butler-bill', 1847, 1, (s, news) => {
    s.market *= 1.05;
    news.push({ kind: 'politics', text: 'The Butler Bill. Indiana settles with her bondholders, who take half the debt in canal lands and tolls and the rest in new bonds. The state\'s name is good again, or good enough, and the railroad charters pour out of the legislature at forty a session.' });
  }),
  at('in-madison-boom', 1848, 6, (_s, news) => {
    news.push({ kind: 'event', text: 'Madison is the largest town in Indiana and the Madison road is paying twelve percent. Every county seat that has no railroad means to have one by next year.' });
  }),
  at('in-gold', 1849, 3, (s, news) => {
    trend(s, 1.05, 1.1, 24);
    news.push({ kind: 'event', text: 'Gold in California. The coin comes east by the steamer-load and prices rise. Money is easy, and a railroad charter is worth more than a farm.' });
  }),
  at('in-constitution', 1851, 11, (s, news) => {
    if ((s.aidActs?.Indiana ?? 0) > 0) news.push({ kind: 'politics', text: 'The state railroad aid act falls with the old constitution. The towns may still vote bonds under it, but the state will pay no more.' });
    news.push({ kind: 'politics', text: 'Indiana\'s new constitution takes effect. The state may never again go into debt for internal improvements, and the counties and towns may not lend their credit to a corporation except by vote. The days of the county railroad bond are numbered.' });
  }),
  at('in-free-banking', 1852, 5, (s, news) => {
    trend(s, 1.06, 1.12, 24);
    news.push({ kind: 'politics', text: 'The Free Banking Act. Any man who deposits state bonds with the auditor may open a bank and issue notes against them. Banks open in villages that have no other building of brick, in places a stranger cannot find, and some of them are a room over a tavern with a sign on the door. They are wildcat banks.' });
  }),
  at('in-union-depot', 1853, 9, (_s, news) => {
    news.push({ kind: 'event', text: 'The Union Depot opens at Indianapolis, the first in the country to take the trains of every road under one roof. Seven railroads meet there, and the capital is becoming the Railroad City.' });
  }),
  at('in-wildcat-crash', 1854, 10, (s, news) => {
    s.market *= 0.88;
    s.economy = Math.max(0.85, s.economy - 0.03);
    s.creditCrunch = Math.max(s.creditCrunch, 8);
    trend(s, 0.95, 0.9, 12);
    news.push({ pop: 'panic', kind: 'event', text: 'The wildcat banks go down. The state bonds behind their notes have fallen, the auditor calls for more, and fifty-one banks fail in a season. Their notes pass at forty cents on the dollar, and then not at all. The railroads that took their pay in wildcat paper count their losses.' });
  }),
  at('in-crimean-wheat', 1855, 4, (s, news) => {
    trend(s, 1.04, 1.04, 14);
    news.push({ kind: 'event', text: 'War in the Crimea has closed the Black Sea, and Europe buys American wheat instead. Prices at Chicago and Toledo are the highest anyone remembers.' });
  }),
  at('in-panic-1857', 1857, 8, (s, news) => {
    s.market *= 0.72;
    s.economy = Math.max(0.78, s.economy - 0.08);
    s.creditCrunch = 18;
    trend(s, 0.85, 0.82, 26);
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    news.push({ pop: 'panic', kind: 'event', text: 'Panic. The Ohio Life Insurance and Trust Company of Cincinnati has closed its doors, its money lent out on railroad bonds and gone. The New York banks stop paying specie within the month. Wheat cannot be sold, Western railroad bonds cannot be sold at any price, and the roads that are still building will not finish.' });
    reckoning(s, 24, 0.12, news);
  }),
  at('in-receiverships', 1858, 6, (_s, news) => {
    news.push({ kind: 'finance', text: 'The courts at Indianapolis have more railroads in their keeping than the railroads have engines running. Bondholders in New York and Amsterdam send agents west to see what they own, a road bed, some rusting strap iron, and a debt.' });
  }),
  at('in-lincoln', 1860, 11, (s, news) => {
    s.market *= 0.93;
    news.push({ kind: 'politics', text: 'Mr. Lincoln, raised in Spencer County, is elected President. South Carolina says she will leave the Union, and Southern debts to Northern merchants go unpaid.' });
  }),
  at('in-war', 1861, 4, (s, news) => {
    s.market *= 0.88;
    s.tariff = 'war';
    s.creditCrunch = Math.max(s.creditCrunch, 6);
    trend(s, 0.94, 0.92, 10);
    news.push({ pop: 'panic', kind: 'event', text: 'Sumter is fired on. The Mississippi is closed below Cairo, and the river trade of the Ohio towns stops dead. The Morrill tariff doubles the duty on iron. Governor Morton raises regiments faster than Washington can arm them.' });
  }),
  at('in-greenbacks', 1862, 3, (s, news) => {
    trend(s, 1.08, 1.12, 30);
    news.push({ kind: 'event', text: 'Greenbacks. The Treasury pays its bills in paper, and prices rise. The army moves men and stores by the trainload, the river trade has gone to the railroads that run east, and the roads that went bankrupt in 1858 are paying dividends.' });
  }),
  at('in-morgan', 1863, 7, (s, news) => {
    const hit = Object.values(s.companies).filter((c) => c.treasury > 0).length;
    for (const c of Object.values(s.companies)) c.treasury -= 5_000;
    news.push({ pop: 'panic', kind: 'event', text: `Morgan's raiders cross the Ohio at Brandenburg and ride across southern Indiana, burning bridges and depots at Salem, Vernon and Versailles, and tearing up the Ohio and Mississippi at Dillsboro. The railroads count the cost${hit ? ', some five thousand dollars apiece' : ''}.` });
  }),
  at('in-peace', 1865, 4, (s, news) => {
    s.market *= 0.94;
    trend(s, 0.98, 1.0, 12);
    news.push({ kind: 'event', text: 'Lee has surrendered, and the President is dead. The army stops buying, prices fall from their war heights, and the roads that grew fat on troop trains must live on wheat and hogs again.' });
  }),
  at('in-spike', 1869, 5, (_s, news) => {
    news.push({ kind: 'event', text: 'The golden spike is driven at Promontory. A man can ride from New York to San Francisco by rail, and every line through Indiana calls itself a part of the great road to the Pacific.' });
  }),
  at('in-black-friday', 1869, 9, (s, news) => {
    s.market *= 0.9;
    news.push({ pop: 'panic', kind: 'event', text: 'Black Friday. Mr. Gould and Mr. Fisk have tried to corner gold in New York, and the Treasury has broken them by selling. Wall Street is in ruins for a day, and railroad shares fall with everything else.' });
  }),
];
