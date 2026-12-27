import { hash } from './executives';
import { asTheirs, bookOf, newcomers, ownersFor, rivalValue, rivalWorksOf, theirContext, type RivalWorks } from './capitalists';
import { boldness, plenty } from './baronInterests';
import { inNation } from './era';
import { firmEntries, firmKey, firmName, listFirm, LISTING_SIZE } from './firmMarket';
import { monthIndex, planWorks, SALE_DISCOUNT, worksValue, type Works, type WorksKind } from './industry';
import { localWorksAt, type LocalWorks } from './localWorks';
import { onMapCities } from './edgeTowns';
import { round8, worldOf, type RailGameState } from './railGame';
import { asWorks, FORCED_MONTHS, hasCompanies, logCompany, newCompany, otherCosOf, type CompanyMonth, type IndustryCo } from './worksCompany';
import { WORLD_COMPANIES } from './worldMaps/companies';

// Companies other men run. When the war ended the big ironworks, wharves and
// packing houses were already there, with shareholders of their own. The
// towns' own works big enough for the Exchange are companies from the opening,
// and listed on it, so there is something to buy into before you have built
// anything. A capitalists' works that grows to the same size becomes one too.
//
// A town's own works is already in the town's trade and its people. Making a
// company of it changes who gets the profit and nothing else, so it is marked
// `local` and its freight, its hands and its tons are not counted again.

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

/**
 * Companies of the time that stood where the map has such works. The Cambria
 * Iron Company bought the Johnstown works in 1852 with Philadelphia money. The
 * Boston Wharf Company was chartered in 1836 and the Atlantic Dock Company of
 * Brooklyn in 1840. Horace Abbott's Canton mills rolled the Monitor's plates.
 * The Tredegar works at Richmond were a partnership until northern money made
 * a company of them in 1867. The Canton Company of Baltimore is not here, for
 * its stock is on the Exchange's own list already.
 *
 * The rest are for the other American maps: the Scrantons' ironworks, a
 * company from 1853, Eber Ward's mills at Chicago and Milwaukee, Henry
 * Chisholm's at Cleveland, the first rolling mill on the Pacific coast, the
 * Union officers' ironworks in east Tennessee, and James Sloss's furnaces.
 */
