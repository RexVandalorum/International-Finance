import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { PLAYER } from './control';
import { findRoute } from './network';
import { LEGISLATURES } from './politics';
import { newRailGame, railStep, stampDays, worldOf, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { rivalWorks, worksMonth } from './works';
import { sideOf } from '../../ui/rail/Gazette';

describe('the Gazette log', () => {
  it('gives each item a day of the month, in order, with the season on the first', () => {
    const news: RailNews[] = [
      { kind: 'season', text: 'Navigation opens.' },
      { kind: 'rivals', text: 'Gould is buying Erie shares.' },
      { kind: 'building', text: 'The B&O opens a line.' },
      { kind: 'dividend', text: 'The Central pays $4.' },
    ];
    const out = stampDays(news, 1866, 2, 7);
    expect(out[0]!.kind).toBe('season');
    expect(out[0]!.day).toBe(1);
    expect(out.every((n) => n.day! >= 1 && n.day! <= 28)).toBe(true);
    expect(out.map((n) => n.day)).toEqual([...out.map((n) => n.day)].sort((a, b) => a! - b!));
    expect(stampDays(news, 1866, 2, 7)).toEqual(out);
  });

  it('stamps a settled month', () => {
    let g = newRailGame(trunkLines1865.id, 3);
    for (let i = 0; i < 4; i++) g = railStep(g, { type: 'endTurn' });
    const items = [...g.news, ...g.archive.slice(0, 3).flatMap((a) => a.items)];
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((n) => n.day)).toBe(true);
  });

  it('tells your news from everyone else\'s', () => {
    const g = newRailGame(trunkLines1865.id, 3);
    g.companies.erie!.controller = PLAYER;
    const { network } = worldOf(g);
    expect(sideOf({ kind: 'building', text: 'The Erie lets contracts for yards at Buffalo.' }, g, network)).toBe('yours');
    expect(sideOf({ kind: 'building', text: 'The NY Central lets contracts for grain elevators at Buffalo.' }, g, network)).toBe('others');
    expect(sideOf({ kind: 'control', text: 'You take the chair.' }, g, network)).toBe('yours');
  });
});

describe('rival works', () => {
  it('rival managements build works of their own, and keep building them', () => {
    for (let seed = 1; seed < 60; seed++) {
      const g = newRailGame(trunkLines1865.id, 4);
      for (const c of Object.values(g.companies)) c.treasury = 5_000_000;
      const news: RailNews[] = [];
      rivalWorks(g, new Rng(seed), news);
      const w = g.works?.[0];
      if (!w) continue;
      expect(w.owner).toBe(g.companies[w.railroad]!.controller);
      expect(news.some((n) => n.text.includes('lets contracts'))).toBe(true);
      worksMonth(g, news);
      expect(g.works!.some((x) => x.id === w.id) || (g.facilities ?? []).some((f) => f.railroad === w.railroad)).toBe(true);
      return;
    }
    throw new Error('no rival ever built');
  });
});

describe('the wider map', () => {
  it('reaches Boston, Montreal, Richmond, Louisville and Milwaukee from New York', () => {
    const { network } = worldOf(newRailGame(trunkLines1865.id, 1));
    for (const id of ['boston', 'montreal', 'toronto', 'portland', 'richmond-va', 'louisville', 'milwaukee']) expect(findRoute(network, 'new-york', id), id).not.toBeNull();
    expect(findRoute(network, 'chicago', 'boston')!.miles).toBeGreaterThan(900);
  });

  it('has a legislature for every state on it', () => {
    for (const c of trunkLines1865.cities) expect(LEGISLATURES[c.state], c.state).toBeTruthy();
  });
});
