import { railroadsAt } from './network';
import { coin } from './money';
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
  /** City blocks held, as the town map shows them. Old saves without it reckon them from the land's value. */
  blocks?: number;
  /** Which of the town's outer lots are yours, as places counted from the first of them, in the order bought. Blocks without a place take the first free ones. */
  spots?: number[];
  /** Blocks built over with houses to let, and what they cost at the opening's prices. */
  houses?: number;
  housesCost?: number;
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
/** Houses cost this share of the block's ground when they go up. */
export const HOUSE_COST = 0.75;
/** Rent a year from houses full of tenants, after repairs and taxes, against what they cost. */
const HOUSE_RENT = 0.08;
/** The fewest and the most blocks a town's map is cut into. */
const FEWEST_BLOCKS = 12;
const MOST_BLOCKS = 60;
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
  return Math.round((h.units * landIndex(state, h.city) * state.costLevel + housesValue(state, h)) * (1 - LOT_FEE));
}

/** How full a town's houses are: a growing town fills them, a shrinking one leaves some empty. */
export function occupancy(state: RailGameState, cityId: string): number {
  const rate = state.cityGrowth?.rate[cityId] ?? 0.01;
  return Math.max(0.6, Math.min(1.05, 1 + 3 * rate)) * Math.min(1, Math.max(0.8, state.economy));
}

/** What the houses on your lots in a town are worth, before the agent's commission. */
export function housesValue(state: RailGameState, h: LotHolding): number {
  return h.houses ? (h.housesCost ?? 0) * state.costLevel * occupancy(state, h.city) : 0;
}

/** The month's rent from the houses on your lots in a town. */
export function houseRent(state: RailGameState, h: LotHolding): number {
  return Math.round((housesValue(state, h) * HOUSE_RENT) / 12);
}

/** The people a town has now, against the opening. */
const peopleNow = (state: RailGameState, cityId: string, population: number) => population * (state.cityGrowth?.index[cityId] ?? 1);

/** The blocks a town is cut into on its map: more for a bigger town. */
export function lotBlocks(state: RailGameState, cityId: string): number {
  const city = worldOf(state).network.cities.get(cityId);
  if (!city) return 0;
  return Math.max(FEWEST_BLOCKS, Math.min(MOST_BLOCKS, Math.round(Math.sqrt(peopleNow(state, cityId, city.population)) / 5)));
}

/** What one block of a town's lots costs now. */
export function blockPrice(state: RailGameState, cityId: string): number {
  const city = worldOf(state).network.cities.get(cityId);
  if (!city) return 0;
  const all = peopleNow(state, cityId, city.population) * LOTS_PER_HEAD * landIndex(state, cityId) * state.costLevel;
  return Math.max(100, Math.round(all / lotBlocks(state, cityId) / 100) * 100);
}

/** The blocks you hold in a town. */
export function heldBlocks(state: RailGameState, h: LotHolding | undefined): number {
  if (!h) return 0;
  if (h.blocks !== undefined) return h.blocks;
  const land = h.units * landIndex(state, h.city) * state.costLevel;
  return Math.max(1, Math.round(land / Math.max(1, blockPrice(state, h.city))));
}

/** Open blocks in a town you could still buy. */
export function openBlocks(state: RailGameState, cityId: string): number {
  const room = lotRoom(state, cityId);
  if (room < 100) return 0;
  return Math.max(1, Math.floor(room / Math.max(1, blockPrice(state, cityId))));
}

/** What a block of houses would cost to put up on one of your lots in a town. */
export function housesPrice(state: RailGameState, cityId: string): number {
  return Math.round((blockPrice(state, cityId) * HOUSE_COST) / 100) * 100;
}

export function buildHousesProblem(state: RailGameState, cityId: string): string | null {
  if (state.finished) return 'The game is over.';
  const h = lotsOf(state).find((x) => x.city === cityId);
  if (!h) return 'Buy a lot here first.';
  if ((h.houses ?? 0) >= heldBlocks(state, h)) return 'Every lot you hold here is built on already.';
  if (state.cash < housesPrice(state, cityId)) return 'You have not the cash.';
  return null;
}