export interface Named { town: string; kinds: WorksKind[]; name: string; founded: number; owner?: string; maps?: string[] }
const BRITISH = ['railway-mania-1844', 'railway-interest-1848'];
export const NAMED: Named[] = [
  { town: 'Johnstown', kinds: ['furnace', 'rollingmill'], name: 'Cambria Iron Company', founded: 1852, owner: 'Philadelphia merchants' },
  { town: 'Baltimore', kinds: ['rollingmill'], name: 'Abbott Iron Company', founded: 1850 },
  { town: 'Boston', kinds: ['wharves'], name: 'Boston Wharf Company', founded: 1836 },
  { town: 'New York', kinds: ['wharves'], name: 'Atlantic Dock Company', founded: 1840 },
  { town: 'Richmond', kinds: ['furnace'], name: 'Tredegar Company', founded: 1867 },
  { town: 'Scranton', kinds: ['furnace', 'rollingmill'], name: 'Lackawanna Iron and Coal Company', founded: 1853, maps: ['ny-central-1853'] },
  { town: 'Chicago', kinds: ['rollingmill'], name: 'North Chicago Rolling Mill Company', founded: 1857, owner: 'Detroit capitalists', maps: ['gateway-1847', 'pacific-race-1864'] },
  { town: 'Milwaukee', kinds: ['rollingmill'], name: 'Milwaukee Iron Company', founded: 1866, maps: ['gateway-1847', 'pacific-race-1864'] },
  { town: 'Cleveland', kinds: ['rollingmill'], name: 'Cleveland Rolling Mill Company', founded: 1863, maps: ['ny-central-1853', 'gateway-1847'] },
  { town: 'San Francisco', kinds: ['rollingmill'], name: 'Pacific Rolling Mill Company', founded: 1866, maps: ['pacific-race-1864'] },
  { town: 'Chattanooga', kinds: ['furnace', 'rollingmill'], name: 'Roane Iron Company', founded: 1867, owner: 'Ohio capitalists', maps: ['south-1865'] },
  { town: 'Birmingham', kinds: ['furnace'], name: 'Sloss Furnace Company', founded: 1881, maps: ['south-1865'] },
  // The British ones that were partnerships until limited liability came in 1856 have the year they began or the year they were floated.
  ...([
    { town: 'Merthyr Tydfil', kinds: ['furnace', 'rollingmill'], name: 'Dowlais Iron Company', founded: 1759 },
    { town: 'Wolverhampton', kinds: ['furnace', 'rollingmill'], name: 'Chillington Iron Company', founded: 1822 },
    { town: 'Bradford', kinds: ['furnace', 'rollingmill'], name: 'Low Moor Iron Company', founded: 1791 },
    { town: 'Derby', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'Butterley Company', founded: 1790 },
    { town: 'Falkirk', kinds: ['furnace'], name: 'Carron Company', founded: 1759 },
    { town: 'Shrewsbury', kinds: ['furnace'], name: 'Coalbrookdale Company', founded: 1709, owner: 'Quaker ironmasters' },
    { town: 'London', kinds: ['wharves'], name: 'East and West India Dock Company', founded: 1838 },
    { town: 'Middlesbrough', kinds: ['furnace', 'rollingmill'], name: 'Bolckow Vaughan Company', founded: 1864, owner: 'Manchester men' },
    { town: 'Sheffield', kinds: ['rollingmill', 'furnace'], name: 'John Brown and Company', founded: 1864 },
    { town: 'Durham', kinds: ['colliery'], name: 'Consett Iron Company', founded: 1864, owner: 'Newcastle men' },
    { town: 'Barrow-in-Furness', kinds: ['furnace', 'rollingmill'], name: 'Barrow Hematite Steel Company', founded: 1864, owner: 'Furness men' },
    { town: 'Wigan', kinds: ['colliery', 'furnace'], name: 'Wigan Coal and Iron Company', founded: 1865 },
    { town: 'Newport', kinds: ['furnace', 'rollingmill'], name: 'Ebbw Vale Steel, Iron and Coal Company', founded: 1868, owner: 'Manchester men' },
    { town: 'Motherwell', kinds: ['furnace', 'rollingmill', 'colliery'], name: 'Steel Company of Scotland', founded: 1872, owner: 'Glasgow men' },
    { town: 'Pontypridd', kinds: ['colliery'], name: 'Ocean Coal Company', founded: 1887, owner: 'partners of David Davies' },
  ] satisfies Named[]).map((n) => ({ ...n, maps: BRITISH })),
  // Germany's mining and iron companies, by the English of their names.
  ...([
    { town: 'Aachen', kinds: ['colliery'], name: 'Eschweiler Mining Company', founded: 1838 },
    { town: 'Augsburg', kinds: ['textile'], name: 'Augsburg Cotton Mill Company', founded: 1837 },
    { town: 'Zwickau', kinds: ['colliery'], name: 'Erzgebirge Coal Company', founded: 1840, owner: 'Leipzig merchants' },
    { town: 'Essen', kinds: ['rollingmill', 'furnace'], name: 'Krupp Company', founded: 1811, owner: 'heirs of Friedrich Krupp' },
    { town: 'Oberhausen', kinds: ['furnace', 'rollingmill'], name: 'Good Hope Iron Company', founded: 1808, owner: 'Haniel brothers' },
    { town: 'Duisburg', kinds: ['furnace', 'rollingmill'], name: 'Phoenix Iron Company', founded: 1852, owner: 'Cologne bankers' },
    { town: 'Dortmund', kinds: ['furnace', 'rollingmill'], name: 'Hoerde Mining and Iron Company', founded: 1852, owner: 'Cologne bankers' },
    { town: 'Dortmund', kinds: ['colliery'], name: 'Harpen Mining Company', founded: 1856 },
    { town: 'Bochum', kinds: ['colliery', 'rollingmill', 'furnace'], name: 'Bochum Cast Steel Company', founded: 1854, owner: 'Cologne bankers' },
    { town: 'Saarbrücken', kinds: ['furnace', 'rollingmill'], name: 'Burbach Iron Company', founded: 1856, owner: 'Luxembourg ironmasters' },
    { town: 'Königshütte', kinds: ['furnace', 'rollingmill'], name: 'King\'s and Laura Iron Company', founded: 1871, owner: 'Berlin bankers' },
    { town: 'Gelsenkirchen', kinds: ['colliery'], name: 'Gelsenkirchen Mining Company', founded: 1873, owner: 'Berlin bankers' },
  ] satisfies Named[]).map((n) => ({ ...n, maps: ['germany-1844'] })),
  ...([
    { town: 'Osaka', kinds: ['textile'], name: 'Osaka Cotton Spinning Company', founded: 1882, owner: 'friends of Shibusawa Eiichi' },
    { town: 'Kobe', kinds: ['wharves'], name: 'Kobe Pier Company', founded: 1884 },
    { town: 'Taira', kinds: ['colliery'], name: 'Iwaki Colliery Company', founded: 1884, owner: 'Tokyo merchants' },
    { town: 'Tokyo', kinds: ['textile'], name: 'Kanegafuchi Spinning Company', founded: 1887, owner: 'Mitsui partners' },
    { town: 'Kyoto', kinds: ['textile'], name: 'Kyoto Weaving Company', founded: 1887 },
    { town: 'Kamaishi', kinds: ['furnace'], name: 'Kamaishi Iron Company', founded: 1887, owner: 'partners of Tanaka Chobei' },
    { town: 'Kurashiki', kinds: ['textile'], name: 'Kurashiki Spinning Company', founded: 1888 },
    { town: 'Iwamizawa', kinds: ['colliery'], name: 'Hokkaido Colliery Company', founded: 1889, owner: 'Tokyo merchants' },
    { town: 'Omuta', kinds: ['colliery'], name: 'Mitsui Mining Company', founded: 1892, owner: 'Mitsui partners' },
    { town: 'Muroran', kinds: ['furnace', 'rollingmill'], name: 'Japan Steel Works Company', founded: 1907, owner: 'Hokkaido and English steel men' },
  ] satisfies Named[]).map((n) => ({ ...n, maps: ['japan-1881'] })),
  ...WORLD_COMPANIES,
];

