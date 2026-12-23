import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { PLAYER } from './control';
import { findRoute } from './network';
import { LEGISLATURES } from './politics';
import { FEDERAL_DISTRICT } from './charters';
import { newRailGame, railStep, rivalDoubling, stampDays, worldOf, type RailNews } from './railGame';
import { delayAt, densityKey, operateMonth, overloadShare, roadDelay, segmentLoad, SINGLE_CAPACITY } from './operations';
import type { Railroad } from './types';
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
    for (const c of trunkLines1865.cities) if (c.state !== FEDERAL_DISTRICT && !c.edge) expect(LEGISLATURES[c.state], c.state).toBeTruthy();
  });
});

describe('track capacity', () => {
  const seg = { from: 'a', to: 'b', miles: 100 };
  it('a full single track makes trains late, and a second track triples what it carries', () => {
    const density = { [densityKey('x', 'a', 'b')]: SINGLE_CAPACITY * 1.2 };
    expect(segmentLoad(density, 'x', seg)).toBeCloseTo(1.2);
    expect(delayAt(1.2)).toBeGreaterThan(0);
    expect(delayAt(0.5)).toBe(0);
    expect(segmentLoad(density, 'x', { ...seg, double: true })).toBeCloseTo(0.4);
    const rr = { id: 'x', segments: [seg] } as unknown as Railroad;
    expect(roadDelay(density, rr)).toBeGreaterThan(0);
    expect(overloadShare(density, rr)).toBeGreaterThan(0);
    expect(roadDelay(density, { ...rr, segments: [{ ...seg, double: true }] })).toBe(0);
  });

  it('a crowded road loses traffic to the routes around it', () => {
    const { network, flows } = worldOf(newRailGame(trunkLines1865.id, 1));
    const input = { network, flows, rates: {}, year: 1866, month: 1, years: 1, economy: 1, noise: { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 }, costLevel: 1 };
    const free = operateMonth(input).results['erie']!.tonMiles;
    const late = operateMonth({ ...input, delay: { erie: 0.5 } }).results['erie']!.tonMiles;
    expect(late).toBeLessThan(free);
  });

  it('rival managements double a full single track when they can pay for it', () => {
    for (let seed = 1; seed < 40; seed++) {
      const g = newRailGame(trunkLines1865.id, 2);
      const { network } = worldOf(g);
      const rr = network.railroads.get('cpa')!;
      for (const s of rr.segments) g.density[densityKey('cpa', s.from, s.to)] = SINGLE_CAPACITY * 1.5;
      g.companies.cpa!.treasury = 10_000_000;
      const news: RailNews[] = [];
      rivalDoubling(g, new Rng(seed), news);
      const p = g.projects.find((x) => x.railroad === 'cpa' && x.upgrade === 'double');
      if (!p) continue;
      expect(p.owner).toBe(g.companies.cpa!.controller);
      expect(news.some((n) => /second track/.test(n.text))).toBe(true);
      return;
    }
    throw new Error('never doubled');
  });
});
