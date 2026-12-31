import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './Icons';

const labels = {
  wealth:'Financials', priority:'Immediate actions', manager:'Your manager', spending:'Personal spending', politics:'Politics',
  companies:'Companies', portfolio:'Investments', staff:'Agents', orders:'Your dealings',
  credit:'Credit & margin', market:'Markets', press:'The Gazette',
};
export type Tile = keyof typeof labels;
const icons:Record<Tile,IconName>={wealth:'stock',priority:'meeting',manager:'ledger',spending:'yours',politics:'lobby',companies:'engine',
  portfolio:'chart',staff:'agents',orders:'pay',credit:'pay',market:'chart',press:'newspaper'};
const all=Object.keys(labels) as Tile[];
const defaults=all.slice(0,9);
const key='international-finance:rail:desk-tiles';
/** Kept with the tiles when the manager's is hidden, to tell that from a list made before there was one. */
const HIDDEN='-manager';
function load() {
  try {
    const a:unknown=JSON.parse(localStorage.getItem(key)??'null');
    if(Array.isArray(a)){
      const list=[...new Set(a.filter((k):k is Tile=>all.includes(k)))];
      if(!list.includes('manager')&&!a.includes(HIDDEN))list.splice(list.indexOf('priority')+1,0,'manager');
      return list;
    }
  } catch { /* Storage may be disabled for file URLs. */ }
  return defaults;
}
let visible=load();
const listeners=new Set<()=>void>();
const subscribe=(f:()=>void)=>{listeners.add(f);return ()=>{listeners.delete(f);};};
function save(next:Tile[]){
  visible=next;
  try {localStorage.setItem(key,JSON.stringify(next.includes('manager')?next:[...next,HIDDEN]));} catch { /* In-memory settings still apply. */ }
  listeners.forEach(f=>f());
}

/** How long a finger rests on a tile's title before the tile lifts, so a swipe still scrolls the desk. */
const HOLD_MS=300;
/** How far a finger may wander while holding before it counts as a scroll. */
const SLOP=10;

type Drag={id:Tile;order:Tile[];pointer:number;lifted:boolean;x:number;y:number;last?:Tile|null};

type Box={left:number;right:number;top:number;bottom:number};
const inside=(r:Box|undefined,x:number,y:number)=>!!r&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;

/**
 * Where the held tile should go with the pointer at x,y: the new order and the tile it was put
 * before or after, or null to leave it. `last` is the tile it last changed places with; while the
 * pointer stays on that one nothing moves, so a tall or wide tile cannot swap back and forth.
 */
export function dropAt(order:Tile[],id:Tile,x:number,y:number,boxes:Map<Tile,Box>,last?:Tile|null):{order:Tile[];over:Tile}|null{
  const mine=boxes.get(id);
  const from=order.indexOf(id);
  for(const other of order){
    if(other===id)continue;
    const r=boxes.get(other);
    if(!r||x<r.left||x>r.right||y<r.top||y>r.bottom)continue;
    if(other===last)return null;
    const to=order.indexOf(other);
    // On the same row, only once past the middle of the tile.
    const sameRow=!!mine&&Math.abs(mine.top-r.top)<(r.bottom-r.top)/2;
    const mid=(r.left+r.right)/2;
    if(sameRow&&(to>from?x<mid:x>mid))return null;
    const next=order.slice();
    next.splice(from,1);
    next.splice(to,0,id);
    return {order:next,over:other};
  }
  return null;
}