const townName = (state: RailGameState, city: string) => worldOf(state).network.cities.get(city)?.name ?? city;
const namedFor = (state: RailGameState, w: LocalWorks) => NAMED.find((n) => (!n.maps || n.maps.includes(state.scenarioId)) && n.town === townName(state, w.city) && n.kinds.includes(w.kind) && n.founded <= state.year);

/** Whose money is in a town's own works: the town's own men where it is a city of some size, else the nearest big city's. */
function townOwners(state: RailGameState, city: string): string {
  const c = worldOf(state).network.cities.get(city);
  return c && c.population >= HOME_MONEY ? `${c.name} ${inNation(state.scenarioId, 'capitalists', 'men', 'merchants', 'merchants')}` : ownersFor(worldOf(state), city);
}

/** A name for a company whose works the town has always called by its own. */
export function nameFor(kind: WorksKind, town: string): string {
  const what: Partial<Record<WorksKind, string>> = {
    furnace: 'Furnace Company', rollingmill: 'Rolling Mill Company', wharves: 'Wharf Company', packing: 'Packing Company', flourmill: 'Milling Company', colliery: 'Coal Company',
    textile: 'Manufacturing Company', sawmill: 'Lumber Company', refinery: 'Oil Company', oilwells: 'Petroleum Company', saltworks: 'Salt Company', tobacco: 'Tobacco Company', mine: 'Mining Company', quarry: 'Stone Company',
    distillery: 'Distilling Company', resort: 'Hotel Company',
  };
  return `${town} ${what[kind] ?? 'Company'}`;
}

/** Make a company of some works, with the men who own them holding the block that runs it and the public the rest. Mutates the state. */
function incorporate(state: RailGameState, works: RivalWorks[], name: string, founded: [number, number]): IndustryCo {
  const r = works[0]!;
  const capital = Math.max(1, works.reduce((s, x) => s + x.invested, 0));
  const co = newCompany(state, name, capital, 0, 'half', founded);
  delete co.cost;
  delete co.officerPay;
  co.owner = r.owner;
  co.block = Math.round(co.shares * (BLOCK_LEAST + BLOCK_SPAN * hash(`${state.seed}|block|${r.kind}|${r.city}`)));
  co.treasury = Math.round(capital * PURSE);
  for (const x of works) {
    x.co = co.id;
    x.books ??= [];
  }
  (state.otherCos ??= []).push(co);
  return co;
}

/** Works of a town's own that would make one company: all that a company on the record had there, or else a single works. */
interface Prospect { works: LocalWorks[]; city: string; value: number; earn: number; known?: Named }

/** The towns' own works worth making companies of, the largest first. */
function largest(state: RailGameState): Prospect[] {
  const ctx = theirContext(state, worldOf(state));
  const all: Prospect[] = [];
  for (const c of onMapCities(worldOf(state).scenario.cities)) for (const w of localWorksAt(state, c.id, ctx)) {
    const known = namedFor(state, w);
    let p = known && all.find((x) => x.known === known);
    if (!p) all.push(p = { works: [], city: c.id, value: 0, earn: 0, ...(known ? { known } : {}) });
    p.works.push(w);
    p.value += w.value;
    p.earn += w.earn;
  }
  return all.filter((p) => p.earn > 0 && p.value >= LISTING_SIZE).sort((a, b) => b.value - a.value || (a.city < b.city ? -1 : 1));
}

