import { boardOpen, voted } from './board';
import { PLAYER } from './control';
import { nameProblem } from './merger';
import { routeMiles } from './network';
import { getRailScenario, moveBasis, PAR, shortName, worldOf, type RailGameState, type RailNews } from './railGame';
import type { Railroad, Segment } from './types';
import { coin } from './money';

// At its annual meeting a road you run may spin off part of its line as a
// company of its own. The new company issues as many shares as you choose,
// and every holder of the old road's stock gets the same share of the new:
// you, the barons, the public and your construction company alike.

/** The same key for a stretch of track whichever way it is named. */
export function pairKey(s: { from: string; to: string }): string {
  return s.from < s.to ? `${s.from}~${s.to}` : `${s.to}~${s.from}`;
}

/** The fewest and most shares the new company may issue. */
export const SPINOFF_MIN_SHARES = 1_000;
export const SPINOFF_MAX_SHARES = 2_000_000;

/** Whether the chosen stretches touch one another, so the new company is one line and not scattered pieces. */
export function contiguous(segments: { from: string; to: string }[]): boolean {
  if (!segments.length) return false;
  const seen = new Set<number>([0]);
  const towns = new Set([segments[0]!.from, segments[0]!.to]);
  let grew = true;
  while (grew) {
    grew = false;
    segments.forEach((s, i) => {
      if (seen.has(i) || !(towns.has(s.from) || towns.has(s.to))) return;
      seen.add(i);
      towns.add(s.from).add(s.to);
      grew = true;
    });
  }
  return seen.size === segments.length;
}

export function spinOffProblem(state: RailGameState, id: string, pairs: string[], shares: number, name: string): string | null {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  if (!c || !rr) return 'No such road.';
  if (c.controller !== PLAYER) return 'Only a road you run can spin off a line.';
  if (c.receivership > 0) return 'A receiver answers to the court, not to a board.';
  if (!boardOpen(state, id)) return 'A spin-off is voted at the annual meeting.';
  if (!voted(state, id)) return 'Call the vote first.';
  const chosen = rr.segments.filter((s) => pairs.includes(pairKey(s)));
  if (!chosen.length) return 'Pick the stretches of line that go to the new company.';
  if (chosen.length !== new Set(pairs).size) return 'Pick only the road\'s own track.';
  if (chosen.length === rr.segments.length) return 'Leave the old road some line of its own.';
  if (!contiguous(chosen)) return 'The new company\'s line must run unbroken, so pick stretches that join.';
  if (!Number.isInteger(shares) || shares < SPINOFF_MIN_SHARES || shares > SPINOFF_MAX_SHARES) return `Issue between ${SPINOFF_MIN_SHARES.toLocaleString('en-US')} and ${SPINOFF_MAX_SHARES.toLocaleString('en-US')} shares.`;
  return nameProblem(state, '', name);
}

/** What the new company would come to: its miles, its share of the old road, and the price its shares should open at. */
export function spinOffTerms(state: RailGameState, id: string, pairs: string[], shares: number): { miles: number; share: number; price: number; yours: number } {
  const c = state.companies[id]!;
  const rr = worldOf(state).network.railroads.get(id)!;
  const chosen = rr.segments.filter((s) => pairs.includes(pairKey(s)));
  const all = Math.max(1, routeMiles(rr));
  const miles = chosen.reduce((m, s) => m + s.miles, 0);
  const share = miles / all;
  const price = Math.max(1, Math.round(((c.price * c.shares * share) / Math.max(1, shares)) * 8) / 8);
  const yours = Math.round(((state.holdings[id] ?? 0) / c.shares) * shares);
  return { miles, share, price, yours };
}

