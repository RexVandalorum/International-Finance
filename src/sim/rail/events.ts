import { densityKey, overloadShare } from './operations';
import { strikeTrait } from './traits';
import { strikeFactor } from './works';
import type { Rng } from '../rng';
import { PLAYER } from './control';
import { hash, wageLevel, wagePressure, wreckFactor } from './executives';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The world outside the boardroom: the 1865–1880 timeline of panics, fires
// and strikes, and the accidents and walkouts that can strike any line.

/** A historical event, fired once in its month. Effects mutate the state. */
interface TimelineEvent {
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

/** Push business conditions toward a level for some months. */
function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

const TIMELINE: TimelineEvent[] = [
  {
    id: 'overend', year: 1866, month: 5,
    run: (s, news) => {
      s.market *= 0.92;
      news.push({ kind: 'event', text: 'Overend, Gurney and Company fails in London. British money pulls back from American railroad bonds and shares slip.' });
    },
  },
  {
    id: 'erie-war', year: 1868, month: 3,
    run: (s, news) => {
      // Drew prints Erie shares into Vanderbilt's buying, as in the Erie War.
      const erie = s.companies['erie'];
      const raider = Object.entries(erie?.stakes ?? {}).filter(([k]) => k !== erie!.controller && k !== 'board').sort((a, b) => b[1] - a[1])[0];
      if (!erie || erie.controller === PLAYER || !raider || raider[1] < erie.shares * 0.05) return;
      const n = Math.round(erie.shares * 0.3);
      const cost = Math.min(n * erie.price * 0.8, s.baronCash[raider[0]] ?? 0);
      const bought = Math.floor(cost / (erie.price * 0.8));
      erie.shares += n;
      erie.treasury += cost;
      erie.stakes[raider[0]] = raider[1] + bought;
      s.baronCash[raider[0]] = (s.baronCash[raider[0]] ?? 0) - cost;
      erie.price = Math.max(2, Math.round(erie.price * 0.8 * 8) / 8);
      delete s.raids[raider[0]];
      news.push({ kind: 'event', text: `The Erie War. The Erie's directors print ${n.toLocaleString('en-US')} new shares through convertible bonds and sell them into the buying. They flee to Jersey City with $${Math.round(cost / 1e6)} million and a bought judge on each side of the Hudson.` });
    },
  },
  {
    id: 'golden-spike', year: 1869, month: 5,
    run: (s, news) => {
      trend(s, 1.06, 1.05, 10);
      news.push({ kind: 'event', text: 'The golden spike is driven at Promontory Summit. The Union Pacific and Central Pacific meet, and Chicago becomes the gateway to the Pacific.' });
    },
  },
  {
    id: 'black-friday', year: 1869, month: 9,
    run: (s, news) => {
      s.market *= 0.85;
      s.economy = Math.max(0.8, s.economy - 0.04);
      news.push({ pop: 'panic', kind: 'event', text: 'Black Friday. Gould and Fisk\'s corner in gold breaks when the Treasury sells $4 million. Brokers fail across Wall Street and railroad shares fall with them.' });
    },
  },
  {
    id: 'franco-prussian', year: 1870, month: 8,
    run: (s, news) => {
      trend(s, 1.07, 1.03, 12);
      news.push({ kind: 'event', text: 'France and Prussia are at war. Europe wants American grain, and the trunk lines run full.' });
    },
  },
  {
    id: 'chicago-fire', year: 1871, month: 10,
    run: (s, news) => {
      const { network } = worldOf(s);
      for (const rr of network.scenario.railroads) {
        if (!rr.segments.some((seg) => seg.from === 'chicago' || seg.to === 'chicago')) continue;
        s.companies[rr.id]!.treasury -= 150_000;
      }
      s.market *= 0.95;
      news.push({ kind: 'event', text: 'The Great Chicago Fire burns for three days. Depots, freight houses and grain elevators are lost, and every road into the city pays to rebuild.' });
    },
  },
  {
    id: 'tariff-cut', year: 1872, month: 6,
    run: (s, news) => {
      if (s.tariff === 'reduced') return;
      s.tariff = 'reduced';
      news.push({ kind: 'politics', text: 'Congress cuts the tariff by a tenth, iron included. New track costs a little less.' });
    },
  },
  {
    id: 'credit-mobilier', year: 1872, month: 9,
    run: (s, news) => {
      s.market *= 0.95;
      s.notoriety = Math.min(100, s.notoriety + (s.notoriety > 30 ? 10 : 0));
      news.push({ kind: 'event', text: 'The Sun exposes Crédit Mobilier: Union Pacific insiders paid themselves through a construction company and handed shares to congressmen. Every railroad financier is under suspicion.' });
    },
  },
  {
    id: 'panic-1873', year: 1873, month: 9,
    run: (s, news) => {
      s.market *= 0.7;
      s.economy = Math.max(0.72, s.economy - 0.08);
      s.creditCrunch = 18;
      trend(s, 0.8, 0.8, 60);
      if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
      news.push({ pop: 'panic', kind: 'event', text: 'Panic. Jay Cooke and Company closes its doors over the Northern Pacific\'s bonds, and the Stock Exchange shuts for ten days. Banks call their loans, and the bond market is closed to all but the strongest roads.' });
    },
  },
  {
    id: 'wage-cuts', year: 1874, month: 1,
    run: (s, news) => {
      for (const c of Object.values(s.companies)) if (c.controller !== PLAYER) c.wages = 'cut';
      news.push({ kind: 'event', text: 'The trunk lines cut wages by a tenth to meet the depression. The brakemen and firemen grumble, but there are men waiting for every job.' });
    },
  },
  {
    id: 'tariff-restored', year: 1875, month: 3,
    run: (s, news) => {
      if (s.tariff === 'war') return;
      s.tariff = 'war';
      news.push({ kind: 'politics', text: 'With the Treasury short of revenue in the depression, Congress restores the duties it cut in 1872. Iron is dear again.' });
    },
  },
  {
    id: 'great-strike', year: 1877, month: 7,
    run: (s, news) => {
      let hit = 0;
      for (const c of Object.values(s.companies)) {
        if (c.wages !== 'cut') continue;
        c.strike = Math.max(c.strike ?? 0, 2);
        hit++;
      }
      news.push({ kind: 'event', text: `The Great Railroad Strike. It starts at Martinsburg on the B&O over another wage cut and spreads to Pittsburgh, Buffalo and Chicago. Militia fire on crowds and the Pennsylvania's roundhouse burns. ${hit} lines that cut wages are stopped.` });
    },
  },
  {
    id: 'resumption', year: 1879, month: 1,
    run: (s, news) => {
      s.creditCrunch = 0;
      trend(s, 1.07, 1.12, 18);
      news.push({ kind: 'event', text: 'The Treasury resumes paying gold for greenbacks. The depression is over, and money comes back to railroad shares.' });
    },
  },
];

/** Fire this month's historical events. */
export function timeline(state: RailGameState, news: RailNews[]): void {
  if (worldOf(state).scenario.id !== 'trunk-lines-1865') return;
  // A sandbox may be played without the events of history.
  if (state.sandbox && !state.sandbox.history) return;
  for (const e of TIMELINE) {
    if (e.year === state.year && e.month === state.month && !state.events.includes(e.id)) {
      state.events.push(e.id);
      e.run(state, news);
    }
  }
}

/** Monthly chance of a collision on a road whose single track is entirely over capacity. */
export const COLLISION_CHANCE = 0.15;

/** Monthly chance of a wreck on a line in this condition. */
export function wreckChance(condition: number): number {
  return Math.max(0, 0.55 - condition) * 0.08;
}

/** Monthly chance your men walk out when wages are cut. */
export function strikeChance(state: RailGameState): number {
  return 0.015 + (state.economy < 0.95 ? 0.02 : 0);
}

/** Wrecks on worn track, and walkouts over cut wages. Mutates the state. */
export function accidents(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    const rr = network.railroads.get(id)!;
    if (c.strike && c.strike > 0) {
      c.strike -= 1;
      if (c.strike === 0 && c.controller === PLAYER) news.push({ kind: 'event', text: `The strike on your ${rr.short} peters out and the men drift back to work.` });
    } else if (c.controller === PLAYER && wagePressure(c) > 0 && rr.segments.length && rng.chance(strikeChance(state) * strikeFactor(state, id) * strikeTrait(state) * wagePressure(c))) {
      c.strike = 2 + Math.floor(rng.next() * 3);
      news.push({ pop: 'strike', kind: 'event', text: `The men strike on your ${rr.short} over ${wageLevel(c) < -0.02 ? 'the wage cut' : 'the way they are worked'}. Trains are stopped all along the line.` });
    }
    // Too many trains on one track make for missed meets and head-on collisions.
    if (rr.segments.length && rng.chance(COLLISION_CHANCE * overloadShare(state.density, rr) * wreckFactor(c))) {
      const cost = Math.round((80_000 + rng.next() * 120_000) / 1000) * 1000;
      c.treasury -= cost;
      const load = (s: { from: string; to: string }) => state.density[densityKey(id, s.from, s.to)] ?? 0;
      const crowded = rr.segments.filter((s) => !s.double).sort((a, b) => load(b) - load(a))[0] ?? rr.segments[0]!;
      const yours = c.controller === PLAYER ? 'your ' : 'the ';
      news.push({ ...(c.controller === PLAYER ? { pop: 'wreck' as const } : {}), kind: 'event', railroad: id, text: `A head-on collision on ${yours}${rr.short} between ${network.cities.get(crowded.from)!.name} and ${network.cities.get(crowded.to)!.name}: two trains met on the single track where a meet order went astray. Damages cost $${cost.toLocaleString('en-US')}.` });
      if (c.controller === PLAYER) state.notoriety = Math.min(100, state.notoriety + 3);
    } else if (rr.segments.length && rng.chance(wreckChance(c.condition) * wreckFactor(c))) {
      const cost = Math.round((50_000 + rng.next() * 100_000) / 1000) * 1000;
      c.treasury -= cost;
      const seg = rr.segments[Math.floor(rng.next() * rr.segments.length)]!;
      const where = network.cities.get(rng.chance(0.5) ? seg.from : seg.to)!.name;
      const yours = c.controller === PLAYER ? 'your ' : 'the ';
      news.push({ ...(c.controller === PLAYER ? { pop: 'wreck' as const } : {}), kind: 'event', text: `A wreck on ${yours}${rr.short} near ${where}: rotten ties spread the rails under an express. Damages and repairs cost $${cost.toLocaleString('en-US')}.` });
      if (c.controller === PLAYER) state.notoriety = Math.min(100, state.notoriety + 3);
      // Men killed on a road that skimps on safety do not go quietly back to work.
      if (c.controller === PLAYER && wreckFactor(c) >= 1.25 && !(c.strike ?? 0) && hash(`${state.seed}|${id}|${state.year}|${state.month}|walkout`) < INJURY_STRIKE) {
        c.strike = 1 + Math.floor(hash(`${state.seed}|${id}|${state.year}|${state.month}|walkout-len`) * 2);
        news.push({ pop: 'strike', kind: 'event', railroad: id, text: `The trainmen of your ${rr.short} walk out over the men killed near ${where}. They say the road will not pay for brakes or watchmen, and they will not run it until it does.` });
      }
    }
  }
}

/** Chance the men walk out after a wreck on a road that skimps on safety. */
export const INJURY_STRIKE = 0.35;

/** How a strike cuts a line's working this month: 1 is a normal month. */
export function strikeEffect(strike: number | undefined): number {
  return strike && strike > 0 ? 0.35 : 1;
}

/** Cut wages save this much of the running costs. */
export const WAGE_CUT_SAVING = 0.08;
