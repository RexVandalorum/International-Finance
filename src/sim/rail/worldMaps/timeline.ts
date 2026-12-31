import { houseDay } from '../houseDays';
import type { RailGameState, RailNews } from '../railGame';
import { CHINA, EUROPE, INDIA, RUSSIA, SOUTH_AMERICA } from './exchanges';

// The great days of business on the maps of the wider world: the panics the
// banking houses went through (banking.ts), the wars and famines that set
// trade back, and the years it came back. Each moves business and the market
// for a while, as the timelines of the other maps do. The days the exchanges
// moved on are in exchanges.ts. Dates are the record, the depths are judgment.

interface WorldEvent {
  scenario: string;
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

const on = (scenario: string, id: string, year: number, month: number, run: WorldEvent['run']): WorldEvent => ({ scenario, id, year, month, run });
const day = (scenario: string, id: string, year: number, month: number): WorldEvent => on(scenario, id, year, month, (s, news) => void houseDay(s, id, news));
const said = (scenario: string, id: string, year: number, month: number, economy: number, market: number, months: number, text: string): WorldEvent =>
  on(scenario, id, year, month, (s, news) => {
    trend(s, economy, market, months);
    news.push({ kind: 'event', text });
  });

export const WORLD_TIMELINE: WorldEvent[] = [
  said(SOUTH_AMERICA, 'sa-boom-1888', 1888, 3, 1.06, 1.08, 18, 'Two hundred thousand immigrants have landed at Buenos Aires this year. Land in the south of the province has doubled since Christmas, and the London papers print a new Argentine prospectus every week.'),
  day(SOUTH_AMERICA, 'sa-baring', 1890, 11),
  day(SOUTH_AMERICA, 'sa-banks-1891', 1891, 4),
  said(SOUTH_AMERICA, 'sa-chile-war', 1891, 1, 0.94, 0.95, 9, 'Civil war in Chile, between President Balmaceda and the Congress, with the navy on the side of the Congress and the nitrate ports with the navy.'),
  said(SOUTH_AMERICA, 'sa-conversion', 1899, 11, 1.04, 1.05, 24, 'The Argentine Congress has fixed the paper peso at forty-four centavos of gold, and opened a Conversion Office to keep it there. The estancieros are pleased and so are the railroads, which are paid in paper and owe in gold.'),
  day(SOUTH_AMERICA, 'sa-republica-1900', 1900, 9),
  said(SOUTH_AMERICA, 'sa-taubate', 1906, 2, 1.02, 1.03, 18, 'The coffee states have met at Taubaté and will buy up coffee to hold the price, with money borrowed in London on a tax on every bag. Mr. Sielcken of New York is said to be behind it.'),
  said(SOUTH_AMERICA, 'sa-war-1914', 1914, 8, 0.88, 0.86, 18, 'War in Europe. The ships are called home, the London money stops, and the Conversion Office shuts its doors so that gold cannot leave the country.'),
  said(SOUTH_AMERICA, 'sa-war-boom', 1916, 6, 1.08, 1.06, 30, 'Europe wants wheat, meat, nitrate and anything else that can be loaded, at any price, and pays for it in gold that cannot be shipped home.'),

  said(EUROPE, 'eu-war-1870', 1870, 7, 0.88, 0.88, 12, 'War between France and Prussia. The Bourse is shut for days at a time, the Banque de France stops paying in gold, and trade on the Rhine stops.'),
  said(EUROPE, 'eu-commune', 1871, 3, 0.92, 0.94, 6, 'Paris has risen against the government at Versailles. The Commune holds the city, and the Banque de France\'s gold, which it does not touch.'),
  said(EUROPE, 'eu-milliards', 1871, 9, 1.06, 1.08, 18, 'The war indemnity is being paid in record time, and Germany is full of French gold and new companies. Vienna is fuller still.'),
  day(EUROPE, 'eu-krach', 1873, 5),
  said(EUROPE, 'eu-recovery-1879', 1879, 6, 1.05, 1.06, 24, 'The long depression is lifting in France. The Freycinet plan will build eight thousand kilometers of railroad with the state\'s money, and the banks are lending again.'),
  day(EUROPE, 'eu-union-generale', 1882, 1),
  day(EUROPE, 'eu-comptoir', 1889, 3),
  day(EUROPE, 'eu-baring', 1890, 11),
  said(EUROPE, 'eu-gold-1896', 1896, 6, 1.05, 1.05, 30, 'Gold is coming out of the Transvaal faster than anyone thought possible, and prices have stopped falling for the first time in twenty years.'),

  day(RUSSIA, 'ru-moscow-loan', 1875, 10),
  said(RUSSIA, 'ru-war-1877', 1877, 4, 0.92, 0.94, 18, 'War with Turkey. The railroads are taken over for the troops, and freight stands in the yards at Kiev and Odessa for months.'),
  said(RUSSIA, 'ru-famine', 1891, 9, 0.88, 0.92, 18, 'Famine on the Volga and in the black earth. The government forbids the export of rye and buys grain for the villages, and the roads that carry it to the Volga are full and the roads to the ports are empty.'),
  day(RUSSIA, 'ru-gunzburg', 1892, 1),
  said(RUSSIA, 'ru-gold-1897', 1897, 1, 1.04, 1.06, 30, 'Mr. Witte has put the rouble on gold, at two thirds of its old weight. French and Belgian money pours in for the ironworks of the south.'),
  said(RUSSIA, 'ru-crisis-1899', 1899, 9, 0.9, 0.86, 30, 'The boom is over. Money is dear in Berlin and Paris, the new ironworks of the Donets have more rails than there are railroads to buy them, and the banks are calling in what they lent on shares.'),

  said(INDIA, 'ind-famine-1877', 1877, 6, 0.9, 0.94, 12, 'Famine in Madras and Mysore. The railroads carry grain into the south by the trainload, and the price there is still beyond the people.'),
  said(INDIA, 'ind-mints', 1893, 6, 0.96, 0.95, 12, 'The mints are closed to silver. The rupee will be worth what the Government says, and the bazaars are not sure that the Government knows.'),
  said(INDIA, 'ind-famine-1896', 1896, 10, 0.88, 0.92, 18, 'The rains have failed across the north and the centre, and plague is in Bombay. Relief works are opened for three million people.'),
  said(INDIA, 'ind-famine-1899', 1899, 10, 0.88, 0.92, 18, 'The rains have failed again, in Gujarat, the Deccan and Rajputana. The cattle are dying, and the cotton mills of Ahmedabad are short of cotton.'),
  said(INDIA, 'ind-swadeshi', 1905, 10, 1.03, 1.04, 24, 'Bengal has been partitioned, and Calcutta answers by burning foreign cloth. Indian mills, Indian banks and Indian insurance companies are floated every week.'),
  day(INDIA, 'ind-arbuthnot', 1906, 10),
  day(INDIA, 'ind-specie', 1913, 9),

  day(CHINA, 'cn-rubber', 1910, 7),
  day(CHINA, 'cn-yuanfeng', 1910, 10),
  said(CHINA, 'cn-revolution', 1911, 10, 0.88, 0.88, 18, 'The provinces declare for the revolution one after another. The railroad loans are the cause of it, and the railroads are where the armies go.'),
  said(CHINA, 'cn-war-1914', 1914, 8, 0.94, 0.94, 12, 'War in Europe. The foreign banks call in their loans and the German concession at Tsingtao is besieged by the Japanese.'),
  said(CHINA, 'cn-golden-age', 1916, 1, 1.07, 1.06, 36, 'With Europe at war the mills of Shanghai cannot spin fast enough. Chinese flour, cotton and cigarettes go where the foreign ones used to.'),
  day(CHINA, 'cn-1916', 1916, 5),
  said(CHINA, 'cn-boycott', 1919, 5, 0.97, 0.97, 9, 'The students have marched in Peking against the treaty that gives Shantung to Japan. Shanghai shuts its shops and will not buy Japanese goods.'),
  day(CHINA, 'cn-russo-asiatic', 1926, 9),
  said(CHINA, 'cn-nationalists', 1927, 4, 0.92, 0.92, 12, 'General Chiang has turned on his allies in Shanghai. The bankers of the city have lent him the money, and will be asked for more.'),
  said(CHINA, 'cn-silver-1929', 1929, 11, 0.98, 0.94, 18, 'Wall Street has crashed, and silver with it. China, alone on silver, finds its exports cheap and its foreign debts dear.'),
];
