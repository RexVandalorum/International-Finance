import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { DEFAULT_P2_PAINTED_PORTRAIT } from '../../sim/rail/portraitDesign';
import { newRailGame } from '../../sim/rail/railGame';
import { parseSave, stringifySave } from '../../sim/rail/saveGame';
import { defaultStudioRecipe, randomStudioRecipe } from '../../../scripts/portrait-studio/pe4/studio.mjs';
import { portraitCode, readCode } from './PortraitStudio';
import { Likeness } from './Likeness';

describe('PE5 calibrated portrait persistence',()=>{
 const studio={...defaultStudioRecipe('base-1'),eyewear:'gold',eyeFit:{x:-3,y:2,scale:105},ornament:'stickpin',cloth:'navy',backdrop:'office',mirror:true,face:{...defaultStudioRecipe('base-1').face,eyeSpacing:.5}};
 const portrait={...DEFAULT_PORTRAIT,painted:DEFAULT_P2_PAINTED_PORTRAIT,studio};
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
  expect(readCode(portraitCode(portrait),DEFAULT_PORTRAIT)?.studio).toEqual(studio);
  const unknown={...portrait,studio:{...studio,version:99 as 1}};
  const decoded=readCode(portraitCode(unknown),DEFAULT_PORTRAIT);
  expect(decoded?.studio).toBeUndefined();
  expect(decoded?.painted).toEqual(portrait.painted);
  expect(renderToStaticMarkup(createElement(Likeness,{p:unknown}))).toContain('painted-portrait-sitter');
 });
 it('uses the legacy painted likeness until rendering is available',()=>{
  expect(renderToStaticMarkup(createElement(Likeness,{p:portrait}))).toContain('painted-portrait-sitter');
 });
});
