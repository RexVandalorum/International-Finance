import { caughtWord, housesSaid, onDates, openHouses, paysSaid, runAbroad, runOn, shutNews, yoursWithAll, type Yours } from './bankBooks';
import { bankHouse } from './bankHouses';
import { GERMANY, INDIANA, INTEREST, isGateway, JAPAN, MANIA } from './era';
import { hash } from './executives';
import type { RailGameState, RailNews } from './railGame';
import { WORLD_HOUSE_DAYS } from './worldMaps/banking';

// The days other countries' histories had down for their banking houses: the
// Royal Bank of Liverpool in 1847, the Ohio Life in 1857, Overend and Gurney
// in 1866, the City of Glasgow Bank in 1878, Quistorp in Berlin, the Hundred
// and Thirtieth Bank in Osaka and the rest. On each of them depositors come
// for their money, and who shuts is up to the books (bankBooks.ts). When the
// house history remembers does go, times are as hard as they were. When it
// does not, the scare passes sooner. Wall Street after the war is in
// housePanics.ts.

const ym = (year: number, month: number) => year * 12 + month - 1;
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/** What history's own failure did to the country. */
interface Hard {
  market: number;
  economy?: number;
  crunch?: number;
  /** Business and the market, pushed toward a level for some months. */
  trend?: readonly [economy: number, market: number, months: number];
  /** The market was not wound up any more when it was over. */
  spent?: boolean;
}

export interface HouseDay {
  scenario: string;
  at: number;
  /** The houses history remembers it for, the greatest first. */
  houses: readonly string[];
  /** The part of their deposits people come for, at the least and at the most. */
  asks: readonly [number, number];
  hard: Hard;
  kind: RailNews['kind'];
  /** Whether the papers stop the clock for it even when the house stands. */
  panic?: boolean;
  /** What they print: which of the houses remembered are shut, who else has gone, as a sentence with a space before it, and whether the first of them went in some month before. */
  text: (fell: (id: string) => boolean, others: string, early: boolean) => string;
}

