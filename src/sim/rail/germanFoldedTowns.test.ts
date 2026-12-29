import { describe, expect, it } from 'vitest';
import { withCutTowns } from './feverCutTowns';
import { germanyMonth } from './germany';
import { newRailGame, worldOf, type RailGameState } from './railGame';
import { GERMAN_CUT_CITIES, GERMAN_TOWNS } from './scenarios/germanTowns';

// On 2026-12-29 Oberhausen and Gelsenkirchen were folded into Duisburg and
// Essen, Offenbach into Frankfurt and Königshütte into Kattowitz.

const game = () => newRailGame('germany-1844', 5, { name: 'Karl Weber' });
const at = (g: RailGameState, year: number, m: number) => { Object.assign(g, { year, month: m }); germanyMonth(g, []); };

describe('the folded towns of Germany', () => {
  it('leaves the four off the map and raises the new cities of the east', () => {
    const ids = new Set(GERMAN_TOWNS.map((c) => c.id));
    for (const c of GERMAN_CUT_CITIES) expect(ids.has(c.id), c.id).toBe(false);
    for (const id of ['osterode', 'rastenburg', 'lyck', 'neubrandenburg']) expect(ids.has(id), id).toBe(true);
  });

  it('runs the Cologne-Minden through Essen and the Upper Silesian to Kattowitz', () => {
    const g = game();
    for (let y = 1844; y <= 1847; y++) for (let m = 1; m <= 12; m++) at(g, y, m);
    const road = (id: string) => worldOf(g).network.railroads.get(id)!.segments.map((s) => `${s.from}>${s.to}`);
    expect(road('cologne-minden')).toEqual(expect.arrayContaining(['duisburg>essen', 'essen>dortmund']));
    expect(road('upper-silesian')).toContain('gleiwitz>kattowitz');
  });

  it('gives an older game back the towns it used, and does not lay their lines twice', () => {
    const g = game();
    g.germany!.opened.push('cologne-minden|duisburg|oberhausen', 'cologne-minden|oberhausen|gelsenkirchen', 'cologne-minden|gelsenkirchen|dortmund');
    g.built.push({ railroad: 'cologne-minden', from: 'duisburg', to: 'oberhausen', miles: 5, opened: 1847.3 });
    withCutTowns(g);
    expect(g.promoted?.map((p) => p.id)).toEqual(expect.arrayContaining(['oberhausen', 'gelsenkirchen']));
    expect(g.germany!.opened).toEqual(expect.arrayContaining(['cologne-minden|duisburg|essen', 'cologne-minden|essen|dortmund']));
    expect(worldOf(g).network.cities.has('oberhausen')).toBe(true);
  });
});
