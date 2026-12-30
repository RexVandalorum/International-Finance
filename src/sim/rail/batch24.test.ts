import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, payMix, payPremium, survey, termsFactor } from './building';
import { booksOf } from './bankBooks';
import { brokerWorth, BROKERS, effectiveRisk, targetLots } from './broker';
import { counselFactor } from './executives';
import { INSTRUMENTS } from './exchange';
import { regaugeMonths } from './gauge';
import { CONGRESS } from './politics';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { exposeChance, ownShare, placedShare, shellCandidates } from './shell';

const SCENARIO = 'trunk-lines-1865';
const run = (s: RailGameState, n: number) => {
  for (let k = 0; k < n && !s.finished; k++) s = railStep(s, { type: 'endTurn' });
  return s;
};

/** A road of your own and a construction company, with money to spare. */
function ownRoad(seed = 3): { g: RailGameState; id: string } {
  let g = newRailGame(SCENARIO, seed);
  g.cash = 5_000_000;
  g = railStep(g, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 2_500_000 });
  const id = g.founded[0]!.id;
  g = railStep(g, { type: 'organizeShell', name: 'Crédit Lacustre' });
  return { g, id };
}

/** Charter a line, buy the votes, and wait for the work to start. */
function building(g: RailGameState, id: string, spec: typeof DEFAULT_SPEC): RailGameState {
  g = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'sandusky', spec });
  const p = g.projects.find((x) => x.railroad === id)!;
  if (p.stage === 'charter') g = run(railStep(g, { type: 'bribe', project: p.id }), 2);
  return g;
}

describe('paying for construction in a mix', () => {
  it('charges a premium in proportion to the paper', () => {
    expect(payPremium(payMix({ mix: { cash: 1, bonds: 0, stock: 0 } }))).toBe(1);
    expect(payPremium(payMix({ mix: { cash: 0.5, bonds: 0.5, stock: 0 } }))).toBeCloseTo(1.03);
    expect(payMix({ payment: 'stock' })).toEqual({ cash: 0, bonds: 0, stock: 1 });
    const { network } = worldOf(newRailGame(SCENARIO, 1));
    const cash = survey(network, 'toledo', 'detroit', DEFAULT_SPEC)!.cost;
    const mixed = survey(network, 'toledo', 'detroit', { ...DEFAULT_SPEC, mix: { cash: 0.5, bonds: 0.25, stock: 0.25 } })!.cost;
    expect(mixed).toBeGreaterThan(cash);
    expect(mixed).toBeLessThan(cash * 1.12);
  });

  it('pays the contractors partly in cash, partly in bonds and partly in new shares', () => {
    let { g, id } = ownRoad();
    const c0 = g.companies[id]!;
    g = building(g, id, { ...DEFAULT_SPEC, mix: { cash: 0.4, bonds: 0.3, stock: 0.3 } });
    expect(g.projects.find((x) => x.railroad === id)?.stage).toBe('building');
    g = run(g, 1);
    const c1 = g.companies[id]!;
    expect(c1.bonds).toBeGreaterThan(c0.bonds);
    expect(c1.shares).toBeGreaterThan(c0.shares);
  });
});

describe('upgrades and gauge changes by any contractor', () => {
  it('prices a second track by the contractor and the payment', () => {
    let { g, id } = ownRoad();
    g = building(g, id, DEFAULT_SPEC);
    g = run(g, 12);
    const seg = worldOf(g).network.railroads.get(id)!.segments[0];
    expect(seg).toBeTruthy();
    if (!seg) return;
    const cheap = railStep(g, { type: 'upgrade', railroad: id, from: seg.from, to: seg.to, kind: 'double', contractor: 'bascom' });
    const fast = railStep(g, { type: 'upgrade', railroad: id, from: seg.from, to: seg.to, kind: 'double', contractor: 'casement', mix: { cash: 0.5, bonds: 0.5, stock: 0 } });
    const a = cheap.projects.at(-1)!;
    const b = fast.projects.at(-1)!;
    expect(a.spec?.contractor).toBe('bascom');
    expect(b.spec?.contractor).toBe('casement');
    expect(b.cost).toBeGreaterThan(a.cost);
    expect(b.spec?.mix?.bonds).toBe(0.5);
  });

  it('lets a fast contractor change the gauge sooner, for more', () => {
    expect(regaugeMonths('casement')).toBeLessThan(regaugeMonths('local'));
    expect(termsFactor({ contractor: 'crocker' })).toBeGreaterThan(termsFactor({ contractor: 'local' }));
  });
});

