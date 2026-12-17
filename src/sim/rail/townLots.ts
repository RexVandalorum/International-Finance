import { railroadsAt } from './network';
import { cur } from './money';
import { PLAYER } from './control';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Town lots. The men who built the railroads made as much from the land as
// from the line: buy the lots of a town before the railroad comes, and sell
// them when it has. A town's land is worth more as it grows, more again once
// a railroad serves it, a little more while one is building toward it, and
// most of all just after a strike. It pays a small ground rent while you hold
// it, and falls with everything else in a panic.
//
// You may hold only so much of any one town: its lots, at their value, come to
// so many dollars for each of its people.

export interface LotHolding {
  city: string;
  /** Shares of the town's land, at the value it had when the game opened. */
  units: number;
  /** Everything paid for them. */
  paid: number;
  bought: [number, number];
  /** Ground rent received, all told. */
  rent: number;
  /** A railroad served the town when last looked at. */
  served?: boolean;
}

/** The land agent's commission, on buying and on selling. */
export const LOT_FEE = 0.04;
/** Ground rent a year after the taxes, against the land's value. */
const RENT = 0.02;
/** Dollars of lots each of a town's people stands on, at the opening's prices. */
const LOTS_PER_HEAD = 40;
/** The land is worth this power of the town's growth. */
const LAND_GEARING = 1.5;
/** A railroad to market multiplies what the land is worth. */
export const RAILROAD_LAND = 1.4;
/** A line building toward a town lifts its land on the rumour. */
const RUMOUR = 1.15;
/** A strike lifts the land for this many years. */
const STRIKE_LAND = 1.3;
const STRIKE_YEARS = 4;
/** The most a newspaper notices: lots you hold where your own road comes, worth this much. */
const NOTICED = 20_000;

export function lotsOf(state: Pick<RailGameState, 'lots'>): LotHolding[] {
  return state.lots ?? [];
}

/** A town's land against what it was worth when the game opened, as things stand now. */
export function landIndex(state: RailGameState, cityId: string): number {
  const { network } = worldOf(state);
  const city = network.cities.get(cityId);
  if (!city) return 0;
  const growth = state.cityGrowth?.index[cityId] ?? 1;
  const served = railroadsAt(network, cityId).length > 0;
  const coming = !served && (state.projects ?? []).some((p) => (p.to === cityId || p.from === cityId) && p.stage === 'building');
  const strike = (state.finds ?? []).some((f) => f.city === cityId && f.secretUntil === undefined && state.year - f.year < STRIKE_YEARS);
  const times = Math.min(1.15, Math.max(0.7, state.economy));
  return Math.pow(growth, LAND_GEARING) * (served ? RAILROAD_LAND : 1) * (coming ? RUMOUR : 1) * (strike ? STRIKE_LAND : 1) * times;
}

/** What a holding would fetch now, after the agent's commission. */
export function lotValue(state: RailGameState, h: LotHolding): number {
  return Math.round(h.units * landIndex(state, h.city) * state.costLevel * (1 - LOT_FEE));
}

/** All your lots, as they would sell now. */
export function lotsWorth(state: RailGameState): number {
  return lotsOf(state).reduce((s, h) => s + lotValue(state, h), 0);
}

/** The most of a town's lots you may hold, at their value now. */
export function lotRoom(state: RailGameState, cityId: string): number {
  const city = worldOf(state).network.cities.get(cityId);
  if (!city) return 0;
  const people = city.population * (state.cityGrowth?.index[cityId] ?? 1);
  const held = lotsOf(state).find((h) => h.city === cityId);
  const value = held ? held.units * landIndex(state, cityId) * state.costLevel : 0;
  const all = people * LOTS_PER_HEAD * landIndex(state, cityId) * state.costLevel;
  return Math.max(0, Math.floor((all / 4 - value) / 100) * 100);
}

export function buyLotsProblem(state: RailGameState, cityId: string, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  if (!worldOf(state).network.cities.has(cityId)) return 'No such place.';
  if (!(amount > 0)) return 'Name a sum.';
  if (amount > state.cash) return 'You have not the cash.';
  const room = lotRoom(state, cityId);
  if (room < 100) return 'You hold as much of the town as anyone could buy without the whole county knowing.';
  if (amount > room) return `Only about ${cur()}${room.toLocaleString('en-US')} more of its lots are to be had.`;
  return null;
}

/** Buy a town's lots. Mutates the state. */
export function buyLots(state: RailGameState, cityId: string, amount: number): boolean {
  if (buyLotsProblem(state, cityId, amount)) return false;
  const k = landIndex(state, cityId) * state.costLevel;
  const units = (amount * (1 - LOT_FEE)) / k;
  state.cash -= amount;
  const lots = (state.lots ??= []);
  const h = lots.find((x) => x.city === cityId);
  const served = railroadsAt(worldOf(state).network, cityId).length > 0;
  if (h) {
    h.units += units;
    h.paid += amount;
  } else {
    lots.push({ city: cityId, units, paid: amount, bought: [state.year, state.month], rent: 0, ...(served ? { served } : {}) });
  }
  return true;
}

/** Sell all your lots in a town. Mutates the state; returns what they fetched. */
export function sellLots(state: RailGameState, cityId: string): number {
  if (state.finished) return 0;
  const h = lotsOf(state).find((x) => x.city === cityId);
  if (!h) return 0;
  const got = lotValue(state, h);
  state.cash += got;
  state.lots = lotsOf(state).filter((x) => x !== h);
  if (!state.lots.length) delete state.lots;
  return got;
}

/** The month's ground rent, and the railroad coming to towns where you hold land. Mutates the state. */
export function lotsMonth(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const h of lotsOf(state)) {
    const value = lotValue(state, h);
    const rent = Math.round((value * RENT) / 12);
    state.cash += rent;
    h.rent += rent;
    const roads = railroadsAt(network, h.city);
    if (!h.served && roads.length) {
      h.served = true;
      const town = network.cities.get(h.city)?.name ?? h.city;
      const yours = roads.find((r) => state.companies[r.id]?.controller === PLAYER);
      if (yours && value >= NOTICED) {
        state.notoriety = Math.min(100, state.notoriety + 1);
        news.push({ pop: 'exposed', kind: 'scandal', text: `The ${yours.short} opens its line to ${town}, and the papers find that its master bought up the town lots there beforehand. Your lots are worth ${cur()}${value.toLocaleString('en-US')} now.` });
      } else {
        news.push({ kind: 'personal', text: `The railroad reaches ${town}, and your lots there are worth ${cur()}${value.toLocaleString('en-US')} now.` });
      }
    } else if (h.served && !roads.length) {
      delete h.served;
    }
  }
}
