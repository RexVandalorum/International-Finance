import { bondLedger } from './banks';
import { PLAYER } from './control';
import type { Executive, Post } from './executives';
import { quashCost } from './legal';
import { citiesServed } from './network';
import { densityKey, SINGLE_CAPACITY } from './operations';
import { plantOf, upgradeProblem, upgradeQuote, worldOf, type RailGameState, type RailNews } from './railGame';
import { asBudget, frontier, generationAt, RAIL_HEADROOM } from './technology';
import { WORK_KINDS, WORKS, workCost, worksGain, workProblem } from './works';
import { cur } from './money';

// Good officers write to you. A capable chief engineer points out the stretch
// of single track the trains queue for; a capable superintendent the city
// where a yard or an elevator would pay; a treasurer the dear bonds that
// could be called in; counsel the warrant that a judge could quash. A
// mediocre officer keeps his head down and says nothing.

/** Officers below this skill offer no advice. */
export const ADVICE_SKILL = 0.6;
/** Months before an officer writes again, and before the same advice is repeated. */
export const ADVICE_GAP = 4;
export const ADVICE_REPEAT = 12;
/** Tons and passengers a month over a stretch that make a second track worth having: most of what a single track carries with the engines of 1865. */
export const BUSY_DENSITY = 0.8 * SINGLE_CAPACITY;
/** A bond issue at this rate or more is worth calling in when the treasury is flush. */
export const DEAR_RATE = 0.07;

const money = (n: number) => `${cur()}${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}`;

interface Advice {
  key: string;
  tab: NonNullable<RailNews['tab']>;
  text: string;
}

const turnOf = (state: RailGameState) => state.year * 12 + state.month;

function engineerAdvice(state: RailGameState, id: string, e: Executive): Advice[] {
  const { network } = worldOf(state);
  const rr = network.railroads.get(id)!;
  const c = state.companies[id]!;
  const name = (x: string) => network.cities.get(x)?.name ?? x;
  const out: Advice[] = [];
  const plant = plantOf(state, id);
  const busyAt = BUSY_DENSITY * plant.capacity;
  const busy = rr.segments
    .filter((s) => !s.double && (state.density[densityKey(id, s.from, s.to)] ?? 0) >= busyAt && !upgradeProblem(state, id, s.from, s.to, 'double'))
    .sort((a, b) => (state.density[densityKey(id, b.from, b.to)] ?? 0) - (state.density[densityKey(id, a.from, a.to)] ?? 0));
  const s = busy[0];
  if (s) {
    const d = state.density[densityKey(id, s.from, s.to)] ?? 0;
    out.push({
      key: `${id}:double:${s.from}-${s.to}`,
      tab: 'construction',
      text: `${e.name}, chief engineer of the ${rr.short}, writes that ${Math.round(d / 1000).toLocaleString('en-US')} thousand tons and passengers a month now crowd the single track from ${name(s.from)} to ${name(s.to)}. ${d > SINGLE_CAPACITY * plant.capacity ? 'Trains wait hours on the sidings, shippers are going elsewhere, and he fears a collision.' : 'Before long the trains will be waiting on the sidings.'} He recommends a second track, about ${money(upgradeQuote(state, id, s.from, s.to, 'double'))}.`,
    });
  }
  // Heavy engines on light iron: they must run slow and short until the line is relaid.
  if (plant.tech.engines > plant.rails + RAIL_HEADROOM + 0.05) {
    out.push({ key: `${id}:rails`, tab: 'construction', text: `${e.name}, chief engineer of the ${rr.short}, reports that the new engines are too heavy for the iron rails: they break them, and must be run light and slow. He asks that the busiest divisions be relaid with steel.` });
  }
  if (asBudget(c.facilities) <= 1 && plant.tech.shops < frontier('shops', state.year) - 0.8) {
    out.push({ key: `${id}:shops`, tab: 'railroads', text: `${e.name}, chief engineer of the ${rr.short}, writes that the road still works with ${generationAt('shops', plant.tech.shops).name.toLowerCase()} while its rivals have ${generationAt('shops', frontier('shops', state.year)).name.toLowerCase()}. He asks for money for new shops and stations.` });
  }
  if (c.condition < 0.6 && c.maintenance !== 'improve') {
    out.push({ key: `${id}:condition`, tab: 'railroads', text: `${e.name}, chief engineer of the ${rr.short}, warns that the track and engines are down to ${Math.round(c.condition * 100)} out of 100. He asks for more money for maintenance before there is a wreck.` });
  }
  return out;
}