/** Spin the chosen stretches off as a new company. Mutates the state; the caller checks spinOffProblem first. */
export function spinOff(state: RailGameState, id: string, pairs: string[], shares: number, name: string, news: RailNews[]): string {
  const { network } = worldOf(state);
  const rr = network.railroads.get(id)!;
  const c = state.companies[id]!;
  const terms = spinOffTerms(state, id, pairs, shares);
  const childId = `own-${state.nextId++}`;
  const n = name.trim().replace(/\s+/g, ' ');
  const keys = new Set(pairs);

  // The track: stretches the road built itself move with their records; the rest are cut from the line they came with.
  const moved = new Set<string>();
  for (const b of state.built ?? []) {
    if (b.railroad === id && keys.has(pairKey(b))) {
      b.railroad = childId;
      moved.add(pairKey(b));
    }
  }
  for (const u of state.upgrades ?? []) if (u.railroad === id && keys.has(pairKey(u))) u.railroad = childId;
  const base = getRailScenario(state.scenarioId).railroads;
  const sources = [...base, ...(state.founded ?? [])].filter((x) => x.id === id || state.merged?.[x.id] === id);
  const cut = { ...(state.cut ?? {}) };
  const copied: Segment[] = [];
  for (const seg of rr.segments) {
    const k = pairKey(seg);
    if (!keys.has(k) || moved.has(k)) continue;
    copied.push({ ...seg });
    for (const x of sources) {
      if (x.segments.some((s) => pairKey(s) === k) && !(cut[x.id] ?? []).includes(k)) cut[x.id] = [...(cut[x.id] ?? []), k];
    }
  }
  state.cut = cut;

  const record: Railroad = {
    id: childId, name: n, short: shortName(n), gauge: rr.gauge, chartered: state.year, control: `Spun off from the ${rr.name}`,
    stock: shares * PAR, bonds: 0, insiders: 0, condition: c.condition, segments: copied,
    ...(rr.costFactor ? { costFactor: rr.costFactor } : {}), ...(rr.localFactor ? { localFactor: rr.localFactor } : {}),
    blurb: `Spun off from the ${rr.name} at its annual meeting in ${state.year}, with ${Math.round(terms.miles)} miles of its line.`,
  };
  state.founded.push(record);

  // The stock: every holder of the old road gets the same share of the new.
  const ratio = shares / c.shares;
  const stakes: Record<string, number> = {};
  for (const [who, k] of Object.entries(c.stakes)) if (k > 0) stakes[who] = Math.round(k * ratio);
  if (state.holdings[id]) state.holdings[childId] = Math.round(state.holdings[id]! * ratio);
  // What you paid for the old road is shared between it and the new, as the line is.
  if (state.holdings[childId]) moveBasis(state, id, childId, terms.share, state.holdings[childId]!);
  const sh = state.shell;
  if (sh?.stock?.[id]) sh.stock[childId] = Math.round(sh.stock[id]! * ratio);
  const cash = c.treasury > 0 ? Math.round(c.treasury * terms.share) : 0;
  c.treasury -= cash;
  const invested = Math.round(c.invested * terms.share);
  c.invested -= invested;
  c.price = Math.max(1, Math.round(c.price * (1 - terms.share) * 8) / 8);
  state.companies[childId] = {
    shares, price: terms.price, priceHistory: [terms.price], dividend: 0, results: [], accounts: [],
    rateIndex: c.rateIndex, ...(c.shippers ? { shippers: { ...c.shippers } } : {}), topFlows: [], controller: PLAYER, stakes, condition: c.condition, maintenance: c.maintenance,
    payout: c.payout, meetingMonth: c.meetingMonth, challenge: false, canvassed: false, treasury: cash, bonds: 0, bondInterest: 0,
    constructionBonds: 0, invested, receivership: 0, founded: true,
  };
  if (state.charters?.[id]) state.charters = { ...state.charters, [childId]: [...state.charters[id]!] };
  news.push({
    kind: 'control', railroad: id,
    text: `The ${rr.short} board spins off ${Math.round(terms.miles)} miles of its line as the ${n}, with ${shares.toLocaleString('en-US')} shares at about ${coin(terms.price, 2)}. Every holder of the ${rr.short} gets the same share of the new company, and yours come to ${terms.yours.toLocaleString('en-US')}. ${cash > 0 ? `It takes ${coin(cash)} of the treasury with it, and the debts stay with the ${rr.short}.` : `The debts stay with the ${rr.short}.`}`,
  });
  return childId;
}
