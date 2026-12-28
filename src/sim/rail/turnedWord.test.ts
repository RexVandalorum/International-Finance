import { describe, expect, it, vi } from 'vitest';
import { HIRED_BOATS, keptTurned } from './bulkFreight';
import { densityKey, operateMonth, type MonthTraffic, type OperateInput } from './operations';
import { monthBudgets, monthInput, newRailGame, plantOf, worldOf, type RailGameState } from './railGame';
import { FREIGHTS } from './traffic';
import { ABLE, POOR, turnedWord } from './turnedWord';
import type { Executive } from './executives';
import type { Freight } from './types';

vi.mock('./scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const calm = Object.fromEntries(FREIGHTS.map((f) => [f, 1])) as Record<Freight, number>;
function inputOf(g: RailGameState): OperateInput & { bulk: NonNullable<OperateInput['bulk']> } {
  const world = worldOf(g);
  const plants = Object.fromEntries(Object.keys(g.companies).map((id) => [id, plantOf(g, id, world)]));
  const input = monthInput(g, world, plants, monthBudgets(g, world), calm);
  return { ...input, bulk: input.bulk! };
}
const MS = 'michigan-southern';
const TOLEDO = densityKey(MS, 'toledo', 'south-bend');
const sum = (r: Record<string, number> = {}) => Object.values(r).reduce((a, b) => a + b, 0);

/** A month on the Michigan Southern with its Toledo bridge out, kept on the road as the game keeps it. */
function bridgeOut(): { g: RailGameState; t: MonthTraffic } {
  const g = newRailGame('trunk-lines-1865', 7);
  g.month = 1;
  const input = inputOf(g);
  const t = operateMonth({ ...input, bulk: { ...input.bulk, broken: { [TOLEDO]: HIRED_BOATS }, brokenBy: { [TOLEDO]: 'bridge' } } });
  const c = g.companies[MS]!;
  c.bulk = Object.fromEntries(Object.entries(t.bulk!.roads[MS] ?? {}).map(([f, x]) => [f, x.map(Math.round)]));
  c.turned = keptTurned(t.bulk!.turned[MS]);
  c.controller = 'player';
  return { g, t };
}
const officer = (skill: number, more: Partial<Executive> = {}): Executive => ({ name: 'Amos Hale', post: 'superintendent', temper: 'steady', skill, salary: 6000, patience: 3, hired: 1865, ...more });

describe('why freight was turned away', () => {
  it('is kept by cause, and the causes and where it went add up to what was turned away', () => {
    const { t } = bridgeOut();
    const turned = t.bulk!.roads[MS]!.grain![2];
    const why = t.bulk!.turned[MS]!.grain!;
    expect(turned).toBeGreaterThan(0);
    expect(sum(why.why)).toBeCloseTo(turned, 3);
    expect(sum(why.went)).toBeCloseTo(turned, 3);
    expect(why.why[`bridge:${TOLEDO}`]).toBeGreaterThan(turned * 0.5);
    // Most of it found the roads beside it.
    const elsewhere = Object.entries(why.went).filter(([k]) => k.startsWith('by:')).reduce((a, [, v]) => a + v, 0);
    expect(elsewhere).toBeGreaterThan(turned * 0.5);
  });

  it('names a full division, a strike and the other road when they are to blame', () => {
    const g = newRailGame('trunk-lines-1865', 7);
    g.month = 11;
    g.companies[MS]!.strike = 2;
    const input = inputOf(g);
    input.bulk.pull = () => 4;
    const t = operateMonth(input);
    const keys = Object.keys(t.bulk!.turned[MS]?.grain?.why ?? {});
    expect(keys).toContain(`out:${MS}`);
    expect(keys.some((k) => k.startsWith('full:'))).toBe(true);
    const c = g.companies[MS]!;
    c.bulk = Object.fromEntries(Object.entries(t.bulk!.roads[MS] ?? {}).map(([f, x]) => [f, x.map(Math.round)]));
    c.turned = keptTurned(t.bulk!.turned[MS]);
    c.controller = 'player';
    c.execs = { superintendent: officer(0.9) };
    const said = turnedWord(g, worldOf(g).network, MS, 'grain')!.lines.join(' ');
    expect(said).toMatch(/our men were out, [\d,]+ tons/i);
    expect(said).toMatch(/had no room/);
  });

  it('is told more fully and more truly the abler the superintendent', () => {
    const { g } = bridgeOut();
    const c = g.companies[MS]!;
    const network = worldOf(g).network;
    const say = (skill: number) => { c.execs = { superintendent: officer(skill) }; return turnedWord(g, network, MS, 'grain')!; };
    const able = say(0.9);
    const fair = say(0.55);
    const poor = say(0.32);
    expect(able.skill).toBeGreaterThanOrEqual(ABLE);
    expect(poor.skill).toBeLessThan(POOR);
    expect(able.lines.join(' ')).toMatch(/bridge between Toledo and South Bend is down/);
    expect(able.lines.join(' ')).toMatch(/went by the/);
    expect(able.lines.at(-1)).toMatch(/rebuilt/);
    expect(fair.lines.join(' ')).toMatch(/bridge between Toledo and South Bend/);
    expect(fair.lines.join(' ').length).toBeLessThan(able.lines.join(' ').length);
    expect(poor.lines).toHaveLength(1);
    expect(poor.lines[0]).not.toMatch(/Toledo/);
    // The able man's figure is within a few percent, and every account is free of colons and semicolons.
    const said = Number(able.lines[0]!.match(/([\d,]+) tons/)![1]!.replace(/,/g, ''));
    expect(Math.abs(said / c.bulk!.grain![2] - 1)).toBeLessThan(0.05);
    for (const w of [able, fair, poor]) for (const l of w.lines) expect(l).not.toMatch(/[:;]/);
  });

  it('is sometimes wrong from a poor man, and never from an able one', () => {
    const { g } = bridgeOut();
    const network = worldOf(g).network;
    let wrong = 0;
    for (let month = 1; month <= 12; month++) {
      g.month = month;
      g.companies[MS]!.execs = { superintendent: officer(0.3) };
      if (!/bridge/.test(turnedWord(g, network, MS, 'grain')!.lines[0]!)) wrong++;
      g.companies[MS]!.execs = { superintendent: officer(0.9) };
      expect(turnedWord(g, network, MS, 'grain')!.main).toMatch(/bridge/);
    }
    expect(wrong).toBeGreaterThan(0);
    expect(wrong).toBeLessThan(12);
  });

  it('has nobody to give it when the post is empty, and nothing to say when nothing was turned away', () => {
    const { g } = bridgeOut();
    const network = worldOf(g).network;
    g.companies[MS]!.execs = {};
    const w = turnedWord(g, network, MS, 'grain')!;
    expect(w.by).toBeUndefined();
    expect(w.lines[0]).toMatch(/No general superintendent/);
    g.companies[MS]!.bulk!.grain![2] = 0;
    expect(turnedWord(g, network, MS, 'grain')).toBeUndefined();
  });

  it('knows the grain trade better from a man who knows it', () => {
    const { g } = bridgeOut();
    const network = worldOf(g).network;
    g.companies[MS]!.execs = { superintendent: officer(0.6, { traits: ['grainTrade'] }) };
    expect(turnedWord(g, network, MS, 'grain')!.skill).toBeGreaterThanOrEqual(ABLE);
  });
});
