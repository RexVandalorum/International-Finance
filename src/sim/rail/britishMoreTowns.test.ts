import { describe, expect, it } from 'vitest';
import { getRailScenario } from './railGame';
import { BRITISH_MORE_TOWNS, INTEREST_MORE_TOWNS } from './scenarios/britishMoreTowns';

// Nick asked (2026-12-29) for about 15% more towns and villages on the map of
// Britain, and for the old lines to run through the places they really did.

const stopsOf = (scenario: string, road: string) => getRailScenario(scenario).railroads.find((r) => r.id === road)!.segments.flatMap((s) => s.stops ?? []);
const pairs = (scenario: string, road: string) => getRailScenario(scenario).railroads.find((r) => r.id === road)!.segments.map((s) => `${s.from}>${s.to}`);

describe('the added British towns', () => {
  it('are in the games they belong to', () => {
    const mania = new Set(getRailScenario('railway-mania-1844').cities.map((c) => c.id));
    const interest = new Set(getRailScenario('railway-interest-1848').cities.map((c) => c.id));
    for (const [id] of BRITISH_MORE_TOWNS) expect(mania.has(id) && interest.has(id), id).toBe(true);
    for (const [id] of INTEREST_MORE_TOWNS) expect(!mania.has(id) && interest.has(id), id).toBe(true);
    expect(interest.size).toBeGreaterThanOrEqual(269);
  });

  it('are stations the old lines run through', () => {
    expect(pairs('railway-mania-1844', 'london-birmingham')).toEqual(expect.arrayContaining(['london>watford', 'watford>rugby']));
    expect(pairs('railway-mania-1844', 'grand-junction')).toEqual(expect.arrayContaining(['crewe>warrington', 'warrington>newton']));
    expect(pairs('railway-interest-1848', 'lancaster-carlisle')).toEqual(expect.arrayContaining(['kendal>penrith', 'penrith>carlisle']));
  });
});

describe('the old British lines', () => {
  it('stop at the villages they ran through', () => {
    expect(stopsOf('railway-mania-1844', 'london-birmingham')).toEqual(expect.arrayContaining(['Harrow', 'Berkhamsted', 'Tring', 'Leighton Buzzard']));
    expect(stopsOf('railway-mania-1844', 'glasgow-ayr')).toEqual(['Dalry', 'Irvine', 'Troon']);
    expect(stopsOf('railway-interest-1848', 'london-north-western')).toEqual(expect.arrayContaining(['Nuneaton', 'Atherstone', 'Tamworth', 'Lichfield', 'Rugeley']));
    expect(stopsOf('railway-interest-1848', 'norfolk')).toEqual(expect.arrayContaining(['Wymondham', 'Thetford']));
    expect(stopsOf('railway-interest-1848', 'caledonian')).toEqual(expect.arrayContaining(['Lockerbie']));
    expect(stopsOf('railway-interest-1848', 'north-british')).toEqual(['Dunbar']);
  });

  it('run where they ran', () => {
    // The North Midland went by Rotherham, not Sheffield, and the Midland's own line to Sheffield came in 1870.
    for (const id of ['railway-mania-1844', 'railway-interest-1848']) expect(pairs(id, 'midland')).toEqual(expect.arrayContaining(['chesterfield>rotherham', 'sheffield>rotherham', 'rotherham>normanton']));
    expect(pairs('railway-mania-1844', 'midland')).not.toContain('chesterfield>sheffield');
    // Bolton had its lines to Manchester and Preston by 1844.
    expect(pairs('railway-mania-1844', 'manchester-bolton')).toEqual(['manchester>bolton']);
    expect(pairs('railway-mania-1844', 'north-union')).toContain('bolton>preston');
    expect(stopsOf('railway-mania-1844', 'north-union')).toEqual(['Chorley']);
  });

  it('pass by the places they never reached', () => {
    expect(stopsOf('railway-interest-1848', 'london-north-western')).not.toContain('Nantwich');
    expect(stopsOf('railway-interest-1848', 'north-british')).not.toContain('Dalkeith');
    expect(stopsOf('railway-mania-1844', 'taff-vale')).not.toContain('Aberdare');
  });
});
