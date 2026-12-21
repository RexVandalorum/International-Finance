import { describe, expect, it } from 'vitest';
import { splitShares } from './board';
import { stockDividend } from './scrip';
import { averageCost, newRailGame, type RailGameState } from './railGame';
import { parseSave, stringifySave } from './saveGame';

const ROAD='hudson-river';
const setup=(held=3,known=3):RailGameState=>{
  const g=newRailGame('trunk-lines-1865',271);
  g.holdings[ROAD]=held;
  g.shareBasis={[ROAD]:{shares:known,cost:known*100}};
  g.companies[ROAD]!.price=100;
  return g;
};
const saved=(g:RailGameState)=>parseSave(stringifySave(g));

describe('whole-share cost basis through stock dividends and splits',()=>{
  it('preserves total paid cost and writes a loadable save for fractional-ratio scrip',()=>{
    const g=setup();
    stockDividend(g,ROAD,1.6);
    expect(g.holdings[ROAD]).toBe(5);
    expect(g.shareBasis![ROAD]).toEqual({shares:5,cost:300});
    expect(averageCost(g,ROAD)).toBe(60);
    expect(saved(g).shareBasis).toEqual(g.shareBasis);
    // Consecutive arbitrary ratios previously accumulated fractional shares.
    stockDividend(g,ROAD,1.3);
    expect(g.holdings[ROAD]).toBe(7);
    expect(g.shareBasis![ROAD]).toEqual({shares:7,cost:300});
    expect(saved(g).shareBasis).toEqual(g.shareBasis);
  });
  it('rounds a three-for-two board split in exactly the same way as holdings',()=>{
    const g=setup();
    expect(splitShares(g,ROAD,1.5)).toBe(0);
    expect(g.holdings[ROAD]).toBe(5);
    expect(g.shareBasis![ROAD]).toEqual({shares:5,cost:300});
    expect(saved(g).shareBasis).toEqual(g.shareBasis);
  });
  it('keeps whole reverse-split shares and removes only the fractional cost',()=>{
    const g=setup(),cash=g.cash;
    expect(splitShares(g,ROAD,.5)).toBe(100);
    expect(g.cash).toBe(cash+100);
    expect(g.holdings[ROAD]).toBe(1);
    expect(g.shareBasis![ROAD]).toEqual({shares:1,cost:200});
    expect(saved(g).shareBasis).toEqual(g.shareBasis);
    splitShares(g,ROAD,.5);
    expect(g.holdings[ROAD]).toBeUndefined();
    expect(g.shareBasis![ROAD]).toBeUndefined();
    expect(saved(g).shareBasis).toEqual({});
  });
  it('does not invent missing legacy purchase history on splits',()=>{
    const g=setup(4,3);
    expect(splitShares(g,ROAD,.5)).toBe(0);
    expect(g.holdings[ROAD]).toBe(2);
    expect(g.shareBasis![ROAD]).toEqual({shares:1,cost:200});
    expect(saved(g).shareBasis).toEqual(g.shareBasis);
    delete g.shareBasis![ROAD];
    stockDividend(g,ROAD,1.6);
    expect(g.shareBasis![ROAD]).toBeUndefined();
    expect(saved(g).shareBasis).toEqual({});
  });
  it('still rejects a malformed fractional share-basis count',()=>{
    const g=setup();
    g.shareBasis![ROAD]!.shares=3.5;
    expect(()=>stringifySave(g)).toThrow('state.shareBasis.'+ROAD+'.shares');
  });
});
