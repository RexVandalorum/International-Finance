import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { DEFAULT_SPEC, survey } from './building';
import {
  BRIDGE_TYPES, bridgesMonth, bridgeTypeOpen, crossingAt, crossingCost, crossingMonths, crossingService, crossingsOf, defaultBridgeType, setCrossing, yearlyRisk,
} from './bridges';
import { worksOfficerMonth } from './worksOfficer';
import { setEra } from './era';

const SCENARIO = 'trunk-lines-1865';

/** A trunk line game where you run the Jeffersonville road, with money in its till. */
function jeffersonville(): { g: RailGameState; id: string } {
  const g = structuredClone(newRailGame(SCENARIO, 5));
  const c = g.companies.jeffersonville!;
  c.controller = 'player';
  c.receivership = 0;
  c.treasury = 20_000_000;
  // Enough stock that a lean year with empty offices does not cost you the chair before the bridge is done.
  g.holdings.jeffersonville = Math.round(c.shares * 0.55);
  return { g, id: 'jeffersonville' };
}

/** The road's own line from Indianapolis over the Ohio to Louisville, as though its crossing had just opened as this. */
function bridged(type: 'ferry' | 'wood' | 'stone' | 'iron'): { g: RailGameState; id: string } {
  const { g, id } = jeffersonville();
  setCrossing(g, { railroad: id, from: 'indianapolis', to: 'louisville', river: 'Ohio River', type, built: 1865 });
  return { g, id };
}

