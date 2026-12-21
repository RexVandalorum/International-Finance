import { describe, expect, it } from 'vitest';
import type { RailMapProps } from './RailMap';
import type { Network } from '../../sim/rail/network';
import { sameMapPresentation } from './mapPresentation';

const network = {} as Network;
const p: RailMapProps = { network, onSelect: () => {}, selection: null, route: null, mode:'control', roads:'all', fill:true,
  controllers:{a:'player'}, density:{'a|u~v':30}, grown:{u:1.2}, projects:[{id:'p',railroad:'a',owner:'player',from:'u',to:'v',stage:'building',spent:30,cost:100,miles:60,junction:{at:[1,2]}}],
  pick:{road:'a',from:'u',to:'v',via:['w'],spur:true}, names:true, terrainColor:true, resources:true };
const clone = ():RailMapProps => ({...p,controllers:{...p.controllers},density:{...p.density},grown:{...p.grown},projects:structuredClone(p.projects),pick:structuredClone(p.pick)});

describe('desk map visual identity', () => {
  it('skips clones of the same presentation, including daily controller and project snapshots', () => {
    expect(sameMapPresentation(p,clone())).toBe(true);
    expect(sameMapPresentation(p,{...clone(),density:{'a|u~v':50}})).toBe(true);
  });
  it('redraws actual changes in ownership, growth, project progress, junction and construction pick', () => {
    const changes: RailMapProps[] = [
      {...clone(),controllers:{a:'board'}}, {...clone(),grown:{u:1.3}}, {...clone(),grown:{u:1.2,v:1}},
      {...clone(),projects:[]}, {...clone(),projects:[{...p.projects![0]!,spent:31}]},
      {...clone(),projects:[{...p.projects![0]!,owner:'board'}]}, {...clone(),projects:[{...p.projects![0]!,stage:'charter' as const}]},
      {...clone(),projects:[{...p.projects![0]!,junction:{at:[2,2] as [number,number]}}]},
      {...clone(),pick:{...p.pick!,via:['other']}}, {...clone(),pick:undefined},
    ];
    for (const b of changes) expect(sameMapPresentation(p,b)).toBe(false);
  });
  it('honors network, handler, layers, selection and traffic changes', () => {
    const changes: RailMapProps[] = [
      {...clone(),network:{} as Network}, {...clone(),onSelect:()=>{}}, {...clone(),selection:{kind:'city' as const,id:'u'}},
      {...clone(),roads:'mine' as const}, {...clone(),names:false}, {...clone(),terrainColor:false}, {...clone(),resources:false},
      {...clone(),mode:'traffic' as const}, {...clone(),centerOn:'a'}, {...clone(),fill:false},
    ];
    for (const b of changes) expect(sameMapPresentation(p,b)).toBe(false);
    const traffic: RailMapProps = {...p,mode:'traffic'};
    expect(sameMapPresentation(traffic,{...traffic,density:{'a|u~v':31}})).toBe(false);
    expect(sameMapPresentation(traffic,{...traffic,density:{...traffic.density}})).toBe(true);
  });
});
