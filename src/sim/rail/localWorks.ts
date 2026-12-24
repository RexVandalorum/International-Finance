import { coin } from './money';
import { BUYOUT_PREMIUM, rivalWorksOf, theirContext } from './capitalists';
import { companyOf, fundsFor, hasCompanies, shortOf } from './worksCompany';
import { cityNow, handsOf, kindOpen, plantCost, planWorks, siteCostOf, siteProblemFor, SIZES, ownerProblem, takeIn, worksLabel, worksOf, type Ownership, type PlanContext, type WorksKind } from './industry';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import type { Industry } from './types';
import { hasPlant, ownersPlant, plantShare } from './worksPlant';

// A town's own works. Before any baron came, every town of size had its mills,
// its wharves and the works of its trade, owned by its own men. They are not
// kept in the state: each is worked out from what the town is now, and once you
// buy one it becomes a works of yours like any other. Its hands already live in
// the town, so buying it brings no new people, though enlarging it does.

export interface LocalWorks {
  kind: WorksKind;
  city: string;
  name: string;
  owner: string;
  size: number;
  hands: number;
  /** What it clears a year, to its owners, on the times as they are. */
  earn: number;
  /** Put into it, and what it is worth to its owners. They ask something over that. */
  invested: number;
  value: number;
  price: number;
  /** The improvements its owners have fitted. */
  plant?: string[];
}

/** The works a town's trade gives it. */
const TRADE_WORKS: Record<Industry, WorksKind> = {
  oil: 'oilwells', coal: 'colliery', iron: 'furnace', lumber: 'sawmill', salt: 'saltworks', stockyards: 'packing',
  phosphate: 'phosphate', tobacco: 'tobacco', mills: 'textile', resort: 'resort',
};
/** The most a town's own men run. */
const MOST = 4;

/**
 * Works the record knows were not what a town of that many people would have.
 * The Cambria works at Johnstown were among the largest rail mills in the
 * country. The Tredegar works at Richmond came through the fire, but the army
 * held them until their owner was pardoned in September 1865, and they had no
 * money to run on until northern men put some in, in February 1867.
 */
const ON_RECORD: { city: string; kind: WorksKind; size: number; until?: [number, number]; worn?: boolean }[] = [
  { city: 'johnstown', kind: 'furnace', size: 2 },
  { city: 'johnstown', kind: 'rollingmill', size: 2 },
  { city: 'richmond-va', kind: 'furnace', size: 0, until: [1867, 2], worn: true },
];
/** What plant is worth against new, for a works kept up and for one run down. */
const KEPT = 0.8;
const WORN = 0.4;

const onRecord = (state: RailGameState, city: string) => (hasCompanies(state.scenarioId)
  ? ON_RECORD.filter((k) => k.city === city && (!k.until || state.year * 12 + state.month < k.until[0] * 12 + k.until[1])) : []);

function sizeFor(people: number): number {
  return people < 5_000 ? 0 : people < 40_000 ? 1 : 2;
}

/** The works a town's own men run there now, and what they would take for each. */
export function localWorksAt(state: RailGameState, cityId: string, known?: PlanContext): LocalWorks[] {
  const { network } = worldOf(state);
  const at = network.cities.get(cityId);
  if (!at || at.edge) return [];
  // Only what is publicly known: the town's men do not work your secret strike.
  const c = cityNow(state, at, false);
  const kinds: WorksKind[] = [];
  if (c.industry) kinds.push(TRADE_WORKS[c.industry]);
  if (c.population >= 8_000 || (c.water && c.population >= 2_500)) kinds.push('flourmill');
  if (c.port && c.population >= 5_000) kinds.push('wharves');
  if (c.population >= 40_000 && c.industry !== 'stockyards') kinds.push('packing');
  if (c.population >= 100_000) kinds.push('rollingmill');
  const record = onRecord(state, cityId);
  for (const k of record) kinds.push(k.kind);
  const taken = (k: WorksKind) => worksOf(state).some((w) => w.kind === k && w.city === cityId) || rivalWorksOf(state).some((w) => w.kind === k && w.city === cityId);
  const town = at.name;
  const out: LocalWorks[] = [];
  let ctx = known;
  for (const kind of [...new Set(kinds)]) {
    if (out.length >= MOST) break;
    if (!kindOpen(kind, state.scenarioId, state.year) || taken(kind) || siteProblemFor(state, network, kind, cityId, false)) continue;
    // Its own trade, and the wharves of a port, are kept whatever the times.
    const known = record.find((k) => k.kind === kind);
    const main = !!known || (!!c.industry && kind === TRADE_WORKS[c.industry]) || kind === 'wharves';
    const size = known?.size ?? Math.min(main ? 2 : 1, sizeFor(c.population));
    // Old plant, worth less than new.
    const has = ownersPlant(kind, state.scenarioId, `${cityId}|${kind}`, state.year, state.month);
    const plant = (siteCostOf(state, network, kind, cityId, SIZES[size]!.scale).total + plantCost(state, network, kind, cityId, plantShare(kind, has), SIZES[size]!.scale)) * (known?.worn ? WORN : KEPT);
    ctx ??= theirContext(state, worldOf(state));
    let earn = 0;
    for (const month of [3, 9]) earn += planWorks({ ...ctx, month }, { kind, city: cityId, size, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: plant, building: 0, plant: has }).net * 6;
    // Otherwise a town's own men keep only the works that pay them.
    if (earn <= 0 && !main) continue;
    const value = plant * 0.6 + 4 * Math.max(0, earn);
    out.push({
      kind, city: cityId, size, earn: Math.round(earn), name: `${town} ${worksLabel(kind, state.year, state.scenarioId, has)}`.slice(0, 48),
      owner: 'Local owners', hands: handsOf({ kind, size, output: 'full', building: 0, plant: has }), invested: plant, value: Math.round(value), price: Math.round((value * BUYOUT_PREMIUM) / 1000) * 1000, ...(has.length ? { plant: has } : {}),
    });
  }
  return out;
}

export function buyLocalProblem(state: RailGameState, cityId: string, kind: WorksKind, own: Ownership = {}): string | null {
  if (state.finished) return 'The game is over.';
  const w = localWorksAt(state, cityId).find((x) => x.kind === kind);
  if (!w) return 'There are no such works here to buy.';
  if (ownerProblem(state, own)) return ownerProblem(state, own);
  if (fundsFor(state, own) < w.price) return shortOf(state, own);
  return null;
}

/** Buy a town's own works from its owners, for a company of yours if `own` names one. Mutates the state. */
export function buyLocal(state: RailGameState, cityId: string, kind: WorksKind, news: RailNews[], own: Ownership = {}): boolean {
  if (buyLocalProblem(state, cityId, kind, own)) return false;
  const w = localWorksAt(state, cityId).find((x) => x.kind === kind)!;
  const id = state.nextWorks ?? 1;
  state.nextWorks = id + 1;
  const buyer = companyOf(state, own);
  takeIn(state, {
    id, kind, city: cityId, name: w.name, size: w.size, building: 0, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: 1, invested: w.price, founded: [state.year, state.month], books: [], paid: 0, localHands: w.hands, ...(hasPlant(state.scenarioId) ? { plant: w.plant ?? [] } : {}),
  }, w.price, { co: own.co }, `Buys ${w.name} from its owners for ${coin(w.price)}.`);
  news.push({ kind: 'personal', tab: 'industry', text: `${buyer ? `${buyer.name} buys` : 'You buy'} the ${w.name} from its owners in the town for ${coin(w.price)}.` });
  return true;
}