describe('the construction company', () => {
  it('keeps its margin in the paper it is paid in, and pays out what it sells', () => {
    let { g, id } = ownRoad();
    g = building(g, id, { ...DEFAULT_SPEC, contractor: 'shell', markup: '20', mix: { cash: 0, bonds: 0, stock: 1 } });
    g = run(g, 1);
    const held = g.shell!.stock?.[id] ?? 0;
    expect(held).toBeGreaterThan(0);
    const cash = g.cash;
    g = railStep(g, { type: 'shellSell', railroad: id, shares: held });
    expect(g.shell!.stock?.[id] ?? 0).toBe(0);
    expect(g.cash).toBeGreaterThan(cash);
  });

  it('places its shares with members when you allot them, and they keep the story down', () => {
    let { g } = ownRoad();
    g.shell!.exposure = 6;
    const before = exposeChance(g);
    const pres = shellCandidates(g, 'president');
    expect(pres).toHaveLength(3);
    g = railStep(g, { type: 'shellHire', role: 'president', pick: 0 });
    g = railStep(g, { type: 'shellAllot', share: 0.1 });
    expect(ownShare(g.shell!)).toBe(1);
    g.shell!.exposure = 6;
    g = run(g, 4);
    if (g.shell!.exposed) return;
    expect(g.shell!.placed?.[CONGRESS] ?? 0).toBeGreaterThan(0);
    expect(placedShare(g.shell!)).toBeLessThanOrEqual(0.1 + 1e-9);
    g.shell!.exposure = 6;
    expect(exposeChance(g)).toBeLessThan(before);
    expect(g.lobbyInfluence?.[CONGRESS] ?? 0).toBeGreaterThan(0);
  });

  it('has a counsel who helps with every suit, and officers who must be paid', () => {
    let { g } = ownRoad();
    const plain = counselFactor(g);
    g = railStep(g, { type: 'shellHire', role: 'counsel', pick: 2 });
    expect(counselFactor(g)).toBeLessThan(plain);
    g.cash = 0;
    // No banker will lend him the wages either.
    g.personalLoan = 1e12;
    g = run(g, 1);
    expect(g.shell!.officers?.counsel).toBeUndefined();
  });
});

describe('a broker who manages your money', () => {
  it('invests a lump sum by how bold you tell him to be', () => {
    let g = newRailGame(SCENARIO, 4);
    g.cash = 500_000;
    g = railStep(g, { type: 'hireBroker', house: 'sage', amount: 200_000, risk: 1, monthly: 0 });
    expect(g.broker?.house).toBe('sage');
    expect(g.cash).toBe(300_000);
    const kinds = (s: RailGameState) => Object.keys(s.broker!.held).map((id) => INSTRUMENTS.find((i) => i.id === id)!.kind);
    expect(kinds(g).every((k) => k === 'government' || k === 'corporate')).toBe(true);
    expect(brokerWorth(g)).toBeGreaterThan(190_000);
    g = railStep(g, { type: 'brokerSet', risk: 5, monthly: 5_000 });
    g = run(g, 1);
    expect(kinds(g).some((k) => k === 'stock' || k === 'commodity')).toBe(true);
    expect(g.broker!.paidIn).toBe(205_000);
  });

  it('bends your orders by his failings', () => {
    const timid = { house: 'fisk' as const, cash: 0, held: {}, risk: 5, monthly: 0, paidIn: 0, takenOut: 0, fees: 0 };
    expect(effectiveRisk(timid)).toBe(3);
    expect(effectiveRisk({ ...timid, house: 'lockwood', risk: 2 })).toBe(3);
    expect(BROKERS.drexel.minimum).toBeGreaterThan(BROKERS.pettibone.minimum);
  });

  it('pays you out when you close the account, and refuses what you cannot afford', () => {
    let g = newRailGame(SCENARIO, 4);
    g.cash = 100_000;
    expect(railStep(g, { type: 'hireBroker', house: 'drexel', amount: 50_000, risk: 3, monthly: 0 })).toBe(g);
    g = railStep(g, { type: 'hireBroker', house: 'pettibone', amount: 50_000, risk: 3, monthly: 0 });
    expect(Object.keys(targetLots(g, g.broker!)).length).toBeGreaterThan(3);
    g = railStep(g, { type: 'brokerWithdraw', amount: 10_000 });
    expect(g.cash).toBeCloseTo(60_000, -1);
    g = railStep(g, { type: 'brokerClose' });
    expect(g.broker).toBeUndefined();
    expect(g.cash).toBeGreaterThan(95_000);
  });

  it('loses part of the account when his house fails in a panic', () => {
    let g = newRailGame(SCENARIO, 4);
    g.cash = 100_000;
    g = railStep(g, { type: 'hireBroker', house: 'lockwood', amount: 80_000, risk: 3, monthly: 0 });
    g.year = 1869;
    g.month = 9;
    // The house has little left to meet Black Friday with.
    g.bankBooks = structuredClone(booksOf(g));
    const lockwood = g.bankBooks.houses.lockwood!;
    Object.assign(lockwood, { cash: lockwood.deposits * 0.03, calls: lockwood.deposits * 0.1, paper: {}, lent: {} });
    g = run(g, 1);
    expect(g.broker?.frozen).toBeTruthy();
    const pays = g.broker!.frozen!.pays;
    g = run(g, 6);
    expect(g.broker).toBeUndefined();
    expect(pays).toBeLessThan(80_000 * 0.6);
  });
});
