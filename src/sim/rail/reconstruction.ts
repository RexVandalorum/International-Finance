import { PLAYER } from './control';
import { isJapan, isSouth } from './era';
import { coin } from './money';
import { routeMiles } from './network';
import { priced } from './prices';
import { startingTech, type Tech } from './technology';
import { noSteel } from './warControls';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The South after the war. Many roads come out of it with whole stretches of
// line out of service: bridges burned, rails torn up and twisted round trees,
// depots and shops in ashes. A road carries only on what is left until it is
// put back, and putting it back costs money its treasury seldom has. Their
// engines and cars are worn out too; in the autumn of 1865 the War Department
// sells the military railroads' engines and cars to the Southern roads on two
// years' credit.
//
// The earthquake of 1923 leaves the lines round Tokyo in the same state
// (kantoQuake.ts). There the army lends its engineers, the wounds are short, and
// they are closed in months and not in years. The raids of 1945 (airRaids.ts) leave more
// than anybody has steel to mend.

/** What it costs to put back a mile of wrecked line, in the money of 1865, before the scenario's own building costs. */
export const REBUILD_PER_MILE = 6_000;
/** The share of a road's ruin its section gangs mend in a month, paid or not. */
export const SLOW_PACE = 0.01;
/** What a board or a rival's road mends in a month when its treasury can pay. */
export const BOARD_PACE = 0.03;
/** What a road mends when you put every gang you can hire on it. */
export const RUSH_PACE = 0.08;

/** The same after the earthquake: a mile of electric road in Japan at the prices of 1881, and how much faster it goes. */
export const REBUILD_JP = 24_000;
const JP_PACE = 4;
/** And after the raids of 1945, with whatever can be pulled out of the ashes. */
const WAR_PACE = 0.15;
export type RebuildPace = 'slow' | 'board' | 'rush';
const PACES: Record<RebuildPace, number> = { slow: SLOW_PACE, board: BOARD_PACE, rush: RUSH_PACE };
/** What part of a road is mended in a month. */
export const rebuildPace = (state: RailGameState, pace: RebuildPace): number => PACES[pace] * (isJapan(state.scenarioId) ? JP_PACE : 1) * (noSteel(state) ? WAR_PACE : 1);

/** The share of a road's line out of service. */
export const ruinOf = (state: Pick<RailGameState, 'ruin'>, id: string): number => state.ruin?.[id] ?? 0;
/** What share of its business a road can carry while part of it is wrecked. */
export const ruinService = (state: Pick<RailGameState, 'ruin'>, id: string): number => 1 - ruinOf(state, id);

/** What it costs to put back the whole of a road's line, all of it out of service. */
export function rebuildWhole(state: RailGameState, id: string): number {
  const world = worldOf(state);
  const rr = world.network.railroads.get(id);
  if (!rr) return 0;
  if (isJapan(state.scenarioId)) return routeMiles(rr) * priced(state, REBUILD_JP);
  return routeMiles(rr) * REBUILD_PER_MILE * state.costLevel * (world.scenario.buildCost ?? 1);
}

/** What is left to pay to put a road back. */
export const rebuildLeft = (state: RailGameState, id: string): number => Math.round(rebuildWhole(state, id) * ruinOf(state, id));

/** Worn engines and cars: a road wrecked in the war has run its plant into the ground. */
export function wornTech(t: Tech, ruin: number): Tech {
  const r = (x: number, k: number) => Math.max(1.6, Math.round((x - k * ruin) * 100) / 100);
  return { engines: r(t.engines, 1.4), cars: r(t.cars, 1.6), shops: r(t.shops, 1.2) };
}

/** Put the war's damage on the roads of a new game. Mutates the state. */
export function seedRuin(state: RailGameState): void {
  const { scenario } = worldOf(state);
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id];
    if (!c || !rr.ruin) continue;
    (state.ruin ??= {})[rr.id] = rr.ruin;
    c.tech = wornTech(startingTech(scenario.startYear, rr.chartered), rr.ruin);
  }
}

export function rushProblem(state: RailGameState, id: string): string | null {
  if (state.finished) return 'The game is over.';
  if (state.companies[id]?.controller !== PLAYER) return 'You do not run the road.';
  if (ruinOf(state, id) <= 0) return 'The line is whole.';
  return null;
}

/** Put every gang on a road's wreck, or let the section men mend it as they can. */
export function setRush(state: RailGameState, id: string, on: boolean): void {
  if (rushProblem(state, id)) return;
  const rushing = new Set(state.rushing ?? []);
  if (on) rushing.add(id);
  else rushing.delete(id);
  state.rushing = [...rushing];
  if (!state.rushing.length) delete state.rushing;
}

/** A month of rebuilding on every wrecked road. Mutates the state. */
export function rebuildMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.ruin) return;
  const { network } = worldOf(state);
  for (const [id, ruin] of Object.entries(state.ruin)) {
    const c = state.companies[id];
    const rr = network.railroads.get(id);
    if (!c || !rr || ruin <= 0) {
      delete state.ruin[id];
      continue;
    }
    const mine = c.controller === PLAYER;
    const whole = rebuildWhole(state, id);
    const pace = rebuildPace(state, mine ? (state.rushing?.includes(id) ? 'rush' : 'slow') : 'board');
    // A board mends what its treasury can pay for; the section gangs patch a little whatever the money.
    const afford = mine || whole <= 0 ? pace : Math.max(0, c.treasury) / whole;
    const mend = Math.min(ruin, Math.max(rebuildPace(state, 'slow'), Math.min(pace, afford)));
    const cost = Math.round(mend * whole);
    c.treasury -= cost;
    const left = Math.round((ruin - mend) * 1000) / 1000;
    if (left > 0.001) {
      state.ruin[id] = left;
      continue;
    }
    delete state.ruin[id];
    state.rushing = state.rushing?.filter((x) => x !== id);
    if (!state.rushing?.length) delete state.rushing;
    news.push({ kind: mine ? 'report' : 'rivals', railroad: id, text: mine ? `The last of the ${rr.short}'s bridges is up and its track relaid, and trains run through again from end to end.` : `The ${rr.short} runs through again from end to end, its bridges rebuilt and its track relaid.` });
  }
  if (!Object.keys(state.ruin).length) delete state.ruin;
}

