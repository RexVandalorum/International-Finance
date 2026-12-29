import type { PromotedTown } from './promotion';
import type { RailGameState } from './railGame';
import { GATEWAY_CUT_CITIES } from './scenarios/gateway1847';
import { GERMAN_CUT_CITIES } from './scenarios/germanTowns';

/**
 * The 43 small towns cut from Railroad Fever's map on 2026-12-22, as they
 * stood before. A game saved before the cut can still have track, stops or
 * books at them, and the map cannot draw a line to a town it does not know.
 * Such a game keeps the towns it uses as towns of its own. New games never
 * see them.
 */
const CUT: Omit<PromotedTown, 'year'>[] = [
  { id: 'arcola', name: 'Arcola', state: 'Illinois', at: [-88.306, 39.685], population: 100, trade: 'farming' },
  { id: 'batavia-il', name: 'Batavia', state: 'Illinois', at: [-88.312, 41.85], population: 300, trade: 'farming' },
  { id: 'battle-ground', name: 'Battle Ground', state: 'Indiana', at: [-86.84, 40.51], population: 50, trade: 'farming' },
  { id: 'brookston', name: 'Brookston', state: 'Indiana', at: [-86.87, 40.6], population: 50, trade: 'farming' },
  { id: 'brownsburg', name: 'Brownsburg', state: 'Indiana', at: [-86.398, 39.843], population: 100, trade: 'farming' },
  { id: 'buchanan-mi', name: 'Buchanan', state: 'Michigan', at: [-86.361, 41.827], population: 200, trade: 'farming' },
  { id: 'camden-in', name: 'Camden', state: 'Indiana', at: [-86.54, 40.61], population: 250, trade: 'farming' },
  { id: 'centreville-mi', name: 'Centreville', state: 'Michigan', at: [-85.528, 41.93], population: 300, trade: 'farming' },
  { id: 'cicero-in', name: 'Cicero', state: 'Indiana', at: [-86.013, 40.124], population: 100, trade: 'farming' },
  { id: 'cloverdale-in', name: 'Cloverdale', state: 'Indiana', at: [-86.794, 39.515], population: 100, trade: 'farming' },
  { id: 'clyde-oh', name: 'Clyde', state: 'Ohio', at: [-82.975, 41.304], population: 200, trade: 'farming' },
  { id: 'covington-oh', name: 'Covington', state: 'Ohio', at: [-84.354, 40.117], population: 300, trade: 'farming' },
  { id: 'crown-point', name: 'Crown Point', state: 'Indiana', at: [-87.36, 41.42], population: 200, trade: 'farming' },
  { id: 'daleville', name: 'Daleville', state: 'Indiana', at: [-85.558, 40.121], population: 100, trade: 'farming' },
  { id: 'dillsboro', name: 'Dillsboro', state: 'Indiana', at: [-85.059, 39.018], population: 100, trade: 'farming' },
  { id: 'dowagiac', name: 'Dowagiac', state: 'Michigan', at: [-86.11, 41.98], population: 100, trade: 'farming' },
  { id: 'edinburgh-in', name: 'Edinburgh', state: 'Indiana', at: [-85.967, 39.354], population: 300, trade: 'farming' },
  { id: 'farmland', name: 'Farmland', state: 'Indiana', at: [-85.128, 40.188], population: 100, trade: 'farming' },
  { id: 'fortville', name: 'Fortville', state: 'Indiana', at: [-85.848, 39.932], population: 50, trade: 'farming' },
  { id: 'genoa-il', name: 'Genoa', state: 'Illinois', at: [-88.693, 42.097], population: 200, trade: 'farming' },
  { id: 'greenwood-in', name: 'Greenwood', state: 'Indiana', at: [-86.107, 39.614], population: 100, trade: 'farming' },
  { id: 'ladoga', name: 'Ladoga', state: 'Indiana', at: [-86.801, 39.914], population: 100, trade: 'farming' },
  { id: 'lewisville-in', name: 'Lewisville', state: 'Indiana', at: [-85.353, 39.807], population: 300, trade: 'farming' },
  { id: 'metamora', name: 'Metamora', state: 'Indiana', at: [-85.14, 39.449], population: 100, trade: 'farming' },
  { id: 'middlebury-in', name: 'Middlebury', state: 'Indiana', at: [-85.706, 41.675], population: 100, trade: 'farming' },
  { id: 'mitchell-in', name: 'Mitchell', state: 'Indiana', at: [-86.474, 38.733], population: 50, trade: 'farming', hilly: true },
  { id: 'morristown-in', name: 'Morristown', state: 'Indiana', at: [-85.698, 39.673], population: 200, trade: 'farming' },
  { id: 'newburgh', name: 'Newburgh', state: 'Indiana', at: [-87.405, 37.945], population: 500, trade: 'mining' },
  { id: 'oswego-il', name: 'Oswego', state: 'Illinois', at: [-88.351, 41.683], population: 200, trade: 'farming' },
  { id: 'owensville-in', name: 'Owensville', state: 'Indiana', at: [-87.688, 38.272], population: 100, trade: 'farming' },
  { id: 'plainfield', name: 'Plainfield', state: 'Indiana', at: [-86.399, 39.704], population: 300, trade: 'farming' },
  { id: 'plainwell', name: 'Plainwell', state: 'Michigan', at: [-85.649, 42.44], population: 200, trade: 'farming' },
  { id: 'ridgeville-in', name: 'Ridgeville', state: 'Indiana', at: [-85.031, 40.289], population: 100, trade: 'farming' },
  { id: 'robinson-il', name: 'Robinson', state: 'Illinois', at: [-87.739, 39.005], population: 200, trade: 'farming' },
  { id: 'rome-in', name: 'Rome', state: 'Indiana', at: [-86.53, 37.93], population: 200, trade: 'farming', hilly: true },
  { id: 'rossville-in', name: 'Rossville', state: 'Indiana', at: [-86.595, 40.417], population: 100, trade: 'farming' },
  { id: 'saline-mi', name: 'Saline', state: 'Michigan', at: [-83.78, 42.167], population: 300, trade: 'farming' },
  { id: 'sullivan', name: 'Sullivan', state: 'Indiana', at: [-87.41, 39.1], population: 200, trade: 'mining' },
  { id: 'three-rivers', name: 'Three Rivers', state: 'Michigan', at: [-85.645, 41.955], population: 300, trade: 'farming' },
  { id: 'westfield-in', name: 'Westfield', state: 'Indiana', at: [-86.128, 40.043], population: 200, trade: 'farming' },
  { id: 'wheaton-il', name: 'Wheaton', state: 'Illinois', at: [-88.107, 41.866], population: 100, trade: 'farming' },
  { id: 'yellow-springs', name: 'Yellow Springs', state: 'Ohio', at: [-83.886, 39.806], population: 300, trade: 'farming' },
  { id: 'zionsville', name: 'Zionsville', state: 'Indiana', at: [-86.262, 39.951], population: 50, trade: 'farming' },
];