/** Put up a block of houses to let on one of your lots, on the one chosen on the plan if it is yours and bare. Mutates the state. */
export function buildHouses(state: RailGameState, cityId: string, spot?: number): boolean {
  if (buildHousesProblem(state, cityId)) return false;
  const h = lotsOf(state).find((x) => x.city === cityId)!;
  const cost = housesPrice(state, cityId);
  h.blocks = heldBlocks(state, h);
  const built = h.houses ?? 0;
  const places = lotPlaces(h.blocks, h.spots, Number.MAX_SAFE_INTEGER);
  const at = spot === undefined ? -1 : places.indexOf(spot);
  // Houses stand on the first of your places, so the chosen lot moves up to be the next one built on.
  if (at >= built) h.spots = [...places.slice(0, built), spot!, ...places.slice(built).filter((s) => s !== spot)];
  state.cash -= cost;
  h.houses = (h.houses ?? 0) + 1;
  h.housesCost = (h.housesCost ?? 0) + cost / state.costLevel;
  return true;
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
  if (amount > room) return `Only about ${coin(room)} more of its lots are to be had.`;
  return null;
}

/** Buy a town's lots. Mutates the state. */
export function buyLots(state: RailGameState, cityId: string, amount: number, spot?: number): boolean {
  if (buyLotsProblem(state, cityId, amount)) return false;
  const k = landIndex(state, cityId) * state.costLevel;
  const units = (amount * (1 - LOT_FEE)) / k;
  state.cash -= amount;
  const lots = (state.lots ??= []);
  const h = lots.find((x) => x.city === cityId);
  const served = railroadsAt(worldOf(state).network, cityId).length > 0;
  const added = Math.max(1, Math.round(amount / Math.max(1, blockPrice(state, cityId))));
  const at = spot !== undefined && Number.isInteger(spot) && spot >= 0 ? spot : undefined;
  if (h) {
    h.blocks = heldBlocks(state, h) + added;
    h.units += units;
    h.paid += amount;
    if (at !== undefined && !h.spots?.includes(at)) h.spots = [...(h.spots ?? []), at];
  } else {
    lots.push({ city: cityId, units, paid: amount, bought: [state.year, state.month], rent: 0, blocks: added, ...(at !== undefined ? { spots: [at] } : {}), ...(served ? { served } : {}) });
  }
  return true;
}

/** Buy one block of a town's lots, or what is left to be had if that is less, at the place on the plan the player chose. Mutates the state. */
export function buyLot(state: RailGameState, cityId: string, spot?: number): boolean {
  const amount = Math.min(blockPrice(state, cityId), lotRoom(state, cityId));
  return buyLots(state, cityId, amount, spot);
}

/**
 * Where your blocks stand among a town's outer lots: the places you chose
 * first, then the first free places for blocks bought without one. Houses
 * stand on the first of them.
 */
