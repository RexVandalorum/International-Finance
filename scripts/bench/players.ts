/** Three stand-in players for the balance bench. Each looks at the game once a
 * month, on the 2nd, and gives the orders a simple player of its kind would.
 * None is clever: they are there to show whether a plain way of playing can
 * get on, and how the rivals answer it, not to play well. */
import { worldOf, PAR, type RailAction, type RailGameState } from '../../src/sim/rail/railGame';
import { charterBondLimit, inCharterMonth, roadBondRoom } from '../../src/sim/rail/charterCredit';
import { survey, DEFAULT_SPEC, MIN_FOUNDING_CAPITAL } from '../../src/sim/rail/building';
import { canTakeControl } from '../../src/sim/rail/control';
import { command } from '../../src/sim/rail/scheduler';

export interface Player {
  orders(state: RailGameState): RailAction[];
  apply(state: RailGameState, action: RailAction): RailGameState;
}
export type Style = 'passive' | 'builder' | 'raider';

const apply = (state: RailGameState, action: RailAction) => command(state, action);
const monthly = (state: RailGameState) => state.clock.day === 2;
const miles = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const dy = (a.lat - b.lat) * 69, dx = (a.lon - b.lon) * 69 * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(dx, dy);
};

/** Holds his money and does nothing: the floor every other style should beat, and the game as the barons play it alone. */
const passive = (): Player => ({ orders: () => [], apply });

/**
 * Founds one road and, in its charter month, charters the best line the
 * treasury and its charter credit will pay for, selling bonds on the line
 * building for what the shares did not raise, as most founders did. Then he
 * extends it a line at a time from the treasury.
 */
const builder = (): Player => {
  let road: string | undefined;
  let lines = 0;
  let waitUntil = 0;
  return {
    apply,
    orders(state) {
      if (state.finished) return [];
      road ??= state.founded[0]?.id;
      const charterMonth = !!road && inCharterMonth(state, road);
      if (!monthly(state) && !charterMonth) return [];
      if (!road) {
        // Seven tenths of his money, or as much of it as the smallest stake a founder may hold needs, and as much again from the public, never less than a charter needs.
        const least = Math.ceil((MIN_FOUNDING_CAPITAL * 0.06) / PAR) * PAR;
        const capital = Math.floor(Math.min(state.cash * 0.95, Math.max(state.cash * 0.7, least)) / PAR) * PAR;
        const mine = capital / PAR;
        const publicShares = Math.max(mine, MIN_FOUNDING_CAPITAL / PAR - mine);
        if (mine < (mine + publicShares) * 0.06) return [];
        return [{ type: 'found', name: 'Bench Line Railroad', capital, publicShares }];
      }
      const c = state.companies[road];
      if (!c || c.controller !== 'player' || lines >= 8) return [];
      const building = state.projects.filter((p) => p.railroad === road).reduce((t, p) => t + Math.max(0, p.cost - p.spent), 0);
      if (charterMonth && building > c.treasury) {
        const amount = Math.floor(Math.min(roadBondRoom(state, road), (building - c.treasury) * 1.05) / 10_000) * 10_000;
        return amount > 0 && lines === 1 ? [{ type: 'issueBonds', railroad: road, amount }] : [];
      }
      if (building > 0) return [];
      // Surveying is slow, so after finding nothing he looks again only twice a year.
      const now = state.year * 12 + state.month;
      if (now < waitUntil) return [];
      const credit = charterMonth ? Math.min(charterBondLimit(state, road) ?? 0, c.shares * PAR) : 0;
      const pick = nextLine(state, road, c.treasury + credit);
      if (!pick) { if (!charterMonth) waitUntil = now + 6; return []; }
      lines++;
      return [{ type: 'charter', railroad: road, from: pick[0], to: pick[1] }];
    },
  };
};

/** The best line his treasury will pay for: from a town his road reaches (any two towns for the first), to a town it does not, by people served per mile. */
function nextLine(state: RailGameState, road: string, treasury: number): [string, string] | undefined {
  const { network } = worldOf(state);
  const towns = [...network.cities.values()].filter((t) => !t.edge && t.population > 0);
  const reached = new Set<string>();
  for (const s of network.railroads.get(road)?.segments ?? []) { reached.add(s.from); reached.add(s.to); }
  const big = [...towns].sort((a, b) => b.population - a.population).slice(0, 120);
  const froms = reached.size ? towns.filter((t) => reached.has(t.id)) : big;
  const pairs: { from: string; to: string; score: number }[] = [];
  for (const a of froms) for (const b of big) {
    if (a.id === b.id || reached.has(b.id)) continue;
    const d = miles(a, b);
    if (d < 8 || d > 140) continue;
    pairs.push({ from: a.id, to: b.id, score: Math.sqrt((reached.size ? 1e5 : a.population) * b.population) / d });
  }
  pairs.sort((x, y) => y.score - x.score);
  // The best lines first, but far enough down the list to find one the treasury can pay for: on dear ground the best are all too long.
  for (const p of pairs.slice(0, 200)) {
    const s = survey(network, p.from, p.to, DEFAULT_SPEC, state.year);
    if (s && s.cost <= treasury * 0.95) return [p.from, p.to];
  }
  return undefined;
}

/** Buys control of the biggest road he can afford, takes the chair, and moves on to the next. */
const raider = (): Player => {
  let target: string | undefined;
  return {
    apply,
    orders(state) {
      if (!monthly(state) || state.finished) return [];
      if (target && canTakeControl(state, target)) { const t = target; target = undefined; return [{ type: 'takeControl', railroad: t }]; }
      const ok = (id: string) => {
        const c = state.companies[id];
        return !!c && !c.crown && !c.managed && c.controller !== 'player' && c.receivership === 0 && c.price > 0 && c.shares > 0;
      };
      if (!target || !ok(target)) {
        target = Object.entries(state.companies)
          .filter(([id]) => ok(id))
          .map(([id, c]) => ({ id, need: (c.shares * 0.52 - (state.holdings[id] ?? 0)) * c.price * 1.15, size: c.shares * c.price }))
          .filter((x) => x.need > 0 && x.need <= state.cash * 0.9)
          .sort((a, b) => b.size - a.size)[0]?.id;
      }
      if (!target) return [];
      const c = state.companies[target]!;
      const want = Math.ceil(c.shares * 0.52) - (state.holdings[target] ?? 0);
      const afford = Math.floor((state.cash * 0.45) / c.price);
      const shares = Math.min(want, afford, Math.ceil(c.shares * 0.15));
      return shares > 0 ? [{ type: 'buy', railroad: target, shares }] : [];
    },
  };
};

export const STYLES: Record<Style, (map: string) => Player> = { passive, builder, raider };
