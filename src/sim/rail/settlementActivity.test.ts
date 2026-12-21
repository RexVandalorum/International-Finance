import { describe, expect, it } from 'vitest';
import { newRailGame, type RailGameState } from './railGame';
import { daysIn } from './calendar';
import { command, nextDay, SimulationSession, type DayExecutionContext, type SettlementActivity } from './scheduler';

const last = () => { let g = newRailGame('indiana-1840',271); while (g.clock.day < daysIn(g.year,g.month)) g=nextDay(g); return g; };
describe('settlement transport feedback stays outside game state', () => {
  it('reports background, queued orders, local fallback and clears only at commit', () => {
    const g=last(), road=Object.keys(g.companies)[0]!, buy={type:'buy',railroad:road,shares:1} as const;
    const statuses:(SettlementActivity|null)[] = [], commits:RailGameState[]=[];
    const session=new SimulationSession(g,s=>commits.push(s),undefined,undefined,undefined,a=>statuses.push(a));
    let done!:(s:RailGameState)=>void, ctx!:DayExecutionContext;
    session.tick((_g,d,_f,c)=>{done=d;ctx=c;});
    session.submit(buy);session.submit(buy);
    ctx.progress('local');
    expect(session.state).toBe(g);expect(session.queuedCount).toBe(2);
    expect(commits).toHaveLength(0);
    expect(statuses).toEqual([{phase:'background',queued:0},{phase:'background',queued:1},{phase:'background',queued:2},{phase:'local',queued:2}]);
    const closed=nextDay(g);
    done(closed);done(closed);ctx.progress('background');
    expect(commits).toHaveLength(1);
    expect(session.state).toEqual(command(command(closed,buy),buy));
    expect(statuses.at(-1)).toBeNull();expect(ctx.isCurrent()).toBe(false);
    expect(statuses).toHaveLength(5);
    session.tick((s,d)=>d(nextDay(s))); // ordinary days do not report settlement activity
    expect(statuses).toHaveLength(5);
  });
  it('clears status on replacement and failure, rejects obsolete progress and allows retry', () => {
    const g=last(), replacement=newRailGame('indiana-1840',3);
    const statuses:(SettlementActivity|null)[] = [], errors:unknown[]=[];
    const session=new SimulationSession(g,()=>{},undefined,undefined,e=>errors.push(e),a=>statuses.push(a));
    let ctx!:DayExecutionContext, oldDone!:(s:RailGameState)=>void, oldFail!:(e:unknown)=>void;
    session.tick((_g,d,f,c)=>{ctx=c;oldDone=d;oldFail=f;});
    session.replace(replacement);ctx.progress('local');oldDone(g);oldFail('old');
    expect(ctx.isCurrent()).toBe(false);expect(session.state).toBe(replacement);expect(statuses).toEqual([{phase:'background',queued:0},null]);expect(errors).toHaveLength(0);
    session.replace(g);
    session.tick((_g,_d,f,c)=>{c.progress('local');f('simulated failure');});
    expect(session.state).toBe(g);expect(session.busy).toBe(false);expect(errors).toEqual(['simulated failure']);expect(statuses.at(-1)).toBeNull();
    session.tick((s,d)=>d(nextDay(s)));expect(session.state.clock.day).toBe(1);expect(statuses.at(-1)).toBeNull();
  });
});
