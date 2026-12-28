import { trackPrice } from './railPrice';
import { buildingMood, rivalTerms } from './credit';
import { bondOffer, CHARTER_COST, CHARTER_MONTHS, DEFAULT_SPEC, MAX_SURVEY_MILES, rivalRoute, surveyProblem, type BuildSpec } from './building';
import { isBritain, isGermany, isJapan } from './era';
import { newRoadGauge } from './gaugeDay';
import { chartersNeeded, besideState } from './charters';
import { BOARD, PLAYER } from './control';
import { hash } from './executives';
import { usualCoupon } from './creditRule';
import { interestLevel } from './regionMarkets';
import { bondRoom, openingRate, PAR, PAYOUT, shortName, trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { baronActive } from './rivals';
import type { Baron, City, RailScenario } from './types';
import { coin } from './money';
import { onMapCities } from './edgeTowns';
import { keptForState } from './wantedLines';

// New companies founded by others: the barons put their money into fresh roads, and the towns
// left off the map get up local companies of their own. Most of all when the map is empty.
// The chances are drawn from the game's seed and the date, not the running dice, so the rest of
// the month falls as it would have.

/** Most new roads a game sees founded by others. */
export const MAX_PROMOTED = 24;

function luck(state: RailGameState, what: string): number {
  return hash(`${state.seed}|promote|${state.year}|${state.month}|${what}`);
}

/** Miles as the crow flies. */
export function crow(a: City, b: City): number {
  const r = Math.PI / 180;
  const x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 3959;
}

/** Chance this year that someone founds a new road: high on an empty map, slight on a full one. */
export function foundingChance(roads: number): number {
  return Math.max(0.08, Math.min(0.9, 0.9 - roads * 0.07));
}

/** The best line out of a city to a neighbour no road yet joins it to: big towns, short miles. */
function bestLine(state: RailGameState, from: City, roadId?: string): { to: string; miles: number; cost: number } | null {
  const { network } = worldOf(state);
  const linked = new Set<string>();
  for (const rr of network.railroads.values()) for (const s of rr.segments) {
    if (s.from === from.id) linked.add(s.to);
    if (s.to === from.id) linked.add(s.from);
  }
  for (const p of state.projects) {
    if (p.from === from.id) linked.add(p.to);
    if (p.to === from.id) linked.add(p.from);
  }
  const rr = roadId ? network.railroads.get(roadId) : undefined;
  let best: { to: string; miles: number; cost: number; score: number; spec: BuildSpec } | null = null;
  const near = onMapCities(network.cities.values()).filter((c) => c.id !== from.id && !linked.has(c.id)).map((c) => ({ c, d: crow(from, c) })).filter((x) => x.d >= 15 && x.d <= MAX_SURVEY_MILES * 0.8).sort((a, b) => a.d - b.d).slice(0, 10);
  for (const { c } of near) {
    if (rr && surveyProblem(network, rr, state.projects, from.id, c.id, state.year)) continue;
    if (besideState(state, { from: from.id, to: c.id }) || keptForState(state, roadId ?? '', from.id, c.id)) continue;
    // The promoters take whichever of the Air Line, the villages or every hamlet pays best.
    const route = rivalRoute(network, from.id, c.id, DEFAULT_SPEC, state.year, trackPrice(state, 'line', [from.id, c.id]));
    if (!route) continue;
    const s = route.survey;
    if (s.barred || s.miles > MAX_SURVEY_MILES) continue;
    const score = Math.sqrt(from.population * c.population) / Math.round(s.miles - s.towns.extraMiles);
    if (!best || score > best.score) best = { to: c.id, miles: s.miles, cost: s.cost, score, spec: route.spec };
  }
  return best;
}

/** A name for a road between two towns, as the promoters of the day would have it. */
function roadName(state: RailGameState, a: City, b: City): string {
  const taken = new Set([...worldOf(state).network.railroads.values()].map((r) => r.name));
  const word = isBritain(state.scenarioId) || isJapan(state.scenarioId) ? 'Railway' : 'Railroad';
  const forms = isJapan(state.scenarioId)
    ? [`${a.name}-${b.name} Railway`, `${b.name}-${a.name} Railway`, `${a.name} and ${b.name} Railway`]
    : isGermany(state.scenarioId)
    ? [`${a.name}-${b.name} Railroad`, `${b.name}-${a.name} Railroad`, `${a.name}-${b.name} Joint Stock Railroad`]
    : isBritain(state.scenarioId)
    ? [`${a.name} and ${b.name} Railway`, `${a.name} and ${b.name} Junction Railway`, `${a.name}, ${b.name} and Direct Railway`, `${b.name} and ${a.name} Railway`]
    : [`${a.name} & ${b.name} Railroad`, `${a.name} and ${b.name} Rail Road`, `${a.name}, ${b.name} & Western Railroad`, `${b.name} & ${a.name} Railroad`];
  return forms.find((n) => !taken.has(n)) ?? `${a.name} & ${b.name} ${word} No. ${state.nextId}`;
}

/** Once a year, in April (twice on a thin map), someone may found a new road; and the roads others have founded push on a line. Mutates the state. */
export function promotersMonth(state: RailGameState, scenario: RailScenario, news: RailNews[]): void {
  // Every April; on a thin map, every October too.
  if (state.month !== 4 && !(state.month === 10 && Object.keys(state.companies).length < 8)) return;
  extendFounded(state, news);
  const promoted = state.founded.filter((r) => r.control !== 'Founded by you').length;
  if (promoted >= MAX_PROMOTED) return;
  const roads = Object.keys(state.companies).length;
  // Where credit follows earnings, fewer men come forward with a new road while money is tight.
  if (luck(state, 'found') >= foundingChance(roads) * buildingMood(state)) return;
  // A baron with the money puts it up; otherwise the towns raise it among themselves.
  const backers = scenario.barons.filter((b) => !b.firm && baronActive(state, b));
  foundRoad(state, news, luck(state, 'baron') < 0.65 ? backers : []);
}

/**
 * Someone charters a new road from a town that wants one: one of the barons
 * offered who has the money, or else the local men. Whether a road was
 * founded. Mutates the state.
 */
export function foundRoad(state: RailGameState, news: RailNews[], offered: Baron[], arriving = false, at?: { town: string; lead: string }): boolean {
  const { network } = worldOf(state);
  // The towns that most want a road: the biggest, the fewer roads they have.
  const served = new Map<string, number>();
  for (const rr of network.railroads.values()) for (const s of rr.segments) for (const c of [s.from, s.to]) served.set(c, (served.get(c) ?? 0) + 1);
  // A town answering a rival's line founds its own road from home; otherwise the towns most in want of one.
  const towns = at
    ? [network.cities.get(at.town)].filter((c): c is City => !!c && !c.edge)
    : [...network.cities.values()].filter((c) => !c.edge).sort((a, b) => b.population / (1 + (served.get(b.id) ?? 0)) - a.population / (1 + (served.get(a.id) ?? 0))).slice(0, 12);
  let from: City | undefined;
  let line: ReturnType<typeof bestLine> = null;
  // A man who has come to found a road tries the towns in turn until one has a line to build.
  const start = Math.floor(luck(state, arriving ? `town-${offered[0]?.id}` : 'town') * towns.length);
  for (let k = 0; k < (arriving ? towns.length : 1) && !line; k++) {
    from = towns[(start + k) % towns.length];
    line = from ? bestLine(state, from) : null;
  }
  if (!from || !line) return false;
  const to = network.cities.get(line.to)!;
  const capital = Math.max(300_000, Math.round((line.cost * 0.5) / 100_000) * 100_000);
  const backers = offered.filter((b) => (state.baronCash[b.id] ?? 0) >= capital * 0.6);
  const baron = backers.length ? backers[Math.floor(luck(state, 'which') * backers.length)]! : null;
  if (arriving && !baron) return false;
  const id = `own-${state.nextId++}`;
  const name = roadName(state, from, to);
  const shares = capital / PAR;
  const holder = baron ? baron.id : BOARD;
  const stake = Math.round(shares * (baron ? 0.5 : 0.15));
  if (baron) state.baronCash[baron.id] = (state.baronCash[baron.id] ?? 0) - stake * PAR;
  state.founded.push({
    id, name, short: shortName(name), gauge: newRoadGauge(state), chartered: state.year, control: baron ? `Founded by ${baron.name}` : 'Founded by local men',
    ...(baron ? { baron: baron.id } : {}), stock: capital, bonds: 0, insiders: stake / shares, condition: 1, segments: [],
    blurb: baron ? `A road ${baron.name} chartered in ${state.year} to join ${from.name} and ${to.name}.` : `A road the merchants of ${from.name} got up in ${state.year} to reach ${to.name}.`,
  });
  state.companies[id] = {
    shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [], rateIndex: openingRate(state), topFlows: [],
    controller: holder, stakes: { [holder]: stake }, condition: 1, maintenance: 'normal', payout: PAYOUT, meetingMonth: state.month,
    challenge: false, canvassed: false, treasury: capital, bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0, founded: true, floated: state.market,
  };
  startLine(state, id, holder, from.id, to.id, line, line.cost * 1.15 - capital);
  news.push({ kind: 'building', railroad: id, text: (at ? `${at.lead} ` : '') + (baron
    ? `${baron.name} charters the ${name} with ${`${coin(capital)}`} of stock, half of it his own, to build from ${from.name} to ${to.name}, ${line.miles} miles.`
    : `The merchants of ${from.name} charter the ${name}, ${coin(capital)} of stock, to build ${line.miles} miles to ${to.name}.`) });
  return true;
}

function startLine(state: RailGameState, id: string, owner: string, from: string, to: string, line: { miles: number; cost: number; spec?: BuildSpec }, borrow: number, rate = usualCoupon(interestLevel(state))): void {
  const states = chartersNeeded(state, id, from, to);
  const c = state.companies[id]!;
  c.treasury -= CHARTER_COST * states.length;
  // The bankers take construction bonds on the line, so the contractors are paid as they go.
  const bonds = Math.floor(Math.min(Math.max(0, borrow), bondRoom(c)) / 50_000) * 50_000;
  if (bonds > 0) {
    c.treasury += bonds;
    c.bonds += bonds;
    c.bondInterest += bonds * rate;
    c.constructionBonds += bonds;
  }
  state.projects.push({
    id: `p${state.nextId++}`, railroad: id, owner, from, to, miles: line.miles, cost: line.cost, spent: 0,
    stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, ...(states.length ? { states } : {}), ...(line.spec ? { spec: line.spec } : {}),
  });
}

/** Roads others founded, with their first line done and money in hand, push on a line from one end. */
function extendFounded(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const r of state.founded) {
    const c = state.companies[r.id];
    const rr = network.railroads.get(r.id);
    if (!c || !rr || c.controller === PLAYER || c.receivership > 0 || !rr.segments.length) continue;
    // A road with a route of its own (the Indiana schemes) keeps to it.
    if (state.indiana?.schemes[r.id]) continue;
    if (state.projects.some((p) => p.railroad === r.id)) continue;
    if (rr.segments.length >= 6 || luck(state, `extend-${r.id}`) >= 0.7) continue;
    const ends = [...new Set(rr.segments.flatMap((s) => [s.from, s.to]))];
    const from = network.cities.get(ends[Math.floor(luck(state, `end-${r.id}`) * ends.length)]!);
    if (!from) continue;
    const line = bestLine(state, from, r.id);
    // Only a road that earns its interest goes on building.
    const t = trailing(c.results);
    if (!line || t.net <= 0 || c.treasury < line.cost * 0.2) continue;
    // Where credit follows earnings, the bankers judge the extension as they would yours.
    const terms = rivalTerms(state, r.id);
    const offer = terms.credit ? bondOffer({ operatingIncome: t.gross - t.expenses, bondInterest: c.bondInterest, amount: Math.min(line.cost * 0.6, bondRoom(c)), market: state.market, buildingLeft: line.cost, constructionBonds: c.constructionBonds, ...terms }) : null;
    if (terms.credit && !offer && c.treasury < line.cost) continue;
    startLine(state, r.id, c.controller, from.id, line.to, line, terms.credit ? (offer ? line.cost * 0.6 : 0) : line.cost * 0.95, offer?.rate);
    news.push({ kind: 'building', railroad: r.id, text: `The ${rr.short} applies to carry its line on from ${from.name} to ${network.cities.get(line.to)!.name}, ${line.miles} miles.` });
  }
}
