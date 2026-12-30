import { describe,expect,it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { agentRosterPortrait,officerPortrait,distinctOfficerFace,occupiedOfficerFaces,reporterPortrait } from '../../sim/rail/npcPortraits';
import { filterPortraitCatalog,portraitAgeAt } from '../../sim/rail/portraitCatalog';
import { candidates } from '../../sim/rail/executives';
import { railBoardPlan } from '../../sim/rail/boardHire';
import { PLAYER } from '../../sim/rail/control';
import { newRailGame,railStep,sentBy,type RailNews } from '../../sim/rail/railGame';
import { stringifySave,parseSave } from '../../sim/rail/saveGame';
import { ManCard,OfficeTiles } from '../rail/OfficerTiles';
import { AgentsPanel } from '../rail/AgentsPanel';
import { LobbyistHire } from '../rail/LobbyPanel';
import { politicianPainting, lobbyistPainting } from './politicianPaintings';
const GAME='trunk-lines-1865';
describe('P3B live NPC portrait integration',()=>{
  it('uses the same stable roster portrait before and after hiring and saving',()=>{
    const game=newRailGame(GAME,271,{name:'Portrait Test'}), before=game.rngState;
    const p=agentRosterPortrait(game,'attorney','nassau');
    expect(p).toBeDefined();
    expect(filterPortraitCatalog({gender:'male',age:'young'}).some(s=>s.id===p?.sitter)).toBe(true);
    const hired=railStep(game,{type:'hireAgent',kind:'attorney',id:'nassau'});
    expect(hired.agents?.attorney).toBe('nassau');
    const saved=parseSave(stringifySave(hired));
    expect(agentRosterPortrait(saved,'attorney','nassau')).toEqual(p);
    const rehired=railStep(railStep(saved,{type:'hireAgent',kind:'attorney',id:null}),{type:'hireAgent',kind:'attorney',id:'nassau'});
    expect(agentRosterPortrait(rehired,'attorney','nassau')).toEqual(p);
    expect(game.rngState).toBe(before);
    expect(agentRosterPortrait(game,'lobby','ward')).toBeUndefined();
    const html=renderToStaticMarkup(createElement(AgentsPanel,{game:saved,act:()=>{}}));
    expect(html).toContain('data-npc-sitter="'+p?.sitter+'"');
  });
  it('retains the exact candidate portrait through hires and board appointments',()=>{
    const game=newRailGame(GAME,271,{name:'Portrait Test'});
    game.companies.harlem!.controller=PLAYER;
    game.holdings.harlem=Math.floor(game.companies.harlem!.shares*.3);
    const p=candidates(game,'harlem','engineer')[0]!;
    expect(p.portrait).toBeDefined();
    expect(filterPortraitCatalog({gender:'male',age:portraitAgeAt(p.age!,0)}).some(s=>s.id===p.portrait?.sitter)).toBe(true);
    const hired=railStep(game,{type:'hire',railroad:'harlem',post:'engineer',candidate:0});
    const restored=parseSave(stringifySave(hired));
    const e=restored.companies.harlem!.execs!.engineer!;
    expect(officerPortrait(e)).toEqual(p.portrait);
    expect(officerPortrait({...e,skill:.9,patience:1})).toEqual(p.portrait);
    const html=renderToStaticMarkup(createElement(ManCard,{e,kind:'road'}));
    expect(html).toContain('data-npc-sitter="'+e.portrait?.sitter+'"');
    const tiles=renderToStaticMarkup(createElement(OfficeTiles,{tiles:[{id:'engineer',icon:'shovel',title:'Chief engineer',holder:e}],open:null,setOpen:()=>{},body:()=>null}));
    expect(tiles).toContain('data-npc-sitter="'+e.portrait?.sitter+'"');
    const plan=railBoardPlan(hired,'harlem','improve');
    const after=railStep(hired,{type:'boardHire',railroad:'harlem',brief:'improve'});
    for(const move of plan.filter(m=>m.hire)) expect(after.companies.harlem!.execs?.[move.post]?.portrait).toEqual(move.hire?.portrait);
  });
  it('supports legacy officers and does not assign a random portrait to the player',()=>{
    const game=newRailGame(GAME,1), e=candidates(game,'harlem','engineer')[0]!;
    const legacy={...e,portrait:undefined};
    expect(officerPortrait(legacy)).toBeDefined();
    expect(officerPortrait({...legacy,age:70,skill:.9})).toEqual(officerPortrait(legacy));
    expect(officerPortrait({...e,self:true})).toBeUndefined();
    expect(officerPortrait({...e,portrait:{...e.portrait!,sitter:'bad' as never}})).toEqual(officerPortrait(legacy));
  });
});

describe('P3C identity and correspondence',()=>{
  it('reserves an alternate face without changing the officer or exhausting gameplay choices',()=>{
    const game=newRailGame(GAME,271,{name:'Portrait Test'});
    const original=candidates(game,'harlem','engineer')[0]!;
    const used=new Set([original.portrait!.sitter]);
    const alternate=distinctOfficerFace(original,used);
    expect(alternate.portrait!.sitter).not.toBe(original.portrait!.sitter);
    expect({...alternate,portrait:original.portrait}).toEqual(original);
    expect(alternate.portrait).toEqual({...original.portrait,sitter:alternate.portrait!.sitter});
    const pool=filterPortraitCatalog({gender:'male',age:portraitAgeAt(original.age!,0)});
    expect(distinctOfficerFace(original,new Set(pool.map(s=>s.id)))).toEqual(original);
    game.companies.harlem!.execs={engineer:original};
    expect(occupiedOfficerFaces(game).has(original.portrait!.sitter)).toBe(true);
    expect(officerPortrait(original)).toEqual(original.portrait);
    const offers=candidates(game,'harlem','engineer');
    expect(offers[0]!.portrait!.sitter).not.toBe(original.portrait!.sitter);
    expect(new Set(offers.map(o=>o.portrait!.sitter)).size).toBe(3);
  });
  it('keeps source portrait snapshots even after the sender is dismissed',()=>{
    const game=newRailGame(GAME,271,{name:'Portrait Test'});
    game.agents={attorney:'nassau'};
    const p=reporterPortrait(game,'attorney');
    const news: RailNews[]=[{kind:'personal',text:'A letter'},{kind:'personal',text:'Different source',from:'broker'}];
    sentBy(news,0,'attorney',p);
    expect(news[0]!.reporterPortrait).toEqual(p);
    expect(news[1]!.reporterPortrait).toBeUndefined();
    game.news=news;
    game.agents={};
    const saved=parseSave(stringifySave(game));
    expect(saved.news[0]!.reporterPortrait).toEqual(p);
    expect(reporterPortrait(saved,'attorney')).toBeUndefined();
    expect(reporterPortrait(saved,'broker')).toBeUndefined();
  });
});


describe('P6D approved historical political portraits',()=>{
  it('resolves each approved boss and leaves held and speculative portraits uninstalled',()=>{
    const ids=['blair','bright','cameron','chandler','conkling','keyes','morton','pomeroy','tweed','wentworth','kelly','mcmanes','rasin'];
    const images=ids.map(politicianPainting);
    expect(images.every(Boolean)).toBe(true);
    expect(new Set(images).size).toBe(ids.length);
    for(const id of ['mclean','mcdonald','buckley','coppock','bonham','weed','ward','nonexistent']) expect(politicianPainting(id)).toBeUndefined();
  });
  it('matches Weed only by his historical identity and renders it in both lobbyist views',()=>{
    const art=lobbyistPainting('weed','Thurlow Weed');
    expect(art).toBeDefined();
    expect(lobbyistPainting('weed','Judge Elisha Crane')).toBeUndefined();
    expect(lobbyistPainting('weed','Gen. Beverley Ashby')).toBeUndefined();
    expect(lobbyistPainting('ward','Samuel Cutler Ward')).toBeUndefined();
    expect(lobbyistPainting('other','Thurlow Weed')).toBeUndefined();
    const game=newRailGame(GAME,271,{name:'Portrait Test'});
    expect(renderToStaticMarkup(createElement(LobbyistHire,{game,act:()=>{}}))).toContain(art!);
    game.lobbyHire='weed';
    expect(renderToStaticMarkup(createElement(LobbyistHire,{game,act:()=>{}}))).toContain(art!);
    expect(renderToStaticMarkup(createElement(AgentsPanel,{game,act:()=>{}}))).toContain(art!);
  });
});
