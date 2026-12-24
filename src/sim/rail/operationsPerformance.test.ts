import { describe, expect, it } from 'vitest';
import { largestCarriedFlows, type CarriedFlow } from './operations';
import type { Freight } from './types';

const categories: Freight[] = ['grain', 'livestock', 'coal', 'merchandise', 'passengers'];
const factor = (f: Freight) => ({ grain: 0.8, livestock: 1, coal: 1.35, iron: 1, merchandise: 0, passengers: 0.9 })[f];
const original = (rows: CarriedFlow[], adjust: (f: Freight) => number) =>
  rows.filter(r => r.volume > 0).map(r => ({ ...r, revenue: r.revenue * adjust(r.freight) }))
    .sort((a,b) => b.revenue-a.revenue).slice(0,6);

describe('bounded carried-flow report selection', () => {
  it('matches the former stable full sort for diverse and tied adjusted receipts', () => {
    const rows: CarriedFlow[] = Array.from({length: 1200}, (_,i) => ({
      from: 'a'+i, to: 'b'+(i%17), freight: categories[i%5]!,
      volume: i%13===0 ? 0 : i%9,
      revenue: ((i*53)%211)-5,
    }));
    const before=structuredClone(rows);
    for (const adjust of [factor, () => 0, () => 1]) {
      expect(largestCarriedFlows(rows,adjust)).toEqual(original(rows,adjust));
      expect(largestCarriedFlows(rows.values(),adjust)).toEqual(original(rows,adjust));
    }
    expect(rows).toEqual(before);
  });
  it('keeps the earliest six when more than six rows tie at the cutoff', () => {
    const rows: CarriedFlow[] = Array.from({length: 15}, (_,i)=>({from:'a'+i,to:'b',freight:'coal',volume:i===2?0:10,revenue:42}));
    expect(largestCarriedFlows(rows,()=>1).map(r=>r.from)).toEqual(['a0','a1','a3','a4','a5','a6']);
    expect(largestCarriedFlows(rows.slice(0,3),()=>1)).toEqual(original(rows.slice(0,3),()=>1));
    expect(largestCarriedFlows([],()=>1)).toEqual([]);
  });
});
