import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf, railNetWorth } from '../../sim/rail/railGame';
import { loanRoom } from '../../sim/rail/loans';
import { PLAYER } from '../../sim/rail/control';
import { buildDeskModel } from './deskModel';

describe('Baron’s Desk read-only projection',()=>{
  it('summarizes current state in all seven historical scenarios without changing a saved field',()=>{
    for(const id of ['indiana-1840','railway-mania-1844','gateway-1847','ny-central-1853','pacific-race-1864','south-1865','trunk-lines-1865']){
      const g=newRailGame(id,271);
      const before=structuredClone(g);
      const m=buildDeskModel(g,worldOf(g).network);
      expect(m.cash).toBe(g.cash);
      expect(m.worth).toBe(railNetWorth(g));
      expect(m.credit).toBeLessThanOrEqual(loanRoom(g));
      expect(m.roads.map(r=>r.id).sort()).toEqual(Object.keys(g.companies).filter(id=>g.companies[id]!.controller===PLAYER).sort());
      expect(g).toEqual(before);
    }
  });
  it('separates company treasury and personal finances, and uses actual last results',()=>{
    const g=newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'});
    const id=Object.keys(g.companies).find(id=>g.companies[id]!.controller===PLAYER)!;
    const c=g.companies[id]!;
    expect(c).toBeDefined();
    c.issues=[{bank:'test',amount:12345,rate:.05,year:g.year,month:g.month,sinking:0}];
    c.strike=2;
    g.cash=98765;
    const before=structuredClone(g);
    const m=buildDeskModel(g,worldOf(g).network);
    const row=m.roads.find(r=>r.id===id)!;
    expect(m.cash).toBe(98765);
    expect(row.treasury).toBe(c.treasury);
    expect(row.net).toBe(c.results.at(-1)?.net);
    expect(row.dueNow).toBe(12345);
    expect(m.notices.find(n=>n.id===`bond:${id}`)?.target).toEqual({road:id,tab:'finances'});
    expect(m.notices.find(n=>n.id===`strike:${id}`)?.target).toEqual({road:id,tab:'labor'});
    expect(g).toEqual(before);
  });
  it('warns of worn track, a rate war and a rival stake near your own',()=>{
    const g=newRailGame('trunk-lines-1865',271,{baron:'vanderbilt'});
    const id=Object.keys(g.companies).find(id=>g.companies[id]!.controller===PLAYER)!;
    const c=g.companies[id]!;
    c.condition=0.4;
    c.warMonths=3;
    const rival=Object.keys(c.stakes).find(h=>h!==PLAYER) ?? 'drew';
    c.stakes[rival]=(g.holdings[id] ?? 0)+1;
    const m=buildDeskModel(g,worldOf(g).network);
    expect(m.notices.find(n=>n.id===`track:${id}`)?.target).toEqual({road:id});
    expect(m.notices.find(n=>n.id===`war:${id}`)?.priority).toBe(2);
    const control=m.notices.find(n=>n.id===`control:${id}`);
    expect(control?.priority).toBe(0);
    expect(control?.target).toEqual({drawer:'railroads',road:id});
  });
  it('shows only arrived news and current votes, and sorts urgent notices first',()=>{
    const g=newRailGame('trunk-lines-1865',271);
    g.cash=-100;
    g.news=[{kind:'politics',text:'Already received',day:1},{kind:'rivals',text:'Future letter',day:2}];
    g.federal={bills:[{id:'tariff',support:0,monthsLeft:1}],passed:[],waiting:{}};
    const m=buildDeskModel(g,worldOf(g).network);
    expect(m.news.map(n=>n.text)).toEqual(['Already received']);
    expect(m.notices[0]?.id).toBe('overdrawn');
    expect(m.notices.some(n=>n.id==='vote:f:tariff')).toBe(true);
    expect(m.notices.every((n,i)=>i===0||m.notices[i-1]!.priority<=n.priority)).toBe(true);
    g.finished=true;
    const finished=buildDeskModel(g,worldOf(g).network);
    expect(finished.notices).toEqual([]);
  });
  it('handles no controlled roads and absent legacy histories without invented values',()=>{
    const g=newRailGame('trunk-lines-1865',271,{sandbox:{roads:0,roadIds:[],history:'random',endYear:null,cash:5_000_000}});
    delete g.cashBook; delete g.worthBook;
    const m=buildDeskModel(g,worldOf(g).network);
    expect(m.roads).toEqual([]);
    expect(m.income).toBeUndefined();
    expect(m.cashChange).toBeUndefined();
    expect(m.movers).toEqual([]);
  });
});
