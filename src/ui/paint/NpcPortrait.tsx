import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import type { PaintedPortrait } from '../../sim/rail/portraitDesign';
import { Likeness } from './Likeness';
/** Decorative likeness, always accompanied by a visible label. */
export function NpcPortrait({ portrait, illustration, size=34, representative=false }: {portrait?:PaintedPortrait;illustration?:string;size?:number;representative?:boolean}) {
  if(!portrait && !illustration) return null;
  return <span className="npc-portrait" aria-hidden="true" data-npc-sitter={illustration ? undefined : portrait?.sitter} title={representative && !illustration?'Fictional representative portrait':undefined}><Likeness illustration={illustration} p={{...DEFAULT_PORTRAIT,...(portrait ? {painted:portrait} : {})}} size={size} mount={false} label="" /></span>;
}
