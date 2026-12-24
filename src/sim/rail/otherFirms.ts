import { hash } from './executives';
import { bookOf, newcomers, ownersFor, rivalValue, rivalWorksOf, theirContext, type RivalWorks } from './capitalists';
import { inNation } from './era';
import { firmEntries, firmKey, listFirm } from './firmMarket';
import { planWorks, type WorksKind } from './industry';
import { localWorksAt, type LocalWorks } from './localWorks';
import { onMapCities } from './edgeTowns';
import { round8, worldOf, type RailGameState } from './railGame';
import { priced } from './prices';
import { logCompany, asWorks, hasCompanies, newCompany, otherCosOf, type CompanyMonth, type IndustryCo } from './worksCompany';

// Companies other men run. When the war ended the big ironworks, wharves and
// packing houses were already there, with shareholders of their own. The
// larger of the towns' own works are companies from the opening, listed on the
// Exchange, so there is something to buy into before you have built anything.
// A capitalists' works that grows past the same size becomes one too.
//
// A town's own works is already in the town's trade and its people. Making a
// company of it changes who gets the profit and nothing else, so it is marked
// `local` and its freight, its hands and its tons are not counted again.

/** What a works must be worth to be a company of its own, in the money of 1865. */
export const COMPANY_SIZE = 200_000;
/** The most companies the towns' own works begin with, and the number below which another comes on in January. */
const OPENING = 12;
const FEW = 8;
/** People in a town whose own men own its works. */
const HOME_MONEY = 30_000;
/** What the men who run a company hold of it. */
const BLOCK_LEAST = 0.28;
const BLOCK_SPAN = 0.14;
/** In its treasury when it begins, against its capital. */
const PURSE = 0.06;
/** A treasury this rich, against the capital, is paid out rather than kept. */
const RICH = 0.3;

/**
 * Companies of the time that stood where the map has such works. The Cambria
 * Iron Company bought the Johnstown works in 1852 with Philadelphia money. The
 * Canton Company of Baltimore was chartered in 1829, the Boston Wharf Company
 * in 1836 and the Atlantic Dock Company of Brooklyn in 1840. Horace Abbott's
 * Canton mills rolled the Monitor's plates.
 */
const NAMED: { town: string; kind: WorksKind; name: string; founded: number; owner?: string }[] = [
  { town: 'Johnstown', kind: 'furnace', name: 'Cambria Iron Company', founded: 1852, owner: 'Philadelphia merchants' },
  { town: 'Baltimore', kind: 'wharves', name: 'Canton Company', founded: 1829 },
  { town: 'Baltimore', kind: 'rollingmill', name: 'Abbott Iron Company', founded: 1850 },
  { town: 'Boston', kind: 'wharves', name: 'Boston Wharf Company', founded: 1836 },
  { town: 'New York', kind: 'wharves', name: 'Atlantic Dock Company', founded: 1840 },
  { town: 'Richmond', kind: 'furnace', name: 'Tredegar Company', founded: 1837 },
];

const townName = (state: RailGameState, city: string) => worldOf(state).network.cities.get(city)?.name ?? city;
const namedFor = (state: RailGameState, w: LocalWorks) => NAMED.find((n) => n.town === townName(state, w.city) && n.kind === w.kind && n.founded <= state.year);

/** Whose money is in a town's own works: the town's own men where it is a city of some size, else the nearest big city's. */
function townOwners(state: RailGameState, city: string): string {
  const c = worldOf(state).network.cities.get(city);
  return c && c.population >= HOME_MONEY ? `${c.name} ${inNation(state.scenarioId, 'capitalists', 'men', 'merchants')}` : ownersFor(worldOf(state), city);
}

/** A name for a company whose works the town has always called by its own. */
function nameFor(kind: WorksKind, town: string): string {
  const what: Partial<Record<WorksKind, string>> = {
    furnace: 'Furnace Company', rollingmill: 'Rolling Mill Company', wharves: 'Wharf Company', packing: 'Packing Company', flourmill: 'Milling Company', colliery: 'Coal Company',
    textile: 'Manufacturing Company', sawmill: 'Lumber Company', refinery: 'Oil Company', oilwells: 'Petroleum Company', saltworks: 'Salt Company', tobacco: 'Tobacco Company', mine: 'Mining Company', quarry: 'Stone Company',
  };
  return `${town} ${what[kind] ?? 'Company'}`;
}

/** Make a company of a works, with the men who own it holding the block that runs it and the public the rest. Mutates the state. */
function incorporate(state: RailGameState, r: RivalWorks, name: string, founded: [number, number]): IndustryCo {
  const capital = Math.max(1, r.invested);
  const co = newCompany(state, name, capital, 0, 'half', founded);
  delete co.cost;
  delete co.officerPay;
  co.owner = r.owner;
  co.block = Math.round(co.shares * (BLOCK_LEAST + BLOCK_SPAN * hash(`${state.seed}|block|${r.kind}|${r.city}`)));
  co.treasury = Math.round(capital * PURSE);
  r.co = co.id;
  r.books ??= [];
  (state.otherCos ??= []).push(co);
  return co;
}

