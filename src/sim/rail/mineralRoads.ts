import { trackPrice } from './railPrice';
import { CHARTER_COST, rivalRoute, surveyProblem } from './building';
import { PLAYER } from './control';
import { isSouth } from './era';
import { rivalTerminal } from './terminals';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The roads to the ore. Two charters were to cross in Jones Valley, and
// neither had the money to get there. Outsiders finished them: the bond buyers
// of Boston, London and Frankfurt took the Alabama and Chattanooga through,
// and the Louisville and Nashville's friends the South and North. North
// Carolina, with convicts, carried its own road over the Blue Ridge to
// Asheville. Without them Birmingham would be a city laid out beside no
// railroad. They back a road only while someone other than you runs it, since
// a road of yours is yours to finish.

interface Backing {
  railroad: string;
  at: readonly [number, number];
  legs: readonly (readonly [string, string])[];
  text: string;
}

const BACKINGS: readonly Backing[] = [
  {
    railroad: 'alabama-chattanooga', at: [1870, 2],
    legs: [['chattanooga', 'gadsden'], ['gadsden', 'birmingham'], ['birmingham', 'tuscaloosa'], ['tuscaloosa', 'meridian']],
    text: 'Houses in Boston, London and Frankfurt take the Alabama and Chattanooga\'s bonds. The money is in hand to build down the valleys to Meridian.',
  },
  {
    railroad: 'south-north-alabama', at: [1871, 6],
    legs: [['decatur', 'birmingham'], ['birmingham', 'montgomery']],
    text: 'Bankers friendly to the Louisville and Nashville agree to finish the South and North Alabama, from the Tennessee River through Jones Valley to Montgomery.',
  },
  {
    railroad: 'western-nc', at: [1879, 9],
    legs: [['morganton', 'asheville']],
    text: 'North Carolina votes money and five hundred convicts to carry the Western North Carolina over the Blue Ridge to Asheville.',
  },
];

/** The backers' part that comes back as bonds. The rest is stock and gift, and no one expects to see it again. */
const AS_BONDS = 0.35;
const BOND_RATE = 0.07;
/** They keep this share of what is left to spend in the road's till. */
const IN_HAND = 0.25;
/** They give up on a road that has not got there by this long after they began. */
const PATIENCE_YEARS = 12;

/** The outside backers' month. Mutates the state. */
export function mineralRoadsMonth(state: RailGameState, news: RailNews[]): void {
  if (!isSouth(state.scenarioId)) return;
  const now = (state.year - (state.sandbox?.shift ?? 0)) * 12 + state.month;
  for (const b of BACKINGS) {
    const from = b.at[0] * 12 + b.at[1];
    if (now < from || now > from + PATIENCE_YEARS * 12) continue;
    const c = state.companies[b.railroad];
    const { network } = worldOf(state);
    const rr = network.railroads.get(b.railroad);
    if (!c || !rr || c.controller === PLAYER || c.receivership > 0) continue;
    const mine = () => state.projects.filter((p) => p.railroad === b.railroad && b.legs.some(([x, y]) => (p.from === x && p.to === y) || (p.from === y && p.to === x)));
    let begun = false;
    for (const [x, y] of b.legs) {
      if (surveyProblem(network, rr, state.projects, x, y, state.year)) continue;
      const route = rivalRoute(network, x, y, rivalTerminal(state, network, b.railroad, x, y), state.year, trackPrice(state, 'line', [x, y]));
      if (!route || route.survey.barred) continue;
      const { spec, survey: s } = route;
      c.treasury -= CHARTER_COST;
      state.projects.push({ id: `p${state.nextId++}`, railroad: b.railroad, owner: c.controller, from: x, to: y, miles: s.miles, cost: s.cost, spent: 0, stage: 'building', monthsLeft: 0, spec });
      begun = true;
    }
    if (now === from && (begun || mine().length)) news.push({ kind: 'building', railroad: b.railroad, text: b.text });
    const left = mine().reduce((t, p) => t + (p.stage === 'building' ? Math.max(0, p.cost - p.spent) : 0), 0);
    const short = Math.ceil((left * IN_HAND - c.treasury) / 10_000) * 10_000;
    if (left <= 0 || short <= 0) continue;
    c.treasury += short;
    const bonds = Math.round((short * AS_BONDS) / 1000) * 1000;
    c.bonds += bonds;
    c.bondInterest += bonds * BOND_RATE;
  }
}
