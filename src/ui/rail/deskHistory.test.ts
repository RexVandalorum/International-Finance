import { describe, it, expect } from 'vitest';
import { newRailGame, railStep, worldOf } from '../../sim/rail/railGame';
import { periodIndex } from '../../sim/rail/monthClose';
import { journalFor, recordOrder, attachJournal } from '../../sim/rail/deskJournal';
import { makeSave, readSave } from '../../sim/rail/saveGame';
import { householdDetail } from '../../sim/rail/householdDetail';
import { deskHistory, inRange } from './deskHistory';
import { currentPositions } from '../../sim/rail/report';

describe('Desk history',()=>{
  it('includes both selected months even across a new year',()=>{
    const within=inRange({start:periodIndex({year:1865,month:12}),end:periodIndex({year:1866,month:1})});
    expect([11,12,1,2].filter(month=>within({year:month<3?1866:1865,month}))).toEqual([12,1]);
  });
  it('persists accepted orders without adding simulation fields or repeating trades',()=>{
    const g=newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'});
    const next={...g,cash:g.cash+500};
    const entries=recordOrder([],g,next,{type:'takeLoan',amount:500});
    expect(recordOrder(entries,next,next,{type:'repayLoan',amount:1})).toBe(entries);
    expect(recordOrder(entries,next,g,{type:'buy',railroad:'example',shares:1})).toBe(entries);
    // Tidying the Desk and the atlas are no dealings.
    expect(recordOrder(entries,next,g,{type:'dropMatter',key:'net:example'})).toBe(entries);
    expect(recordOrder(entries,next,g,{type:'plate',do:'drop',id:1})).toBe(entries);
    attachJournal(next,entries);
    const saved=makeSave(next);
    expect(saved.state).not.toHaveProperty('deskJournal');
    const restored=readSave(JSON.parse(JSON.stringify(saved)));
    expect(journalFor(restored)[0]).toMatchObject({cash:500,day:g.clock.day});
    expect(journalFor(readSave({...saved,deskJournal:[null,{}]}))).toEqual([]);
    expect(journalFor(readSave(makeSave(g)))).toEqual([]);
  });
  it('shows only arrived reports and transactions in range and leaves live accounts alone',()=>{
    const g=newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'});
    const {year,month}=g;
    g.news=[{kind:'personal',from:'press',text:'arrived',day:1},{kind:'personal',from:'press',text:'future',day:25}];
    g.ledger=[{year,month,id:'abc',qty:5,amount:70,side:'buy'},{year:year-1,month,id:'def',qty:6,amount:80,side:'buy'}];
    const before=structuredClone(g);
    const h=deskHistory(g,worldOf(g).network,{start:periodIndex(g),end:periodIndex(g)});
    expect(h.news.map(x=>x.n.text)).toEqual(['arrived']);
    expect(h.actions.map(x=>x.cash)).toEqual([-70]);
    expect(currentPositions(g,0).length).toBeGreaterThan(0);
    expect(g).toEqual(before);
  });
  it('names the possession bought or sold as the player chose it',()=>{
    let g=newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'});
    g.cash=5_000_000;
    let entries=recordOrder([],g,g=railStep(g,{type:'buyItem',item:'yacht',variant:'launch'}),{type:'buyItem',item:'yacht',variant:'launch'},householdDetail);
    entries=recordOrder(entries,g,g=railStep(g,{type:'buyItem',item:'opera',variant:'academy'}),{type:'buyItem',item:'opera',variant:'academy'},householdDetail);
    entries=recordOrder(entries,g,railStep(g,{type:'sellItem',item:'yacht'}),{type:'sellItem',item:'yacht'},householdDetail);
    expect(entries.map(e=>e.title+' · '+e.detail)).toEqual([
      'Bought a Steam Launch · ','Bought a Box at Academy of Music, New York · ','Sold a Steam Launch · ']);
  });
});