/** The 20 towns cut from the Gateway to Chicago's map on 2026-12-28, as they stood in 1847. */
const GATEWAY_CUT_TOWNS: Omit<PromotedTown, 'year'>[] = GATEWAY_CUT_CITIES.map((c) => ({
  id: c.id, name: c.name, state: c.state, at: [c.lon, c.lat], population: c.population, trade: 'farming', ...(c.hilly ? { hilly: true } : {}),
}));

/** The four towns folded into their neighbors on Germany's map on 2026-12-29, as they stood in 1844. */
const GERMAN_CUT_TOWNS: Omit<PromotedTown, 'year'>[] = GERMAN_CUT_CITIES.map((c) => ({
  id: c.id, name: c.name, state: c.state, at: [c.lon, c.lat], population: c.population, trade: c.industry === 'coal' || c.industry === 'iron' ? 'mining' : 'farming',
}));

/**
 * The history lines of Germany that were redrawn round the folded towns, by
 * their old keys. A game that saw an old line open has seen the new one too,
 * so the calendar does not lay it a second time.
 */
const GERMAN_REDRAWN: Record<string, string> = {
  'cologne-minden|duisburg|oberhausen': 'cologne-minden|duisburg|essen',
  'cologne-minden|oberhausen|gelsenkirchen': 'cologne-minden|duisburg|essen',
  'cologne-minden|gelsenkirchen|dortmund': 'cologne-minden|essen|dortmund',
  'cologne-minden|oberhausen|wesel': 'cologne-minden|duisburg|wesel',
  'cologne-minden|gelsenkirchen|munster': 'cologne-minden|essen|munster',
  'dutch-rhenish|amsterdam|oberhausen': 'dutch-rhenish|amsterdam|duisburg',
  'upper-silesian|gleiwitz|konigshutte': 'upper-silesian|gleiwitz|kattowitz',
  'upper-silesian|konigshutte|kattowitz': 'upper-silesian|gleiwitz|kattowitz',
};