describe('crossing the great rivers', () => {
  it('makes the Ohio at Louisville a crossing of a line from Madison', () => {
    setEra(SCENARIO);
    const { g } = jeffersonville();
    const s = survey(worldOf(g).network, 'madison-in', 'louisville', DEFAULT_SPEC, 1865)!;
    expect(s.crossings?.map((x) => x.river)).toEqual(['Ohio River']);
    // Five years before the Louisville bridge: allowed, at a premium, and slower.
    expect(s.early).toEqual({ river: 'Ohio River', opens: 1870 });
    expect(s.barred).toBeUndefined();
  });

  it('prices wood under iron under stone, and a ferry under them all', () => {
    setEra(SCENARIO);
    const y = 1865;
    const ferry = crossingCost('Ohio River', 'ferry', y);
    const wood = crossingCost('Ohio River', 'wood', y);
    const iron = crossingCost('Ohio River', 'iron', y);
    const stone = crossingCost('Ohio River', 'stone', y);
    expect(ferry).toBeLessThan(wood);
    expect(wood).toBeLessThan(iron);
    expect(iron).toBeLessThan(stone);
    expect(crossingMonths('Ohio River', 'ferry', y)).toBeLessThan(crossingMonths('Ohio River', 'wood', y));
    expect(crossingMonths('Ohio River', 'stone', y)).toBeGreaterThan(crossingMonths('Ohio River', 'iron', y));
    // Wood washes out far oftener than stone.
    expect(yearlyRisk('Ohio River', 'wood')).toBeGreaterThan(yearlyRisk('Ohio River', 'stone') * 10);
  });

  it('charges more and takes longer the further a bridge runs ahead of the art', () => {
    setEra(SCENARIO);
    expect(crossingCost('Ohio River', 'iron', 1865)).toBeGreaterThan(crossingCost('Ohio River', 'iron', 1870));
    expect(crossingCost('Ohio River', 'iron', 1870)).toBeGreaterThan(crossingCost('Ohio River', 'iron', 1880));
    expect(crossingMonths('Ohio River', 'iron', 1855)).toBeGreaterThan(crossingMonths('Ohio River', 'iron', 1875));
  });

  it('offers iron and steel only once they can be made', () => {
    setEra(SCENARIO);
    expect(bridgeTypeOpen('iron', 1845)).toBe(false);
    expect(bridgeTypeOpen('iron', 1865)).toBe(true);
    expect(bridgeTypeOpen('steel', 1865)).toBe(false);
    expect(defaultBridgeType(1845)).toBe('wood');
    expect(defaultBridgeType(1865)).toBe('iron');
  });

  it('builds the crossing the contract chose and records it when the line opens', () => {
    setEra(SCENARIO);
    const { g, id } = jeffersonville();
    const spec = { ...DEFAULT_SPEC, crossings: { 'Ohio River': 'ferry' as const } };
    const ferry = survey(worldOf(g).network, 'louisville', 'madison-in', spec, 1865)!;
    const stone = survey(worldOf(g).network, 'louisville', 'madison-in', { ...spec, crossings: { 'Ohio River': 'stone' } }, 1865)!;
    expect(ferry.cost).toBeLessThan(stone.cost);
    expect(stone.months).toBeGreaterThan(ferry.months);
    let s = railStep(g, { type: 'charter', railroad: id, from: 'louisville', to: 'madison-in', spec: { ...spec, crossings: { 'Ohio River': 'stone' } } });
    const p = s.projects.find((x) => x.railroad === id)!;
    expect(p.months).toBe(stone.months);
    for (let i = 0; i < stone.months + 12 && s.projects.some((x) => x.id === p.id); i++) s = railStep(s, { type: 'endTurn' });
    const x = crossingsOf(s, id).find((k) => k.river === 'Ohio River' && (k.from === 'madison-in' || k.to === 'madison-in'));
    expect(x?.type).toBe('stone');
  });

  it('wins through trade by bridging the ferry a road began with, and loses it with the bridge down', () => {
    setEra(SCENARIO);
    const a = bridged('ferry');
    const b = bridged('iron');
    const n = worldOf(a.g).network;
    expect(crossingService(a.g, a.id, worldOf(a.g).network)).toBe(1);
    expect(crossingService(b.g, b.id, worldOf(b.g).network)).toBeGreaterThan(1);
    setCrossing(b.g, { railroad: b.id, from: 'indianapolis', to: 'louisville', river: 'Ohio River', type: 'iron', built: 1865, out: { damage: 0.4, cause: 'flood', turn: 0 } });
    expect(crossingService(b.g, b.id, worldOf(b.g).network)).toBeLessThan(crossingService(a.g, a.id, n));
  });

  it('washes out wooden bridges and asks you to rebuild', () => {
    setEra(SCENARIO);
    const { g, id } = bridged('wood');
    let s = g;
    let lost = false;
    for (let t = 0; t < 240 && !lost; t++) {
      s = structuredClone(s);
      s.month = (t % 12) + 1;
      s.year = 1865 + Math.floor(t / 12);
      const news: Parameters<typeof bridgesMonth>[1] = [];
      bridgesMonth(s, news);
      const seg = worldOf(s).network.railroads.get(id)!.segments.find((x) => x.to === 'louisville' || x.from === 'louisville')!;
      if (crossingAt(s, id, seg, 'Ohio River').out) {
        lost = true;
        expect(news.some((n) => n.railroad === id && n.kind === 'event')).toBe(true);
        expect(s.bridgeAsks?.some((a) => a.railroad === id && a.reason === 'washout')).toBe(true);
      }
    }
    expect(lost).toBe(true);
    const ask = s.bridgeAsks!.find((a) => a.railroad === id)!;
    // Rebuild in stone, paid half in bonds.
    const after = railStep(s, { type: 'buildCrossing', railroad: id, from: ask.from, to: ask.to, river: ask.river, bridge: 'stone', contractor: 'local', mix: { cash: 0.5, bonds: 0.5, stock: 0 } });
    expect(after.bridgeAsks?.some((a) => a.railroad === id)).toBe(false);
    const w = after.bridgeWorks!.find((x) => x.railroad === id)!;
    expect(w.type).toBe('stone');
    expect(w.mix).toEqual({ cash: 0.5, bonds: 0.5, stock: 0 });
  });

  it('leaves alone a rival crossing whose stretch of track no longer runs between the same towns', () => {
    // Found by the balance bench on Western Russia in 1886: the rebuild looked for a stretch that was gone, and the month stopped.
    setEra(SCENARIO);
    const g = structuredClone(newRailGame(SCENARIO, 5));
    const id = 'jeffersonville';
    g.companies[id]!.controller = 'board';
    g.companies[id]!.receivership = 0;
    g.companies[id]!.treasury = 20_000_000;
    setCrossing(g, { railroad: id, from: 'indianapolis', to: 'nowhere-at-all', river: 'Ohio River', type: 'wood', built: 1865, out: { damage: 1, cause: 'flood', turn: 0 } });
    const news: Parameters<typeof bridgesMonth>[1] = [];
    expect(() => bridgesMonth(g, news)).not.toThrow();
    expect((g.bridgeWorks ?? []).some((w) => w.railroad === id && w.to === 'nowhere-at-all')).toBe(false);
  });

  it('lets stone stand where wood is lost', () => {
    setEra(SCENARIO);
    const count = (type: 'wood' | 'stone') => {
      const { g, id } = bridged(type);
      const seg = worldOf(g).network.railroads.get(id)!.segments.find((x) => x.to === 'louisville' || x.from === 'louisville')!;
      let lost = 0;
      for (let seed = 0; seed < 40; seed++) {
        g.seed = seed;
        setCrossing(g, { railroad: id, from: 'indianapolis', to: 'louisville', river: 'Ohio River', type, built: 1865 });
        for (let t = 0; t < 60; t++) {
          g.month = (t % 12) + 1;
          bridgesMonth(g, []);
          if (crossingAt(g, id, seg, 'Ohio River').out) {
            lost++;
            break;
          }
        }
      }
      return lost;
    };
    expect(count('wood')).toBeGreaterThan(count('stone'));
  });

  it('describes each kind of crossing', () => {
    for (const t of Object.values(BRIDGE_TYPES)) expect(t.label.length).toBeGreaterThan(3);
  });
});

describe('paying for the engineers\' requests', () => {
  it('funds a work on the contractor and paper you choose', () => {
    setEra(SCENARIO);
    let g = newRailGame(SCENARIO, 5);
    for (let i = 0; i < 12; i++) g = railStep(g, { type: 'endTurn' });
    g = structuredClone(g);
    const rr = worldOf(g).network.scenario.railroads.find((r) => r.segments.length > 2)!;
    const c = g.companies[rr.id]!;
    c.controller = 'player';
    c.treasury = 8_000_000;
    c.worksBudget = 0;
    g.works = (g.works ?? []).filter((w) => w.railroad !== rr.id);
    worksOfficerMonth(g, []);
    const ask = g.worksAsks!.find((a) => a.railroad === rr.id)!;
    const funded = railStep(g, { type: 'fundWork', railroad: rr.id, city: ask.city, kind: ask.kind, contractor: 'casement', mix: { cash: 0.4, bonds: 0, stock: 0.6 } });
    const w = funded.works!.find((x) => x.railroad === rr.id && x.city === ask.city)!;
    expect(w.contractor).toBe('casement');
    expect(w.mix).toEqual({ cash: 0.4, bonds: 0, stock: 0.6 });
    expect(w.cost).toBeGreaterThan(ask.cost);
  });
});
