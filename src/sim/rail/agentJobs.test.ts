import { describe, expect, it } from 'vitest';
import { DETECTIVES } from './agents';
import { agentJobsMonth, DIG_LOYALTY, dirtPenalty, HUNT_SHOT, jobCost, jobOf, jobProblem, JOBS, SWEEP_LEGAL } from './agentJobs';
import { legalChance } from './difficulty';
import { MANIA } from './era';
import { shotChance } from './legal';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
const rival = (g: RailGameState) => worldOf(g).scenario.barons.find((b) => b.id !== g.playingAs)!.id;

describe('agent jobs', () => {
  it('a job wants the man for it, and costs money on top of his wages', () => {
    const g = fresh();
    g.cash = 500_000;
    expect(jobProblem(g, 'sweep')).toMatch(/Hire a man/);
    const hired = railStep(g, { type: 'hireAgent', kind: 'detective', id: 'pinkerton' });
    expect(jobProblem(hired, 'sweep')).toBeNull();
    const busy = railStep(hired, { type: 'agentJob', job: 'sweep' });
    expect(busy.cash).toBe(hired.cash - jobCost(hired, 'sweep'));
    expect(jobOf(busy, 'detective')?.months).toBe(JOBS.sweep.months);
    // One job at a time.
    expect(jobProblem(busy, 'dig', rival(busy))).toMatch(/busy/);
  });

  it('sweeping the offices cuts the odds a scheme comes out, for as long as it runs', () => {
    const g = fresh();
    g.cash = 500_000;
    const hired = railStep(g, { type: 'hireAgent', kind: 'detective', id: 'captain' });
    const before = legalChance(hired, 0.5);
    const swept = railStep(hired, { type: 'agentJob', job: 'sweep' });
    expect(legalChance(swept, 0.5)).toBeCloseTo(before * SWEEP_LEGAL);
    expect(legalChance(swept, 0.5)).toBeCloseTo(legalChance(g, 0.5) * DETECTIVES.captain.legal * SWEEP_LEGAL);
    for (let k = 0; k < JOBS.sweep.months; k++) agentJobsMonth(swept, []);
    expect(jobOf(swept, 'detective')).toBeUndefined();
    expect(legalChance(swept, 0.5)).toBeCloseTo(before);
  });

  it("digging into a rival marks his roads down and cools his shareholders when it is done", () => {
    const g = fresh();
    g.cash = 500_000;
    const b = rival(g);
    const hired = railStep(g, { type: 'hireAgent', kind: 'detective', id: 'pinkerton' });
    const dug = railStep(hired, { type: 'agentJob', job: 'dig', target: b });
    const his = Object.values(dug.companies).filter((c) => c.controller === b);
    const prices = his.map((c) => c.price);
    for (let k = 0; k < JOBS.dig.months; k++) agentJobsMonth(dug, []);
    expect(dirtPenalty(dug, b)).toBe(DIG_LOYALTY);
    his.forEach((c, k) => expect(dug.companies[Object.keys(dug.companies).find((id) => dug.companies[id] === c)!]!.price).toBeLessThanOrEqual(prices[k]!));
    expect(jobProblem(dug, 'dig', b)).toMatch(/already/);
  });

  it('the attorney cleans your name and presses the courts', () => {
    const g = fresh();
    g.cash = 500_000;
    g.notoriety = 40;
    const hired = railStep(g, { type: 'hireAgent', kind: 'attorney', id: 'firm' });
    expect(jobProblem(hired, 'hasten')).toMatch(/No suit/);
    hired.claims = [{ id: 1, kind: 'default', against: 'x', name: 'a broker', amount: 50_000, cause: 'for a debt', since: { year: g.year, month: g.month }, suit: { months: 5, fee: 2_500 } } as never];
    const pressed = railStep(hired, { type: 'agentJob', job: 'hasten' });
    expect(pressed.claims![0]!.suit!.months).toBe(3);
    expect(jobOf(pressed, 'attorney')).toBeUndefined();
    const cleaning = railStep(pressed, { type: 'agentJob', job: 'clean' });
    for (let k = 0; k < JOBS.clean.months; k++) agentJobsMonth(cleaning, []);
    expect(cleaning.notoriety).toBeLessThan(40);
  });

  it('the guards can find the men who would shoot you', () => {
    const g = fresh();
    g.cash = 500_000;
    g.notoriety = 90;
    const guarded = railStep(g, { type: 'hireGuards', on: true });
    const base = shotChance(guarded);
    const hunting = railStep(guarded, { type: 'agentJob', job: 'hunt' });
    for (let k = 0; k < JOBS.hunt.months; k++) agentJobsMonth(hunting, []);
    expect(shotChance(hunting)).toBeCloseTo(base * HUNT_SHOT);
  });

  it('a man who leaves drops his job', () => {
    const g = fresh();
    g.cash = 500_000;
    const hired = railStep(g, { type: 'hireAgent', kind: 'wire', id: 'courier' });
    const shadowing = railStep(hired, { type: 'agentJob', job: 'shadow', target: rival(hired) });
    const gone = railStep(shadowing, { type: 'hireAgent', kind: 'wire', id: null });
    const news: { text: string }[] = [];
    agentJobsMonth(gone, news as never);
    expect(gone.agentJobs).toHaveLength(0);
    expect(news.some((n) => /dropped/.test(n.text))).toBe(true);
  });

  it('jobs cost a fifth as much in the Railway Mania', () => {
    const g = fresh();
    const m = { ...g, scenarioId: MANIA } as RailGameState;
    expect(jobCost(m, 'sweep')).toBe(JOBS.sweep.cost / 5);
  });
});