/** Make a company of a town's own works, with a year of accounts and a price on the Exchange. Mutates the state. */
function floatLocal(state: RailGameState, p: Prospect): IndustryCo {
  const world = worldOf(state);
  const { city, known } = p;
  const town = townName(state, city);
  const kind = p.works[0]!.kind;
  const founded: [number, number] = [known?.founded ?? state.year - 8 - Math.floor(12 * hash(`${city}|${kind}|founded`)), 1];
  const owner = known?.owner ?? townOwners(state, city);
  const works = p.works.map((w): RivalWorks => {
    const id = state.nextRivalWorks ?? 1;
    state.nextRivalWorks = id + 1;
    const name = known ? `${known.name.replace(/( Iron)? Company$/, '')} ${w.name.slice(town.length + 1)}`.slice(0, 48) : w.name;
    return {
      id, kind: w.kind, city, name, owner, size: w.size, building: 0, yield: 1, invested: Math.round(w.invested), founded,
      earn: Math.round(w.earn / 12), plant: w.plant ?? [], local: true, localHands: w.hands, books: [],
    };
  });
  (state.rivalWorks ??= []).push(...works);
  const co = incorporate(state, works, known?.name ?? nameFor(kind, town), founded);
  // The year just past, as its accounts would have it.
  const ctx = theirContext(state, world);
  for (let back = 12; back >= 1; back--) {
    const at = state.year * 12 + state.month - 1 - back;
    const [year, month] = [Math.floor(at / 12), (at % 12) + 1];
    const row: CompanyMonth = { year, month, revenue: 0, net: 0, treasury: co.treasury };
    for (const r of works) {
      const b = bookOf(planWorks({ ...ctx, month }, asWorks(r)), year, month);
      r.books!.push(b);
      row.revenue += b.revenue;
      row.net += b.net;
    }
    if (month === 6 || month === 12) row.others = Math.max(0, Math.round(p.earn / 4));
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
  for (const p of [...all.filter((x) => x.known), ...all.filter((x) => !x.known)].slice(0, OPENING).sort((a, b) => b.value - a.value)) floatLocal(state, p);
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
  const { network } = worldOf(state);
  for (const r of newcomers(state)) {
    const age = (state.year - r.founded[0]) * 12 + state.month - r.founded[1];
    if (r.co !== undefined || r.sale || r.building > 0 || age < 12 || r.earn <= 0 || rivalValue(r) < LISTING_SIZE) continue;
    const co = incorporate(state, [r], nameFor(r.kind, network.cities.get(r.city)?.name ?? r.city), r.founded);
    logCompany(co, state, `The ${r.owner} make a company of ${r.name}.`);
  }
  if (state.month === 1 && otherCosOf(state).length < FEW) {
    const p = largest(state)[0];
    if (p) floatLocal(state, p);
  }
  // A baron has his own rule for his companies: see baronIndustry.ts.
  for (const co of otherCosOf(state)) if (!co.baron) co.payout = co.treasury > co.capital * plenty(boldness(state, co)) ? 'all' : 'half';
}

/** What a works fetches when creditors sell it. */
export const auctionPrice = (w: Works): number => Math.round(worksValue(w) * SALE_DISCOUNT * 0.7);

/**
 * The works of a company that has failed. Its creditors take them, keep them
 * going, and sell them for what they were knocked down at. Anyone may have one
 * at that price for some months, and then the capitalists do. Mutates the
 * state.
 */
export function toCreditors(state: RailGameState, co: IndustryCo): void {
  const mine = (state.industries ?? []).filter((w) => w.co === co.id);
  if (mine.length) {
    state.industries = state.industries!.filter((w) => w.co !== co.id);
    (state.rivalWorks ??= []).push(...mine.map((w) => asTheirs(state, w, '')));
  }
  const until = monthIndex(state.year, state.month) + FORCED_MONTHS;
  for (const r of rivalWorksOf(state)) if (r.co === co.id) {
    r.sale = { price: Math.round(auctionPrice(asWorks(r)) / 1000) * 1000, until };
    r.owner = `creditors of ${firmName(co)}`;
    delete r.co;
    delete r.books;
    delete r.bonds;
  }
}