function superintendentAdvice(state: RailGameState, id: string, e: Executive): Advice[] {
  const { network } = worldOf(state);
  const rr = network.railroads.get(id)!;
  const c = state.companies[id]!;
  if (c.results.length < 6) return [];
  const tech = plantOf(state, id).tech;
  const best0 = frontier('engines', state.year);
  if (asBudget(c.equipment) <= 1 && tech.engines < best0 - 0.8) {
    return [{ key: `${id}:engines`, tab: 'railroads', text: `${e.name}, superintendent of the ${rr.short}, writes that the road's ${generationAt('engines', tech.engines).name.toLowerCase()} cannot keep up with the ${generationAt('engines', best0).name.toLowerCase()} the builders now sell. Shippers are noticing, and so are the men. He asks for money to buy new.` }];
  }
  let best: { city: string; kind: (typeof WORK_KINDS)[number]; gain: number; cost: number } | null = null;
  for (const city of citiesServed(rr)) {
    for (const kind of WORK_KINDS) {
      if (workProblem(state, id, city, kind)) continue;
      const gain = worksGain(state, id, city, kind);
      const cost = workCost(state, id, city, kind);
      // Worth it when it pays back well inside the usual term.
      if (gain * WORKS[kind].payback < cost * 0.95) continue;
      if (!best || gain > best.gain) best = { city, kind, gain, cost };
    }
  }
  if (!best) return [];
  const where = network.cities.get(best.city)?.name ?? best.city;
  return [{
    key: `${id}:work:${best.city}:${best.kind}`,
    tab: 'construction',
    text: `${e.name}, superintendent of the ${rr.short}, recommends ${WORKS[best.kind].label.toLowerCase()} at ${where}. He reckons it would bring in or save about ${money(best.gain)} a year, for about ${money(best.cost)}.`,
  }];
}

function treasurerAdvice(state: RailGameState, id: string, e: Executive): Advice[] {
  const { network } = worldOf(state);
  const rr = network.railroads.get(id)!;
  const c = state.companies[id]!;
  if (c.treasury < 0) {
    return [{ key: `${id}:overdrawn`, tab: 'railroads', text: `${e.name}, treasurer of the ${rr.short}, reports the treasury ${money(-c.treasury)} overdrawn. He advises selling bonds or passing the dividend before the banks call the floating debt.` }];
  }
  const dear = bondLedger(c).filter((l) => l.index >= 0 && l.rate >= DEAR_RATE).sort((a, b) => b.rate - a.rate)[0];
  if (dear && c.treasury > dear.amount * 1.5) {
    return [{ key: `${id}:dear:${dear.index}`, tab: 'railroads', text: `${e.name}, treasurer of the ${rr.short}, points out that the ${(dear.rate * 100).toFixed(1)}% bonds sold through ${dear.underwriter} cost ${money(dear.amount * dear.rate)} a year, and the treasury could call them in. See the bonds on the road's Finances tab.` }];
  }
  return [];
}

function counselAdvice(state: RailGameState, id: string, e: Executive): Advice[] {
  const rr = worldOf(state).network.railroads.get(id)!;
  const w = state.legal?.warrants[0];
  if (!w) return [];
  return [{ key: `warrant:${w.state}`, tab: 'politics', text: `${e.name}, counsel to the ${rr.short}, advises that a friendly ${w.state} judge could quash the warrant against you for about ${money(quashCost(w.state))}. Until then you cannot work the ${w.state} legislature.` }];
}

const ADVISERS: Partial<Record<Post, (state: RailGameState, id: string, e: Executive) => Advice[]>> = {
  engineer: engineerAdvice,
  superintendent: superintendentAdvice,
  treasurer: treasurerAdvice,
  counsel: counselAdvice,
};

/** Capable officers on your roads write with advice now and then. Mutates the state. */
export function adviceMonth(state: RailGameState, news: RailNews[]): void {
  const now = turnOf(state);
  const seen = (state.advised ??= {});
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0 || !c.execs) continue;
    for (const [post, advise] of Object.entries(ADVISERS) as [Post, NonNullable<(typeof ADVISERS)[Post]>][]) {
      const e = c.execs[post];
      if (!e || e.self || e.skill < ADVICE_SKILL) continue;
      const officer = `${id}:${post}`;
      if (now - (seen[officer] ?? -Infinity) < ADVICE_GAP) continue;
      const a = advise(state, id, e).find((x) => now - (seen[x.key] ?? -Infinity) >= ADVICE_REPEAT);
      if (!a) continue;
      seen[officer] = now;
      seen[a.key] = now;
      news.push({ kind: 'advice', tab: a.tab, railroad: id, text: a.text });
    }
  }
}