const DAYS: Record<string, HouseDay> = {
  // The City and the North.
  'panic-1847': {
    scenario: MANIA, at: ym(1847, 10), houses: ['royal-liverpool'], asks: [0.2, 0.36], hard: { market: 0.78, economy: 0.07, crunch: 14, trend: [0.85, 0.85, 24], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => `Panic. ${early ? 'The Newcastle Union Bank follows the Royal Bank of Liverpool, and a dozen country banks follow it.' : fell('royal-liverpool') ? 'The Royal Bank of Liverpool stops, then the Newcastle Union Bank and a dozen country banks.' : 'The Newcastle Union Bank stops, and a dozen country banks. There is a crowd in Dale Street for three days, and the Royal Bank of Liverpool pays it.'}${others} The Bank of England's rate goes to eight percent and its reserve to almost nothing. On the twenty-fifth the Government writes to the Bank that it may break the Act of 1844. The panic stops, but no one will lend on a railway for a year.`,
  },
  'gb-panic-1857': {
    scenario: INTEREST, at: ym(1857, 11), houses: ['western-scotland', 'liverpool-borough'], asks: [0.2, 0.38], hard: { market: 0.84, economy: 0.05, crunch: 9, trend: [0.91, 0.92, 14], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => {
      const [west, borough] = [fell('western-scotland'), fell('liverpool-borough')];
      const banks = early ? 'there are crowds in Liverpool and Glasgow outside every bank that is not shut already'
        : west && borough ? 'the Borough Bank at Liverpool is shut, and the Western Bank of Scotland has closed a hundred branches in a day, with a mob in the Trongate'
        : west ? 'the Western Bank of Scotland has closed a hundred branches in a day, with a mob in the Trongate. The Borough Bank at Liverpool pays, with its lamps lit until midnight'
          : borough ? 'the Borough Bank at Liverpool is shut. There is a mob in the Trongate at Glasgow, and the Western Bank of Scotland has gold sent in from Edinburgh and pays it'
            : 'there are crowds at the banks of Liverpool and Glasgow. All of them have paid so far';
      return `Panic. New York has suspended, and ${banks}.${others} The Bank of England's rate is ten percent for the first time in its history. On the twelfth the Government lets it break the Act, as it did ten years ago.`;
    },
  },
  'gb-overend': {
    scenario: INTEREST, at: ym(1866, 5), houses: ['overend'], asks: [0.2, 0.36], hard: { market: 0.76, economy: 0.07, crunch: 16, trend: [0.87, 0.85, 30], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => (fell('overend')
      ? `${early ? 'Everybody who had a balance with Overend, Gurney and Company is asked on Thursday the tenth where he will find the money now.' : 'Overend, Gurney and Company stops payment on Thursday the tenth, owing eleven millions.'} By Friday noon Lombard Street cannot be crossed for hats.${others} Every finance company that lent on railway paper is gone, and most of the contractors with it. The Bank's rate is ten percent and will stay there for three months.`
      : `There is a run on Overend, Gurney and Company. The Bank of England has sent three men to look at its books, has not liked them, and lends all the same. By Saturday the hats have gone home.${others} The finance companies that lent on railway paper are not so lucky, and the Bank's rate is ten percent.`),
  },
  'gb-city-of-glasgow': {
    scenario: INTEREST, at: ym(1878, 10), houses: ['city-glasgow'], asks: [0.22, 0.38], hard: { market: 0.9, economy: 0.04, crunch: 6, trend: [0.93, 0.93, 14], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => (fell('city-glasgow')
      ? `${early ? 'The books of the City of Glasgow Bank have been read, and it owed six millions more than it had.' : 'The City of Glasgow Bank shuts its doors, owing six millions more than it has.'} It was never limited. Every holder of a hundred pounds of its stock is called on for two thousand seven hundred and fifty more, and four in five of them are ruined.${others} The directors are taken to prison in cabs.`
      : `It is said in Glasgow that the City Bank has asked the others for help, and there is a line in Virginia Street. The other banks have looked at a balance sheet and lent on it.${others} The accountant who drew it up has gone to the seaside for his health.`),
  },
  'gb-baring': {
    scenario: INTEREST, at: ym(1890, 11), houses: ['barings'], asks: [0.2, 0.37], hard: { market: 0.89, economy: 0.03, crunch: 6, trend: [0.95, 0.94, 18], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => (early ? `Since Baring Brothers stopped, the rest of the City has been through its own drawers for paper from Buenos Ayres, and has found some.${others} The Governor of the Bank has gone round in a cab with a list. The public learns of the panic on the day that there is not going to be one.` : fell('barings')
      ? `Baring Brothers cannot meet its bills. The house that lent to kings has twenty-one millions out and most of it in the drains of Buenos Ayres. The Governor of the Bank has gone round the City in a cab with a list, and by Saturday it is guaranteed, and the public learns of the panic on the day that there is not going to be one.${others}`
      : `Buenos Ayres has stopped paying its interest, and the talk in the City is about Baring Brothers. The house has sold a great many good things in a week to people who did not ask why. It meets its bills on Saturday with an hour to spare.${others}`),
  },
  // Wall Street before the war, and the old West.
  'ohio-life': {
    scenario: 'ny-central-1853', at: ym(1857, 8), houses: ['ny53-ohio-life'], asks: [0.18, 0.34], hard: { market: 0.75, economy: 0.07, crunch: 14, trend: [0.86, 0.85, 20], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => `Panic. ${early ? 'The roads that the Ohio Life Insurance and Trust Company lent to have found nobody else since it stopped.' : fell('ny53-ohio-life') ? 'The New York office of the Ohio Life Insurance and Trust Company stops payment. Its cashier has lent the whole of its capital on railroad bonds.' : 'There is a line outside the Ohio Life Insurance and Trust Company from Wall Street round into William Street. It has railroad bonds and not much else, and it has found someone to lend on them.'}${others} The Illinois Central, the Michigan Central and the Erie cannot pay their floating debts. The ship Central America goes down off Hatteras with a year's gold from California, and western land is unsaleable at any price.`,
  },
  'suspension-1857': {
    scenario: 'ny-central-1853', at: ym(1857, 10), houses: ['little'], asks: [0.15, 0.28], hard: { market: 0.92 }, kind: 'event',
    text: (fell, others, early) => `The New York banks suspend specie payments, all but the Chemical. Eighteen of them stop in a single day, and there are crowds in Wall Street from morning to night. ${early ? 'Jacob Little, who had failed already, says that the rest of them were late.' : fell('little') ? 'Jacob Little fails for the fourth time.' : 'Jacob Little has not failed, which is remarked on.'}${others} Thirty thousand men are out of work in the city by winter.`,
  },
  'in-prime': {
    scenario: INDIANA, at: ym(1847, 4), houses: ['prime'], asks: [0.2, 0.37], hard: { market: 0.97, crunch: 2 }, kind: 'finance',
    text: (fell, others, early) => (early ? `The last of the desks at Prime, Ward and King have been sold in Wall Street. It was the first house there when Indiana's bonds were good, and it was still holding them when it failed.${others}` : fell('prime')
      ? `Prime, Ward and King have failed. It was the first house in Wall Street when Indiana's bonds were good, and it was still holding them.${others} Western men who drew on it for thirty years will have to find somebody else who knows their names.`
      : `It is said in Wall Street that Prime, Ward and King cannot meet its bills. It has met them, and sold its partners' carriages.${others}`),
  },
  'in-wildcat-crash': {
    scenario: INDIANA, at: ym(1854, 10), houses: ['state-stock-indiana'], asks: [0.14, 0.26], hard: { market: 0.88, economy: 0.03, crunch: 8, trend: [0.95, 0.9, 12] }, kind: 'event', panic: true,
    text: (fell, others) => `The wildcat banks go down. The state bonds behind their notes have fallen, the auditor calls for more, and fifty-one banks fail in a season${fell('state-stock-indiana') ? ', the State Stock Bank at Peru among them' : ''}.${others} Their notes pass at forty cents on the dollar, and then not at all. The railroads that took their pay in wildcat paper count their losses.`,
  },
  'in-panic-1857': {
    scenario: INDIANA, at: ym(1857, 8), houses: ['ohio-life'], asks: [0.2, 0.37], hard: { market: 0.72, economy: 0.08, crunch: 18, trend: [0.85, 0.82, 26], spent: true }, kind: 'event', panic: true,
    text: (fell, others) => `Panic. ${fell('ohio-life') ? 'The Ohio Life Insurance and Trust Company of Cincinnati has closed its doors, its money lent out on railroad bonds and gone.' : 'Half of Cincinnati is outside the Ohio Life Insurance and Trust Company, and the other half is watching. It pays, in small notes and slowly.'}${others} The New York banks stop paying specie within the month. Wheat cannot be sold, Western railroad bonds cannot be sold at any price, and the roads that are still building will not finish.`,
  },
  // Karlsruhe, Cologne, Hamburg, Berlin and Leipzig.
  'de-baden-factories': {
    scenario: GERMANY, at: ym(1847, 12), houses: ['haber'], asks: [0.18, 0.34], hard: { market: 0.96, crunch: 5 }, kind: 'market',
    text: (fell, others, early) => (early ? `The three greatest factories in Baden, a spinning mill, a sugar works and an engine works, cannot pay their men. The Haber bank in Karlsruhe used to, and it is shut.${others} The government at Karlsruhe argues over whether a state should save a business.` : fell('haber')
      ? `The Haber bank in Karlsruhe fails, and the three greatest factories in Baden, a spinning mill, a sugar works and an engine works, cannot pay their men.${others} The government at Karlsruhe argues over whether a state should save a business.`
      : `The three greatest factories in Baden, a spinning mill, a sugar works and an engine works, cannot pay their men. The Haber bank in Karlsruhe has lent to all of them, and has found the wages for another month.${others} The government at Karlsruhe argues over whether a state should save a business.`),
  },
  'de-march': {
    scenario: GERMANY, at: ym(1848, 3), houses: ['de-schaaffhausen'], asks: [0.24, 0.4], hard: { market: 0.72, economy: 0.08, crunch: 14, trend: [0.86, 0.86, 16], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => `Revolution. On the eighteenth two shots go off outside the palace in Berlin and by night there are barricades from the Alexanderplatz to the Linden. Three hundred are dead by morning, and the King takes off his hat to them. The Exchanges are empty, ${early ? 'the Schaaffhausen bank is still shut' : fell('de-schaaffhausen') ? 'the Schaaffhausen bank cannot pay' : 'the Schaaffhausen bank pays with one door open'}, and railroad shares are half what they were at New Year.${others}`,
  },
  'de-hamburg': {
    scenario: GERMANY, at: ym(1857, 11), houses: ['de-ullberg'], asks: [0.2, 0.36], hard: { market: 0.8, economy: 0.07, crunch: 12, trend: [0.9, 0.88, 20], spent: true }, kind: 'event', panic: true,
    text: (fell, others) => `Panic. The failures in New York have reached Hamburg, where a hundred and fifty houses stop in three weeks and nobody's bill is worth the paper.${fell('de-ullberg') ? ' Ullberg and Cramer went first, owing twelve millions.' : ''}${others} Only a train of silver from Vienna saves the city. Ruhr mines and the new banks fall by half, and there is no selling a railroad bond at any price.`,
  },
  'de-krach': {
    scenario: GERMANY, at: ym(1873, 10), houses: ['de-quistorp'], asks: [0.18, 0.34], hard: { market: 0.74, economy: 0.06, crunch: 15, trend: [0.87, 0.78, 63], spent: true }, kind: 'event', panic: true,
    text: (fell, others, early) => `${early ? 'Most of the companies that the Quistorp bank in Berlin had founded have gone after it.' : fell('de-quistorp') ? 'The Quistorp bank in Berlin stops payment, and brings down most of the companies it had founded.' : 'Most of the companies that the Quistorp bank in Berlin had founded have stopped payment. The bank has sold Westend by the yard, and has not.'}${others} In New York Jay Cooke has failed too. Shares in building societies, breweries and railroads that were fought for in the spring cannot be given away. The papers have a new word for the last three years. They call it the founders' swindle.`,
  },
  'de-leipziger-bank': {
    scenario: GERMANY, at: ym(1901, 6), houses: ['de-leipziger'], asks: [0.18, 0.34], hard: { market: 0.85, crunch: 7, trend: [0.92, 0.95, 20] }, kind: 'market', panic: true,
    text: (fell, others) => (fell('de-leipziger')
      ? `The Leipziger Bank has shut. It had forty-eight million marks of capital and had lent eighty-seven to one company at Kassel, which was to dry brewers' grain for cattle food.${others} There are crowds outside every bank in Saxony, and the Dresdner has not enough gold in the building. The Deutsche Bank is taking rooms in Leipzig before the week is out. The electrical shares are falling fastest.`
      : `A company at Kassel, which was to dry brewers' grain for cattle food, has failed, and it was the Leipziger Bank that had lent to it. There are crowds outside every bank in Saxony.${others} The Leipziger pays them, with gold that the Deutsche Bank has sent down in a special train and will want back. The electrical shares are falling fastest.`),
  },
  // Tokyo and Osaka.
  'jp-bank-runs': {
    scenario: JAPAN, at: ym(1901, 4), houses: ['jp-79'], asks: [0.18, 0.34], hard: { market: 0.95, crunch: 5, spent: true }, kind: 'market', panic: true,
    text: (fell, others) => `${fell('jp-79') ? 'The Seventy-Ninth Bank at Osaka has shut its doors, and there is a crowd outside every other bank in the city by noon.' : 'A small bank at Osaka has shut its doors, and there is a crowd outside every other one in the city by noon. The Seventy-Ninth has let the people in at the back, to make the line look shorter, and is paying them.'}${others} It spreads to Kyoto, Nagoya and Kyushu in a week. The banks had lent on shares again. The Bank of Japan sends notes by special train, and has the boxes carried in by the front.`,
  },
  'jp-130th': {
    scenario: JAPAN, at: ym(1904, 6), houses: ['jp-130'], asks: [0.19, 0.36], hard: { market: 1, crunch: 2 }, kind: 'market',
    text: (fell, others, early) => (early ? `The government has asked Mr. Yasuda to look at what is left of the Hundred and Thirtieth Bank at Osaka. It cannot have a shut bank in the middle of a war. Mr. Yasuda reads the books for a week, and says that he will need six million yen.${others}` : fell('jp-130')
      ? `The Hundred and Thirtieth Bank at Osaka cannot pay. The government cannot have a panic in the middle of a war, and puts in six million yen on condition that Mr. Yasuda takes the bank. Mr. Yasuda reads the books for a week, and says that he will need all of it.${others}`
      : `It is whispered at Osaka that the Hundred and Thirtieth Bank cannot pay. Matsumoto Jutaro has stood on the steps in his best coat and paid the first forty people himself.${others} The government, which cannot have a panic in the middle of a war, is grateful to him.`),
  },
  'jp-crash-1920': {
    scenario: JAPAN, at: ym(1920, 3), houses: ['jp-masuda'], asks: [0.18, 0.35], hard: { market: 0.72, crunch: 7, spent: true }, kind: 'market', panic: true,
    text: (fell, others) => `On Monday the fifteenth everything was for sale and there was nobody there. The Exchange has shut for two days, opened, and will shut for a month. Silk was at four thousand three hundred and sixty yen in January and will be eleven hundred in July. ${fell('jp-masuda') ? 'The Masuda bank at Osaka, which was the bank to the other banks, has stopped.' : 'The Masuda bank at Osaka, which is the bank to the other banks, has been carried by them through the night.'}${others} The gold pawns are being turned over again, face down.`,
  },
  ...WORLD_HOUSE_DAYS,
};

/** Whether the houses of the day would shut anyone, for a man with his ear to the door. */
export function dayDue(state: RailGameState, year: number, month: number): boolean {
  const day = Object.entries(DAYS).find(([, d]) => d.at === ym(year, month) && playsHere(state, d));
  if (!day) return false;
  const head = day[1].houses[0]!;
  const open = openHouses(state).some(({ h }) => h.id === head && !h.abroad);
  return (open && storyFalls(state, day[0])) || runOn(structuredClone(state), asked(state, day[0], day[1]), ...storyRun(state, day[0], head)).length > 0;
}

const playsHere = (state: RailGameState, d: HouseDay) => d.scenario === state.scenarioId || (d.scenario === INDIANA && isGateway(state.scenarioId));
/**
 * How often the house a day is remembered for goes down on it whatever its
 * books say, because history's reason was its own: Cooke's Northern Pacific,
 * Ward's swindle, Overend's bad paper. In the other games it is the surprise:
 * the other houses carry it through the day, and it stands. Who goes down
 * with it is up to the books either way.
 */
export const STORY = 0.8;
/** Whether this game's history has the house of the story fall on its day, or stand. */
export const storyFalls = (state: RailGameState, what: string): boolean => hash(`${state.seed}|story|${what}`) < STORY;
/** The house a run begins at, and the one it spares, for the house of a day's story. */
export const storyRun = (state: RailGameState, what: string, house: string | undefined): [first?: string, spare?: string] => (!house ? [] : storyFalls(state, what) ? [house] : [undefined, house]);

/** What people ask for on the day, in this game. */
const asked = (state: RailGameState, id: string, d: HouseDay) => d.asks[0] + (d.asks[1] - d.asks[0]) * hash(`${state.seed}|press|${id}`);

/** Hard times, as deep as the day was: 1 is history's own. Mutates the state. */
function hardTimes(state: RailGameState, h: Hard, depth: number): void {
  const by = (x: number) => 1 - (1 - x) * depth;
  state.market *= by(h.market);
  if (h.economy) state.economy = Math.max(0.72, state.economy - h.economy * depth);
  if (h.crunch) state.creditCrunch = Math.max(state.creditCrunch, Math.round(h.crunch * depth));
  if (h.trend) state.trend = { economy: by(h.trend[0]), market: by(h.trend[1]), months: Math.round(h.trend[2] * Math.min(1, depth)) };
  if (h.spent && state.cycle) Object.assign(state.cycle, { strain: 0.05, warned: -1 });
}

/** What the houses that shut will pay, and what of yours was with them. */
export function aftermath(state: RailGameState, ids: string[], was: Record<string, Yours>, news: RailNews[]): void {
  if (!ids.length) return;
  const caught = caughtWord(state, ids, was);
  news.push({ ...(caught ? { pop: 'houses' as const } : {}), kind: 'finance', text: `${ids.map((id) => paysSaid(state, id)).join('. ')}.${caught ? ` ${caught}` : ''}` });
}

/** Houses that went with another, as a sentence. */
export const wentToo = (ids: string[]): string => (ids.length ? `${cap(housesSaid(ids))} ${ids.length > 1 ? 'go' : 'goes'} the same week.` : '');

/**
 * One of history's days for the banking houses. Returns how hard it was, from
 * about a half where every house stood to 1 where it went as it did, and more
 * where others went too. Mutates the state.
 */
export function houseDay(state: RailGameState, id: string, news: RailNews[]): number {
  const day = DAYS[id]!;
  const was = yoursWithAll(state);
  const early = !!state.bankBooks?.houses[day.houses[0]!]?.shut;
  const held = Object.fromEntries(openHouses(state).filter(({ h }) => !h.abroad).map(({ h, b }) => [h.id, b.deposits]));
  const all = Object.values(held).reduce((s, x) => s + x, 0);
  const shut = runOn(state, asked(state, id, day), ...storyRun(state, id, day.houses[0]));
  const gone = (x: string) => !!state.bankBooks?.houses[x]?.shut;
  const fell = day.houses.filter(gone);
  const others = shut.filter((x) => !day.houses.includes(x));
  const depth = Math.min(1.15, 0.5 + 0.5 * (fell.length / day.houses.length) + (0.6 * others.reduce((s, x) => s + (held[x] ?? 0), 0)) / Math.max(1, all));
  hardTimes(state, day.hard, depth);
  const told = wentToo(others);
  news.push({ ...(day.panic ? { pop: 'panic' as const } : {}), kind: day.kind, text: day.text(gone, told ? ` ${told}` : '', early) });
  aftermath(state, shut, was, news);
  return depth;
}

/** Bad news from somewhere else, on which some people come for their money. Mutates the state. */
export function shaken(state: RailGameState, press: number, news: RailNews[]): void {
  const was = yoursWithAll(state);
  const shut = runOn(state, press);
  if (shut.length) news.push(shutNews(state, shut, was));
}

/** November 1857, for the American banker in London. Mutates the state. */
export function peabody1857(state: RailGameState, news: RailNews[]): void {
  if (runAbroad(state, 'ny53-peabody', 0.18 + 0.2 * hash(`${state.seed}|press|peabody`))) {
    state.market *= 0.97;
    news.push({ kind: 'event', text: 'George Peabody and Company of London cannot collect what American roads owe it for iron. Rival houses offer to see it through if Mr. Peabody will leave business. He tells them to try to make him. The Bank of England lends him what he needs.' });
  } else news.push({ kind: 'event', text: 'George Peabody and Company of London has a great deal owing to it in America, and is said to be in trouble. It pays every bill as it comes in. Mr. Peabody walks home, as he always does, to save the cab.' });
}

/** Banks that history shut by name, whatever is in their books, because the story of that month is about them. Mutates the state. */
export function shutByName(state: RailGameState, ids: readonly string[], news: RailNews[]): void {
  if (!onDates(state)) return;
  const was = yoursWithAll(state);
  const shut = ids.flatMap((id) => {
    const h = bankHouse(id);
    return h && state.bankBooks?.houses[h.id] && !state.bankBooks.houses[h.id]!.shut ? runOn(state, 0.02, h.id) : [];
  });
  if (shut.length) news.push(shutNews(state, shut, was));
}
