import { useState, useSyncExternalStore, type ReactNode } from 'react';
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

export function DeskTiles({content,urgent}:{content:Record<Tile,ReactNode>;urgent:number}){
  const [edit,setEdit]=useState(false);
  const kept=useSyncExternalStore(subscribe,()=>visible);
  // The manager has a tile while you keep one.
  const has=(id:Tile)=>id!=='manager'||!!content.manager;
  const tiles=kept.filter(has);
  // With no manager to show, his tile keeps its place for the next one.
  const withManager=(next:Tile[])=>content.manager||!kept.includes('manager')?next:next.toSpliced(kept.indexOf('manager'),0,'manager');
  function move(i:number,d:number){
    const next=tiles.slice();
    next.splice(i+d,0,...next.splice(i,1));
    save(withManager(next));
  }
  return <>
    <div className="tib-desk-row desk-edit"><strong>{edit?'Choose your tiles':'My desk'}</strong>
      <button aria-expanded={edit} onClick={()=>setEdit(!edit)}>{edit?'Done':'Customize tiles'}</button></div>
    {edit&&<section className="tile-editor" aria-label="Tile settings">
      <p>Check a tile to show it. Use the arrows to change the order.</p>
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
    <div className="desk-tiles">{tiles.map(id=><article key={id} className={'desk-tile tile-'+id}>
      <h3><Icon name={icons[id]} size={17}/>{labels[id]}</h3>{content[id]}
    </article>)}</div>
  </>;
}
