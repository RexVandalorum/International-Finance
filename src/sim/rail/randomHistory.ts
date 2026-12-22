import { PLAYER } from './control';
import { hash } from './executives';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { onMapCities } from './edgeTowns';

// History of the dice's making, for a sandbox played without the calendar's:
// wars come and end, tariffs go up and down with the elections, booms and
// downturns arrive with no date written on them, and fire takes a city now
// and then. The money market's own panics come from the business cycle as in
// any game. Everything is drawn from the seed and the date, so it disturbs no
// other chance in the game.

export interface ChanceHistory {
  /** A war being fought, and the month it ends, as year * 12 + month. */
  war?: { foe: string; until: number };
  /** The year of the last great fire, so they do not come too close together. */
  fire?: number;
}

/** Monthly chances. */
export const WAR_CHANCE = 1 / 240;
export const BOOM_CHANCE = 1 / 150;
export const SLUMP_CHANCE = 1 / 150;
export const FIRE_CHANCE = 1 / 200;
export const REFORM_CHANCE = 1 / 180;

const FOES = ['Mexico', 'Great Britain', 'Spain', 'France', 'a rebellion in the South'];

const BOOMS = [
  'Gold is found in the mountains of the West. Prospectors crowd every train, and the coin they send home makes money easy in the East.',
  'Europe\'s harvest has failed and it wants every bushel of American grain it can buy. The grain roads cannot find cars enough.',
  'Money is cheap in London and Amsterdam, and the foreign houses are buyers of American railroad bonds again.',
  'Immigrants land at New York by the shipload, and every road west of the Hudson is carrying them and their goods to new farms.',
];
const SLUMPS = [
  'Cotton has broken in Liverpool, and the merchants who lent against it cannot pay. Trade goes dull across the country.',
  'A drought has burned the corn country brown. There will be little grain to carry this autumn.',
  'A great commission house has failed, and the country banks call in their loans. Business is slow.',
  'The ironworks are banking their furnaces for want of orders, and the coal roads run half their trains.',
];

const at = (state: RailGameState) => state.year * 12 + state.month;
const roll = (state: RailGameState, what: string) => hash(`${state.seed}|chance-history|${state.year}|${state.month}|${what}`);

/** One month of the dice's history, in a sandbox that asked for it. Mutates the state. */
export function chanceHistoryMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.sandbox?.chance || state.finished) return;
  const h = (state.chanceHistory ??= {});

  // A war, and in time its peace.
  if (h.war && at(state) >= h.war.until) {
    state.market *= 1.06;
    state.trend = { economy: 1.02, market: 1.05, months: 18 };
    news.push({ kind: 'event', text: `Peace with ${h.war.foe}. The army contracts end, the men come home, and money comes back to railroad shares.` });
    delete h.war;
  } else if (!h.war && roll(state, 'war') < WAR_CHANCE) {
    const foe = FOES[Math.floor(roll(state, 'foe') * FOES.length)]!;
    const months = 18 + Math.floor(roll(state, 'length') * 36);
    h.war = { foe, until: at(state) + months };
    state.market *= 0.9;
    state.tariff = 'war';
    state.trend = { economy: 1.05, market: 0.97, months: Math.min(months, 24) };
    news.push({ pop: 'panic', kind: 'event', text: foe.startsWith('a rebellion') ? 'Civil war. The Southern states take up arms against the government. The roads that serve the armies will carry all they can, and the rest will lose their Southern trade.' : `War with ${foe}. Congress votes the men and the money, duties go up to pay for it, and the roads that serve the armies will carry all they can.` });
    return;
  }

  // The tariff, with the elections of a presidential year.
  if (state.month === 11 && state.year % 4 === 0 && !h.war) {
    const r = roll(state, 'election');
    if (r < 0.25 && state.tariff === 'war') {
      state.tariff = 'reduced';
      news.push({ kind: 'politics', text: 'The low-tariff party carries the election and promises to cut the duties. Iron rails from Wales will be cheaper, and so will new track.' });
    } else if (r > 0.75 && state.tariff !== 'war') {
      state.tariff = 'war';
      news.push({ kind: 'politics', text: 'The protectionists carry the election and raise the duty on iron. The furnaces are glad, and every road buying rails pays more.' });
    } else if (r > 0.45 && r < 0.55) {
      state.market *= 0.94;
      news.push({ kind: 'politics', text: 'The soft-money men carry the election on a promise of cheap money. Gold goes to a premium and the banks are nervous.' });
    }
  }

  // Reformers in the legislatures.
  if (roll(state, 'reform') < REFORM_CHANCE) {
    for (const c of Object.values(state.companies)) c.rateIndex = Math.min(c.rateIndex, 1.15);
    news.push({ kind: 'politics', text: 'The farmers have organized against the railroads, and the legislatures pass laws holding rates down. The highest-charging roads must cut.' });
  }

  // Booms and downturns with no date on them.
  if (!state.trend || state.trend.months <= 0) {
    if (roll(state, 'boom') < BOOM_CHANCE) {
      state.trend = { economy: 1.06, market: 1.08, months: 18 + Math.floor(roll(state, 'boom-length') * 18) };
      news.push({ kind: 'event', text: BOOMS[Math.floor(roll(state, 'boom-which') * BOOMS.length)]! });
    } else if (roll(state, 'slump') < SLUMP_CHANCE) {
      state.trend = { economy: 0.92, market: 0.92, months: 12 + Math.floor(roll(state, 'slump-length') * 18) };
      state.creditCrunch = Math.max(state.creditCrunch, 4);
      for (const c of Object.values(state.companies)) if (c.controller !== PLAYER) c.wages = 'cut';
      news.push({ kind: 'event', text: SLUMPS[Math.floor(roll(state, 'slump-which') * SLUMPS.length)]! });
    }
  }

  // Fire in a great city.
  if ((h.fire ?? 0) < state.year - 5 && roll(state, 'fire') < FIRE_CHANCE) {
    const big = onMapCities(worldOf(state).network.cities.values()).sort((a, b) => b.population - a.population).slice(0, 6);
    const city = big[Math.floor(roll(state, 'fire-where') * big.length)];
    if (city) {
      h.fire = state.year;
      state.economy = Math.max(0.72, state.economy - 0.02);
      news.push({ kind: 'event', text: `Fire in ${city.name}. It burns for two days through the business district and the warehouses by the depots. Insurance companies fail, and the city will be rebuilding for years.` });
    }
  }
}