export function lotPlaces(held: number, spots: number[] | undefined, room: number): number[] {
  const out: number[] = [];
  for (const s of spots ?? []) if (out.length < held && s >= 0 && s < room && !out.includes(s)) out.push(s);
  for (let k = 0; out.length < held && k < room; k++) if (!out.includes(k)) out.push(k);
  return out;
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

/** What one of your blocks in a town would fetch now, after the agent's commission, with its houses if it has them. */
export function blockValue(state: RailGameState, h: LotHolding, withHouses: boolean): number {
  const blocks = Math.max(1, heldBlocks(state, h));
  const land = (h.units / blocks) * landIndex(state, h.city) * state.costLevel;
  const houses = withHouses && h.houses ? housesValue(state, h) / h.houses : 0;
  return Math.round((land + houses) * (1 - LOT_FEE));
}

/** Where a holding's blocks stand on the town plan, as places counted from its first outer lot. Houses stand on the first of them. */
export function holdingPlaces(state: RailGameState, h: LotHolding): number[] {
  return lotPlaces(heldBlocks(state, h), h.spots, Number.MAX_SAFE_INTEGER);
}

/** Which block a sale of one would take: the one chosen on the plan if it is yours, or else the last bare one, or else the last with houses. */
function blockToSell(state: RailGameState, h: LotHolding, spot?: number): number {
  const places = holdingPlaces(state, h);
  if (spot !== undefined && places.includes(spot)) return spot;
  return places[places.length - 1]!;
}

/** What selling one block would bring, the one chosen on the plan or the last bare one. */
export function oneBlockValue(state: RailGameState, cityId: string, spot?: number): number {
  const h = lotsOf(state).find((x) => x.city === cityId);
  if (!h) return 0;
  const at = holdingPlaces(state, h).indexOf(blockToSell(state, h, spot));
  return blockValue(state, h, at < (h.houses ?? 0));
}

/** Sell one block of your lots in a town, the one chosen on the plan, with any houses on it. Mutates the state; returns what it fetched. */
export function sellLot(state: RailGameState, cityId: string, spot?: number): number {
  if (state.finished) return 0;
  const h = lotsOf(state).find((x) => x.city === cityId);
  if (!h) return 0;
  const blocks = heldBlocks(state, h);
  if (blocks <= 1) return sellLots(state, cityId);
  const places = holdingPlaces(state, h);
  const sold = blockToSell(state, h, spot);
  const houses = h.houses ?? 0;
  const built = places.indexOf(sold) < houses;
  const got = blockValue(state, h, built);
  state.cash += got;
  const share = 1 / blocks;
  h.units *= 1 - share;
  h.paid = Math.round(h.paid * (1 - share));
  h.blocks = blocks - 1;
  // The rest keep their places on the plan, and the houses stay where they stood.
  h.spots = places.filter((s) => s !== sold);
  if (built) {
    h.housesCost = (h.housesCost ?? 0) * ((houses - 1) / houses);
    h.houses = houses - 1;
    if (!h.houses) { delete h.houses; delete h.housesCost; }
  }
  return got;
}

/** Sell every lot you hold in every town. Mutates the state; returns what they fetched. */
export function sellAllLots(state: RailGameState): number {
  if (state.finished) return 0;
  return lotsOf(state).map((h) => h.city).reduce((s, city) => s + sellLots(state, city), 0);
}

/** What a holding of lots and the houses on it bring in a month. */
export function lotRent(state: RailGameState, h: LotHolding): number {
  const land = h.units * landIndex(state, h.city) * state.costLevel;
  return Math.round((land * (1 - LOT_FEE) * RENT) / 12) + houseRent(state, h);
}

/** The month's ground rent, and the railroad coming to towns where you hold land. Mutates the state. */
export function lotsMonth(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const h of lotsOf(state)) {
    const value = lotValue(state, h);
    const rent = lotRent(state, h);
    state.cash += rent;
    h.rent += rent;
    const roads = railroadsAt(network, h.city);
    if (!h.served && roads.length) {
      h.served = true;
      const town = network.cities.get(h.city)?.name ?? h.city;
      const yours = roads.find((r) => state.companies[r.id]?.controller === PLAYER);
      if (yours && value >= NOTICED) {
        state.notoriety = Math.min(100, state.notoriety + 1);
        news.push({ pop: 'exposed', kind: 'scandal', text: `The ${yours.short} opens its line to ${town}, and the papers find that its master bought up the town lots there beforehand. Your lots are worth ${coin(value)} now.` });
      } else {
        news.push({ kind: 'personal', text: `The railroad reaches ${town}, and your lots there are worth ${coin(value)} now.` });
      }
    } else if (h.served && !roads.length) {
      delete h.served;
    }
  }
}