export function DeskTiles({content,urgent}:{content:Record<Tile,ReactNode>;urgent:number}){
  const [edit,setEdit]=useState(false);
  const kept=useSyncExternalStore(subscribe,()=>visible);
  // The manager has a tile while you keep one.
  const has=(id:Tile)=>id!=='manager'||!!content.manager;
  const tiles=kept.filter(has);
  // With no manager to show, his tile keeps its place for the next one.
  const withManager=(next:Tile[])=>content.manager||!kept.includes('manager')?next:next.toSpliced(kept.indexOf('manager'),0,'manager');
  const [drag,setDrag]=useState<Drag|null>(null);
  const grid=useRef<HTMLDivElement>(null);
  const hold=useRef<number|undefined>(undefined);
  // The drag as it stands, for the window's listeners; tiles change place under the pointer, so it is followed on the window.
  const live=useRef<Drag|null>(null);
  const shownNow=useRef(tiles);
  shownNow.current=tiles;
  const saveOrder=useRef((order:Tile[])=>save(withManager(order)));
  saveOrder.current=(order:Tile[])=>save(withManager(order));
  const set=(d:Drag|null)=>{live.current=d;setDrag(d);};
  const active=!!drag;
  useEffect(()=>{
    if(!active)return;
    const drop=()=>{
      window.clearTimeout(hold.current);
      const d=live.current;
      if(d?.lifted&&d.order.some((id,k)=>id!==shownNow.current[k]))saveOrder.current(d.order);
      set(null);
    };
    const follow=(e:PointerEvent)=>{
      const d=live.current;
      if(!d||e.pointerId!==d.pointer)return;
      if(!d.lifted){
        // A finger that moves before the tile lifts is scrolling the desk.
        if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>SLOP)drop();
        return;
      }
      if(!grid.current)return;
      const boxes=new Map<Tile,DOMRect>();
      for(const el of grid.current.querySelectorAll<HTMLElement>('[data-tile]'))boxes.set(el.dataset.tile as Tile,el.getBoundingClientRect());
      const at=dropAt(d.order,d.id,e.clientX,e.clientY,boxes,d.last);
      if(at)set({...d,order:at.order,last:at.over});
      else if(d.last&&!inside(boxes.get(d.last),e.clientX,e.clientY))live.current={...d,last:null};
    };
    const end=(e:PointerEvent)=>{if(e.pointerId===live.current?.pointer)drop();};
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){window.clearTimeout(hold.current);set(null);}};
    window.addEventListener('pointermove',follow);
    window.addEventListener('pointerup',end);
    window.addEventListener('pointercancel',end);
    window.addEventListener('keydown',key);
    return ()=>{
      window.removeEventListener('pointermove',follow);
      window.removeEventListener('pointerup',end);
      window.removeEventListener('pointercancel',end);
      window.removeEventListener('keydown',key);
    };
  },[active]);
  // While a tile is lifted by a finger, the desk must not scroll under it. The browser only lets a
  // listener that was there when the finger came down stop the scroll, so this one stays on the tiles.
  useEffect(()=>{
    const el=grid.current;
    if(!el)return;
    const still=(e:TouchEvent)=>{if(live.current?.lifted)e.preventDefault();};
    el.addEventListener('touchmove',still,{passive:false});
    return ()=>{el.removeEventListener('touchmove',still);window.clearTimeout(hold.current);};
  },[]);
  const shown=drag?.lifted?drag.order:tiles;
  function grab(e:ReactPointerEvent<HTMLElement>,id:Tile){
    if(e.button!==0||(e.target as HTMLElement).closest('button,a,input,select'))return;
    const touch=e.pointerType!=='mouse';
    // The mouse lifts a tile at once; a finger has to rest a moment first.
    if(!touch)e.preventDefault();
    set({id,order:tiles,pointer:e.pointerId,lifted:!touch,x:e.clientX,y:e.clientY});
    window.clearTimeout(hold.current);
    if(touch)hold.current=window.setTimeout(()=>{
      const d=live.current;
      if(!d||d.pointer!==e.pointerId)return;
      navigator.vibrate?.(15);
      set({...d,lifted:true});
    },HOLD_MS);
  }
  function move(i:number,d:number){
    const next=tiles.slice();
    next.splice(i+d,0,...next.splice(i,1));
    save(withManager(next));
  }
  return <>
    <div className="tib-desk-row desk-edit"><strong>{edit?'Choose your tiles':'My desk'}</strong>
      <button aria-expanded={edit} onClick={()=>setEdit(!edit)}>{edit?'Done':'Customize tiles'}</button></div>
    {edit&&<section className="tile-editor" aria-label="Tile settings">
      <p>Check a tile to show it. Drag a tile by its title on the desk, or use the arrows here, to change the order.</p>
      {[...tiles,...all.filter(id=>has(id)&&!tiles.includes(id))].map((id,i)=>{
        const shown=tiles.includes(id);
        return <div key={id} className="tib-desk-row">
          <label><input type="checkbox" checked={shown} onChange={()=>save(withManager(shown?tiles.filter(t=>t!==id):[...tiles,id]))}/>{labels[id]}</label>
          {shown&&<span><button disabled={!i} aria-label={'Move '+labels[id]+' up'} onClick={()=>move(i,-1)}>↑</button>
            <button disabled={i===tiles.length-1} aria-label={'Move '+labels[id]+' down'} onClick={()=>move(i,1)}>↓</button></span>}
        </div>;
      })}
      <div className="tib-desk-row"><button className="link" onClick={()=>save(defaults)}>Restore defaults</button><button onClick={()=>setEdit(false)}>Finish editing</button></div>
    </section>}
    {!tiles.length&&<button onClick={()=>setEdit(true)}>Add your first tile</button>}
    {!tiles.includes('priority')&&urgent>0&&<button className="down" onClick={()=>save(withManager(['priority',...tiles]))}>Show {urgent} urgent {urgent===1?'matter':'matters'}</button>}
    <div ref={grid} className={'desk-tiles'+(drag?.lifted?' dragging':'')}>{shown.map(id=><article key={id} data-tile={id}
      className={'desk-tile tile-'+id+(drag?.lifted&&drag.id===id?' held':'')}>
      <h3 className="tile-grip" onPointerDown={e=>grab(e,id)} onContextMenu={e=>e.preventDefault()}>
        <Icon name={icons[id]} size={17}/>{labels[id]}</h3>{content[id]}
    </article>)}</div>
  </>;
}
