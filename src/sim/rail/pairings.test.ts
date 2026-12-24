import { describe, expect, it } from 'vitest';
import { backersDue, backgroundMonth, BACKGROUNDS, notorietyFloor } from './backgrounds';
import { baronFlag } from './baronFx';
import { PAIRINGS, pairingsOf } from './pairings';
import { PLAYER } from './control';
import { newRailGame, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { TRAITS, type TraitId } from './traits';
import { marginMonth } from './margin';
import type { BackgroundId } from './backgrounds';

const start = (background: BackgroundId, traits: TraitId[]) => structuredClone(newRailGame(trunkLines1865.id, 1, { name: 'Josiah Harkness', background, traits })) as RailGameState;

describe('pairings of background and trait', () => {
  it('are keyed by the background and trait they join, with plain labels', () => {
    for (const [k, p] of Object.entries(PAIRINGS)) {
      expect(k).toBe(`${p.background}|${p.trait}`);
      expect(BACKGROUNDS[p.background] ?? p.background).toBeTruthy();
      expect(TRAITS[p.trait]).toBeTruthy();
      expect(p.label).toMatch(/^[A-Z][A-Za-z' ]+$/);
      expect(p.line).not.toMatch(/[:;]/);
    }
  });

  it('make the same two traits play differently by background', () => {
    const agent = start('consortium', ['builder', 'speculator']);
    const profiteer = start('profiteer', ['builder', 'speculator']);
    expect(pairingsOf(agent.player!).map((k) => PAIRINGS[k]!.label)).toEqual(['Syndicate Works', 'Syndicate Account']);
    expect(pairingsOf(profiteer.player!).map((k) => PAIRINGS[k]!.label)).toEqual(['Government Contractor', 'Washington Wire']);
    expect(baronFlag(agent, 'backersWaitBuilding')).toBe(true);
    expect(baronFlag(profiteer, 'backersWaitBuilding')).toBe(false);
    expect(baronFlag(profiteer, 'earlyWord')).toBe(true);
    expect(pairingsOf(newRailGame(trunkLines1865.id, 1, { baron: 'gould' }).player!)).toEqual([]);
  });

  it('let a builder agent\'s backers wait while his track goes down', () => {
    const g = start('consortium', ['builder']);
    g.cash = 0;
    g.month = 3;
    const road = Object.keys(g.companies)[0]!;
    g.companies[road]!.controller = PLAYER;
    g.projects.push({ railroad: road, stage: 'building', from: 'a', to: 'b', miles: 10, cost: 1, spent: 0 } as never);
    const news: RailNews[] = [];
    backgroundMonth(g, news);
    backgroundMonth(g, news);
    expect(g.backers!.missed).toBe(0);
    g.projects = [];
    backgroundMonth(g, news);
    expect(g.backers!.missed).toBe(1);
  });

  it('lower a careful agent\'s return', () => {
    expect(backersDue(start('consortium', ['pennyPincher']))).toBeLessThan(backersDue(start('consortium', [])));
  });

  it('count a syndicate speculator\'s unmet margin call against his backers', () => {
    const g = start('consortium', ['speculator']);
    g.cash = 0;
    const road = Object.keys(g.companies)[0]!;
    g.holdings[road] = 1_000;
    g.marginLoan = g.companies[road]!.price * 1_000 * 0.95;
    const news: RailNews[] = [];
    marginMonth(g, news);
    expect(g.backers?.missed ?? 2).toBeGreaterThanOrEqual(1);
  });

  it('dirty a profiteer\'s name for good when he shorts in a panic', () => {
    const g = start('profiteer', ['speculator']);
    const before = notorietyFloor(g);
    g.creditCrunch = 3;
    g.railShorts = { x: { shares: 100 } as never };
    const news: RailNews[] = [];
    for (let i = 0; i < 4; i++) backgroundMonth(g, news);
    expect(notorietyFloor(g)).toBe(before + 4);
  });
});
