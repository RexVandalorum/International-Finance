import { interestLevel } from './regionMarkets';
import { bondLedger } from './banks';
import { PLAYER } from './control';
import type { Executive, Post } from './executives';
import { quashCost } from './legal';
import { segmentDensity, SINGLE_CAPACITY } from './operations';
import { plantOf, upgradeProblem, upgradeQuote, worldOf, type RailGameState, type RailNews } from './railGame';
import { asBudget, frontier, generationAt, RAIL_HEADROOM } from './technology';
import { coin } from './money';

// Good officers write to you. A capable chief engineer points out the stretch
// of single track the trains queue for; a capable superintendent the engines
// the builders sell that his road lacks; a treasurer the costly bonds that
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

const money = (n: number) => `${coin(Math.round(n / 1000) * 1000)}`;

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
    .filter((s) => !s.double && segmentDensity(state.density, id, s) >= busyAt && !upgradeProblem(state, id, s.from, s.to, 'double'))
    .sort((a, b) => segmentDensity(state.density, id, b) - segmentDensity(state.density, id, a));
  const s = busy[0];
  if (s) {
    const d = segmentDensity(state.density, id, s);
    out.push({
      key: `${id}:double:${s.from}-${s.to}`,
      tab: 'construction',
      text: `${e.name}, chief engineer of the ${rr.short}, writes that ${Math.round(d / 1000).toLocaleString('en-US')} thousand tons and passengers a month now crowd the single track from ${name(s.from)} to ${name(s.to)}. ${d > SINGLE_CAPACITY * plant.capacity ? 'Trains wait hours on the sidings, shippers are going elsewhere, and he fears a collision.' : 'Before long the trains will be waiting on the sidings.'} He recommends a second track, about ${money(upgradeQuote(state, id, s.from, s.to, 'double'))}.`,
    });
  }
  // Heavy engines on light iron: they must run slow and short until the line is relaid.
  if (plant.tech.engines > plant.rails + RAIL_HEADROOM + 0.05) {
    out.push({ key: `${id}:rails`, tab: 'construction', text: `${e.name}, chief engineer of the ${rr.short}, reports that the new engines are too heavy for the iron rails. They break them, and must be run light and slow. He asks that the busiest divisions be relaid with steel.` });
  }
  if (asBudget(c.facilities) <= 1 && plant.tech.shops < frontier('shops', state.year) - 0.8) {
    out.push({ key: `${id}:shops`, tab: 'railroads', text: `${e.name}, chief engineer of the ${rr.short}, writes that the road still works with ${generationAt('shops', plant.tech.shops, state.year).name.toLowerCase()} while its rivals have ${generationAt('shops', frontier('shops', state.year), state.year).name.toLowerCase()}. He asks for money for new shops and stations.` });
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
    return [{ key: `${id}:engines`, tab: 'railroads', text: `${e.name}, superintendent of the ${rr.short}, writes that the road's ${generationAt('engines', tech.engines, state.year).name.toLowerCase()} cannot keep up with the ${generationAt('engines', best0, state.year).name.toLowerCase()} the builders now sell. Shippers are noticing, and so are the men. He asks for money to buy new.` }];
  }
  // Works along the line are the chief engineer's now: he builds them on his budget and asks for the rest.
  return [];
}

function treasurerAdvice(state: RailGameState, id: string, e: Executive): Advice[] {
  const { network } = worldOf(state);
  const rr = network.railroads.get(id)!;
  const c = state.companies[id]!;
  if (c.treasury < 0) {
    return [{ key: `${id}:overdrawn`, tab: 'railroads', text: `${e.name}, treasurer of the ${rr.short}, reports the treasury ${money(-c.treasury)} overdrawn. He advises selling bonds or passing the dividend before the banks call the floating debt.` }];
  }
  const dear = bondLedger(c).filter((l) => l.index >= 0 && l.rate >= DEAR_RATE * interestLevel(state)).sort((a, b) => b.rate - a.rate)[0];
  if (dear && c.treasury > dear.amount * 1.5) {
    return [{ key: `${id}:dear:${dear.index}`, tab: 'railroads', text: `${e.name}, treasurer of the ${rr.short}, points out that the ${(dear.rate * 100).toFixed(1)}% bonds sold through ${dear.underwriter} cost ${money(dear.amount * dear.rate)} a year, and the treasury could call them in. See the bonds on the road's Finances tab.` }];
  }
  return [];
}

function counselAdvice(state: RailGameState, id: string, e: Executive): Advice[] {
  const rr = worldOf(state).network.railroads.get(id)!;
  const w = state.legal?.warrants[0];
  if (!w) return [];
  return [{ key: `warrant:${w.state}`, tab: 'politics', text: `${e.name}, counsel to the ${rr.short}, advises that a friendly ${w.state} judge could quash the warrant against you for about ${money(quashCost(state, w.state))}. Until then you cannot work the ${w.state} legislature.` }];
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
