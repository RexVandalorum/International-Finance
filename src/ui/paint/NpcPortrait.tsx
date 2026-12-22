import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import type { PaintedPortrait } from '../../sim/rail/portraitDesign';
import { Likeness } from './Likeness';
/** Decorative likeness, always accompanied by a visible label. */
export function NpcPortrait({ portrait, size=34, representative=false }: {portrait?:PaintedPortrait;size?:number;representative?:boolean}) {
  if(!portrait) return null;
  return <span className="npc-portrait" aria-hidden="true" data-npc-sitter={portrait.sitter} title={representative?'Fictional representative portrait':undefined}><Likeness p={{...DEFAULT_PORTRAIT,painted:portrait}} size={size} mount={false} label="" /></span>;
}
