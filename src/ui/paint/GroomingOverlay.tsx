import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { MESH_TRIANGLES, moveStudioMeshPoint, studioDisplayMesh, type StudioLayer, type StudioPoint, type StudioRecipe } from '../../../scripts/portrait-studio/pe4/studio.mjs';
type Props={recipe:StudioRecipe;layer:StudioLayer;onChange:(recipe:StudioRecipe)=>void};
type Drag={pointer:number;index:number;dx:number;dy:number;base:string;style:string;layer:StudioLayer};
const pointNames=['top left','top center','top right','middle left','middle center','middle right','bottom left','bottom center','bottom right'];

// An overlay only: raster output and save formats never receive UI graphics.
// Screen-to-viewBox conversion handles responsive resizing and CSS letterbox.
export function GroomingOverlay({recipe,layer,onChange}:Props){
 const points=studioDisplayMesh(recipe,layer);
 const drag=useRef<Drag|undefined>(undefined);
 const location=(e:PointerEvent<SVGSVGElement>):StudioPoint|undefined=>{
  const svg=e.currentTarget,matrix=svg.getScreenCTM();if(!matrix)return undefined;
  const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(matrix.inverse());return [q.x,q.y];
 };
 const move=(i:number,p:StudioPoint)=>{
  const next=moveStudioMeshPoint(recipe,layer,i,p);if(next&&JSON.stringify(next)!==JSON.stringify(recipe))onChange(next);
 };
 const down=(e:PointerEvent<SVGSVGElement>)=>{
  if(!points||e.button!==0)return;
  const p=location(e);if(!p)return;
  let nearest=-1,distance=16;
  points.forEach(([x,y],i)=>{const d=Math.hypot(x-p[0],y-p[1]);if(d<distance){nearest=i;distance=d;}});
  const point=points[nearest];if(nearest<0||!point)return;
  e.preventDefault();drag.current={pointer:e.pointerId,index:nearest,dx:point[0]-p[0],dy:point[1]-p[1],base:recipe.base,style:recipe[layer],layer};
  e.currentTarget.setPointerCapture(e.pointerId);
 };
 const moving=(e:PointerEvent<SVGSVGElement>)=>{
  const d=drag.current;if(!d||d.pointer!==e.pointerId||d.base!==recipe.base||d.layer!==layer||d.style!==recipe[layer])return;
  const p=location(e);if(p)move(d.index,[p[0]+d.dx,p[1]+d.dy]);
 };
 const stop=(e:PointerEvent<SVGSVGElement>)=>{if(drag.current?.pointer===e.pointerId)drag.current=undefined;};
 const keyMove=(e:KeyboardEvent<SVGGElement>,i:number)=>{
  const point=points?.[i];if(!point)return;
  const step=e.shiftKey?5:1;
  const delta:Record<string,StudioPoint>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
  const d=delta[e.key];if(!d)return;
  e.preventDefault();move(i,[point[0]+d[0],point[1]+d[1]]);
 };
 if(!points)return null;
 return <svg className="grooming-overlay" viewBox="0 0 360 480" preserveAspectRatio="xMidYMid meet" role="group" aria-label={layer==='hair'?'Hair alignment grid':'Facial hair alignment grid'}
  onPointerDown={down} onPointerMove={moving} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
  {MESH_TRIANGLES.map((tri,i)=><polygon key={i} points={tri.map(j=>points[j]?.join(',')).join(' ')} className="grooming-triangle"/>)}
  {points.map(([x,y],i)=><g key={i} role="button" tabIndex={0} aria-label={`${layer==='hair'?'Hair':'Facial hair'} point ${i+1}: ${pointNames[i]}`} aria-roledescription="draggable control point" onKeyDown={e=>keyMove(e,i)} className="grooming-handle" data-mesh-point={i}>
   <circle cx={x} cy={y} r="6.5" className="grooming-hit"/><circle cx={x} cy={y} r="4.2" className="grooming-dot"/>
  </g>)}
 </svg>;
}