/** The towns' own works worth making companies of, the largest first. */
function largest(state: RailGameState): (LocalWorks & { value: number })[] {
  const size = priced(state, COMPANY_SIZE);
  const ctx = theirContext(state, worldOf(state));
  return onMapCities(worldOf(state).scenario.cities)
    .flatMap((c) => localWorksAt(state, c.id, ctx))
    .filter((w) => w.earn > 0 && w.value >= size)
    .sort((a, b) => b.value - a.value || (a.city < b.city ? -1 : 1));
}

/** Make a company of one of a town's own works, with a year of accounts and a price on the Exchange. Mutates the state. */
function floatLocal(state: RailGameState, w: LocalWorks): IndustryCo {
  const world = worldOf(state);
  const town = townName(state, w.city);
  const known = namedFor(state, w);
  const id = state.nextRivalWorks ?? 1;
  state.nextRivalWorks = id + 1;
  const founded: [number, number] = [known?.founded ?? state.year - 8 - Math.floor(12 * hash(`${w.city}|${w.kind}|founded`)), 1];
  const r: RivalWorks = {
    id, kind: w.kind, city: w.city, name: w.name, owner: known?.owner ?? townOwners(state, w.city), size: w.size, building: 0, yield: 1, invested: Math.round(w.invested), founded,
    earn: Math.round(w.earn / 12), plant: w.plant ?? [], local: true, localHands: w.hands, books: [],
  };
  (state.rivalWorks ??= []).push(r);
  const co = incorporate(state, r, known?.name ?? nameFor(w.kind, town), founded);
  if (known) r.name = `${known.name.replace(/( Iron)? Company$/, '')} ${w.name.slice(town.length + 1)}`.slice(0, 48);
  // The year just past, as its accounts would have it.
  const ctx = theirContext(state, world);
  for (let back = 12; back >= 1; back--) {
    const at = state.year * 12 + state.month - 1 - back;
    const [year, month] = [Math.floor(at / 12), (at % 12) + 1];
    const b = bookOf(planWorks({ ...ctx, month }, asWorks(r)), year, month);
    r.books!.push(b);
    const row: CompanyMonth = { year, month, revenue: b.revenue, net: b.net, treasury: co.treasury };
    if (month === 6 || month === 12) row.others = Math.max(0, Math.round(w.earn / 4));
    co.books.push(row);
  }
  const e = firmEntries(state).find((x) => x.f === co)!;
  listFirm(state, e);
  const q = co.quote!;
  // A year of closes behind it, so there is a chart to look at.
  const walk = [q.price];
  for (let k = 1; k <= 12; k++) walk.unshift(Math.max(0.5, round8(walk[0]! * (1 + 0.05 * (hash(`${state.seed}|${firmKey('company', co.id)}|past|${k}`) - 0.5)))));
  q.history = walk;
  return co;
}

/** The companies there from the opening. Mutates the state; does nothing where works are not companies, or where they are there already. */
export function seedFirms(state: RailGameState): void {
  if (!hasCompanies(state.scenarioId) || state.otherCos) return;
  state.otherCos = [];
  // The ones the record names come first, then the largest.
  const all = largest(state);
  const known = all.filter((w) => namedFor(state, w));
  for (const w of [...known, ...all.filter((x) => !known.includes(x))].slice(0, OPENING).sort((a, b) => b.value - a.value)) floatLocal(state, w);
}

/** A save from before other men's companies gets them as it stands. */
export function withOtherFirms(state: RailGameState): RailGameState {
  if (!hasCompanies(state.scenarioId) || state.otherCos) return state;
  const next: RailGameState = { ...state, ...(state.rivalWorks ? { rivalWorks: [...state.rivalWorks] } : {}) };
  seedFirms(next);
  return next;
}

/** New companies among other men's works: a capitalists' works that has grown, and in January one of the towns' own where few are left. What is rich pays out. Mutates the state. */
export function incorporations(state: RailGameState): void {
  if (!hasCompanies(state.scenarioId)) return;
  const size = priced(state, COMPANY_SIZE);
  const { network } = worldOf(state);
  for (const r of newcomers(state)) {
    const age = (state.year - r.founded[0]) * 12 + state.month - r.founded[1];
    if (r.co !== undefined || r.building > 0 || age < 12 || r.earn <= 0 || rivalValue(r) < size) continue;
    const co = incorporate(state, r, nameFor(r.kind, network.cities.get(r.city)?.name ?? r.city), r.founded);
    logCompany(co, state, `The ${r.owner} make a company of ${r.name}.`);
  }
  if (state.month === 1 && otherCosOf(state).length < FEW) {
    const w = largest(state)[0];
    if (w) floatLocal(state, w);
  }
  for (const co of otherCosOf(state)) co.payout = co.treasury > co.capital * RICH ? 'all' : 'half';
}

/** The works of a company that has failed: a town's own go back to being the town's, and the rest to capitalists who buy them at the sale. Mutates the state. */
export function scatterWorks(state: RailGameState, co: number): void {
  state.rivalWorks = rivalWorksOf(state).filter((r) => r.co !== co || !r.local);
  for (const r of state.rivalWorks) if (r.co === co) {
    delete r.co;
    delete r.books;
    delete r.bonds;
  }
}