// The army sale.

/** The months the War Department sells: from August 1865 to the end of June 1866. */
export const ARMY_SALE: { from: [number, number]; to: [number, number] } = { from: [1865, 8], to: [1866, 6] };
/** Lots of engines and cars for sale, all told. */
export const ARMY_LOTS = 60;
/** What a lot does for a road's engines and cars: up to the army's own. */
export const LOT_STEP = 0.4;
export const ARMY_PLANT = 3;
/** What a lot costs a mile of the road's line, in 1865 money. */
export const LOT_PER_MILE = 1_200;
/** The note runs two years, at the government's seven-thirty. */
export const NOTE_MONTHS = 24;
export const NOTE_RATE = 0.073;
/** The most lots the roads you do not run take in a month. */
const RIVAL_LOTS_A_MONTH = 6;

const at = (y: number, m: number) => y * 12 + m;

/** Whether the army sale is on this month. */
export function armySaleOpen(state: RailGameState): boolean {
  if (!isSouth(state.scenarioId)) return false;
  const now = at(state.year, state.month);
  return now >= at(...ARMY_SALE.from) && now <= at(...ARMY_SALE.to) && (state.armyLots ?? ARMY_LOTS) > 0;
}

/** What a lot costs a road. */
export function lotPrice(state: RailGameState, id: string): number {
  const world = worldOf(state);
  const rr = world.network.railroads.get(id);
  return rr ? Math.round((routeMiles(rr) * LOT_PER_MILE * state.costLevel * (world.scenario.buildCost ?? 1)) / 1000) * 1000 : 0;
}

export function armyLotProblem(state: RailGameState, id: string): string | null {
  if (state.finished) return 'The game is over.';
  if (!armySaleOpen(state)) return 'The War Department is not selling.';
  const c = state.companies[id];
  if (c?.controller !== PLAYER) return 'You do not run the road.';
  const tech = c.tech;
  if (tech && tech.engines >= ARMY_PLANT - 0.05 && tech.cars >= ARMY_PLANT - 0.05) return 'The road\'s engines and cars are as good as the army\'s.';
  return null;
}

/** Take a lot of the army's engines and cars on a two-year note. Mutates the state. */
export function buyArmyLot(state: RailGameState, id: string, news?: RailNews[]): boolean {
  const c = state.companies[id];
  if (!c) return false;
  const price = lotPrice(state, id);
  const tech = c.tech ?? { engines: 2, cars: 2, shops: 2 };
  c.tech = { ...tech, engines: Math.max(tech.engines, Math.min(ARMY_PLANT, tech.engines + LOT_STEP)), cars: Math.max(tech.cars, Math.min(ARMY_PLANT, tech.cars + LOT_STEP)) };
  (c.armyNotes ??= []).push({ left: NOTE_MONTHS, monthly: Math.round((price * (1 + NOTE_RATE)) / NOTE_MONTHS) });
  state.armyLots = (state.armyLots ?? ARMY_LOTS) - 1;
  if (news && c.controller === PLAYER) {
    const rr = worldOf(state).network.railroads.get(id);
    news.push({ kind: 'report', railroad: id, text: `The ${rr?.short ?? id} takes a lot of the army's engines and cars at ${coin(price)}, on two years' credit at seven-thirty.` });
  }
  return true;
}

/** The month's army business: notes paid, and the roads you do not run at the sale. Mutates the state. */
export function armyMonth(state: RailGameState, news: RailNews[]): void {
  for (const c of Object.values(state.companies)) {
    if (!c.armyNotes) continue;
    for (const n of c.armyNotes) {
      c.treasury -= n.monthly;
      n.left -= 1;
    }
    c.armyNotes = c.armyNotes.filter((n) => n.left > 0);
    if (!c.armyNotes.length) delete c.armyNotes;
  }
  if (!isSouth(state.scenarioId)) return;
  if (state.year === ARMY_SALE.from[0] && state.month === ARMY_SALE.from[1]) {
    news.push({ kind: 'event', text: 'The War Department offers the engines and cars of the military railroads to the Southern roads, on two years\' credit at seven-thirty. Each lot brings a road\'s engines and cars up toward the army\'s own.' });
  }
  if (!armySaleOpen(state)) return;
  // The worst-off roads are first at the sale.
  const wanting = Object.entries(state.companies)
    .filter(([, c]) => c.controller !== PLAYER && c.tech && c.tech.engines < ARMY_PLANT - 0.25)
    .sort(([, a], [, b]) => a.tech!.engines - b.tech!.engines)
    .slice(0, RIVAL_LOTS_A_MONTH);
  for (const [id] of wanting) {
    if ((state.armyLots ?? ARMY_LOTS) <= 0) break;
    buyArmyLot(state, id);
  }
  if ((state.armyLots ?? ARMY_LOTS) <= 0) news.push({ kind: 'event', text: 'The last of the army\'s engines and cars are sold.' });
}

/** What a road still owes the War Department. */
export const armyOwed = (c: { armyNotes?: { left: number; monthly: number }[] }): number => (c.armyNotes ?? []).reduce((t, n) => t + n.left * n.monthly, 0);
