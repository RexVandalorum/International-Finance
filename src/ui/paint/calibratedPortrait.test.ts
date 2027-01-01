import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { DEFAULT_P2_PAINTED_PORTRAIT } from '../../sim/rail/portraitDesign';
import { newRailGame } from '../../sim/rail/railGame';
import { parseSave, stringifySave } from '../../sim/rail/saveGame';
import { defaultStudioRecipe, randomStudioRecipe, studioDisplayMesh, moveStudioMeshPoint } from '../../../scripts/portrait-studio/pe4/studio.mjs';
import { portraitCode, readCode } from './PortraitStudio';
import { Likeness } from './Likeness';

describe('PE5 calibrated portrait persistence',()=>{
 const studio={...defaultStudioRecipe('base-1'),eyewear:'gold',eyeFit:{x:-3,y:2,scale:105},ornament:'stickpin',cloth:'navy',backdrop:'office',mirror:true,face:{...defaultStudioRecipe('base-1').face,eyeSpacing:.5}};
 const hair=studioDisplayMesh(studio,'hair')![4]!;
 const facial=studioDisplayMesh(studio,'facial')![4]!;
 const hairAdjusted=moveStudioMeshPoint(studio,'hair',4,[hair[0]+4,hair[1]+3])!;
 const fitted=moveStudioMeshPoint(hairAdjusted,'facial',4,[facial[0]+2,facial[1]+1])!;
 const portrait={...DEFAULT_PORTRAIT,painted:DEFAULT_P2_PAINTED_PORTRAIT,studio:fitted};
 it('persists exact custom recipes alongside existing catalog fallback without altering seed',()=>{
  const game=newRailGame('trunk-lines-1865',271,{name:'Test Baron',portrait});
  const legacy=newRailGame('trunk-lines-1865',271,{name:'Test Baron',portrait:{...DEFAULT_PORTRAIT,painted:DEFAULT_P2_PAINTED_PORTRAIT}});
  const saved=parseSave(stringifySave(game));
  expect(saved.player?.portrait).toEqual(portrait);
  expect(saved.seed).toBe(game.seed);
  expect(game.seed).toBe(legacy.seed);
  expect(parseSave(stringifySave(legacy)).player?.portrait.studio).toBeUndefined();
  expect(randomStudioRecipe(game.player!.portrait.studio!.base,game.seed,'agent:x')).toEqual(randomStudioRecipe('base-1',game.seed,'agent:x'));
 });
 it('preserves portrait codes and safely handles a future recipe version',()=>{
  expect(readCode(portraitCode(portrait),DEFAULT_PORTRAIT)?.studio).toEqual(fitted);
  expect(fitted.hairMesh).toBeDefined();
  expect(fitted.facialMesh).toBeDefined();
  const unknown={...portrait,studio:{...studio,version:99 as 1}};
  const decoded=readCode(portraitCode(unknown),DEFAULT_PORTRAIT);
  expect(decoded?.studio).toBeUndefined();
  expect(decoded?.painted).toEqual(portrait.painted);
  expect(renderToStaticMarkup(createElement(Likeness,{p:unknown}))).toContain('painted-portrait-sitter');
 });
 it('round-trips an expanded South Asian sitter and calibrated grooming',()=>{
  const base=defaultStudioRecipe('base-ind-m-m-2');
  const recipe={...base,facial:'beard',eyewear:'tortoise',ornament:'watch-chain'};
  const lip=studioDisplayMesh(recipe,'facial')![4]!;
  const adjusted=moveStudioMeshPoint(recipe,'facial',4,[lip[0]+3,lip[1]+2])!;
  const custom={...portrait,studio:adjusted};
  const game=newRailGame('trunk-lines-1865',271,{name:'Expanded sitter',portrait:custom});
  expect(parseSave(stringifySave(game)).player?.portrait.studio).toEqual(adjusted);
  expect(readCode(portraitCode(custom),DEFAULT_PORTRAIT)?.studio).toEqual(adjusted);
 });
 it('round-trips the two new ancestries and adjustable close-shaven hair',()=>{
  for(const id of ['base-mea-m-m-2','base-iam-m-m-2'] as const){
   const recipe={...defaultStudioRecipe(id),hair:'buzz-stubble',hairColor:'grey'};
   const center=studioDisplayMesh(recipe,'hair')![4]!;
   const fitted=moveStudioMeshPoint(recipe,'hair',4,[center[0]+2,center[1]+2])!;
   const custom={...portrait,studio:fitted};
   const game=newRailGame('trunk-lines-1865',271,{name:'New sitter',portrait:custom});
   expect(parseSave(stringifySave(game)).player?.portrait.studio).toEqual(fitted);
   expect(readCode(portraitCode(custom),DEFAULT_PORTRAIT)?.studio).toEqual(fitted);
  }
 });
 it('uses the legacy painted likeness until rendering is available',()=>{
  expect(renderToStaticMarkup(createElement(Likeness,{p:portrait}))).toContain('painted-portrait-sitter');
 });
});
