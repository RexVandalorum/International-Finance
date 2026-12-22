import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { PLAYER } from './control';
import { judgeOut } from './darkArts';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { POPS } from '../../ui/rail/EventPopup';

const ART = Object.keys(import.meta.glob('../../assets/events/*.webp')).map((p) => p.slice(p.lastIndexOf('/') + 1, -5));

const ROAD = 'columbus-indianapolis';

function running(): RailGameState {
  const g = structuredClone(newRailGame('trunk-lines-1865', 1));
  g.companies[ROAD]!.controller = PLAYER;
  g.holdings[ROAD] = Math.round(g.companies[ROAD]!.shares * 0.2);
  g.cash = 20_000_000;
  return g;
}

describe('scandals with your name in them come as pictures', () => {
  it('every pop-up has a picture drawn for it', () => {
    for (const [id, p] of Object.entries(POPS)) {
      expect(ART, `${id} → ${p.scene}`).toContain(p.scene);
    }
  });

  it('milking a road is a fraud', () => {
    const g = railStep(running(), { type: 'milkRoad', railroad: ROAD, on: true });
    expect(g.news.some((n) => n.pop === 'fraud' && n.kind === 'scandal')).toBe(true);
  });

  it('your bought judge named is an injunction story', () => {
    const g = running();
    const news: RailGameState['news'] = [];
    judgeOut(g, ROAD, new Rng(1), news);
    expect(news[0]!.pop).toBe('injunction');
    expect(POPS.injunction.mine).toBe(true);
  });
});