/** Each scenario's cut towns, and the year a returned town is reckoned to have been one. */
const CUTS: Record<string, { towns: Omit<PromotedTown, 'year'>[]; year: number }> = {
  'indiana-1840': { towns: CUT, year: 1840 },
  'gateway-1847': { towns: GATEWAY_CUT_TOWNS, year: 1847 },
  'germany-1844': { towns: GERMAN_CUT_TOWNS, year: 1844 },
};

/** Give an older game back the cut towns it still names. Returns the state, changed in place. */
export function withCutTowns(state: RailGameState): RailGameState {
  const cut = Object.hasOwn(CUTS, state.scenarioId) ? CUTS[state.scenarioId] : undefined;
  if (!cut) return state;
  const have = new Set((state.promoted ?? []).map((p) => p.id));
  const text = JSON.stringify(state);
  const named = cut.towns.filter((t) => !have.has(t.id) && new RegExp(`(^|[^a-z0-9-])${t.id}([^a-z0-9-]|$)`).test(text));
  if (named.length) state.promoted = [...(state.promoted ?? []), ...named.map((t) => ({ ...t, year: cut.year }))];
  const opened = state.scenarioId === 'germany-1844' ? state.germany?.opened : undefined;
  if (opened) for (const key of [...opened]) {
    const now = GERMAN_REDRAWN[key];
    if (now && !opened.includes(now)) opened.push(now);
  }
  return state;
}

/** The Canadian roads added to the Gateway on 2026-12-28, and the history that brings them in. */
const GATEWAY_CANADA = { road: 'grand-trunk', history: ['great-western-canada', 'buffalo-lake-huron', 'revive-grand-trunk', 'revive-grand-trunk-sarnia', 'revive-grand-trunk-chicago'] };

/**
 * A Gateway game saved before the Grand Trunk joined the map has no company
 * for it. Such a game goes on as it was: the Grand Trunk stays off the books
 * and the Canadian roads are not got up years late. Returns the state,
 * changed in place. Runs before the save is checked.
 */
export function withoutLateRoads(state: RailGameState): RailGameState {
  const road = GATEWAY_CANADA.road;
  if (state.scenarioId !== 'gateway-1847' || !state.companies || Object.hasOwn(state.companies, road)) return state;
  // A sandbox that set the scenario's roads aside, or a game that already closed the road, needs nothing.
  if ((state.sandbox?.closed ?? []).includes(road) || (state.wound ?? []).includes(road) || Object.hasOwn(state.merged ?? {}, road)) return state;
  state.wound = [...(state.wound ?? []), road];
  const ind = (state.indiana ??= { schemes: {}, done: [] });
  for (const key of GATEWAY_CANADA.history) if (!ind.done.includes(key)) ind.done.push(key);
  return state;
}
