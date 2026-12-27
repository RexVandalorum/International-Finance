import { useState } from 'react';
import type { Portrait } from '../../sim/rail/player';
import { PAINTED_BACKDROPS, PAINTED_FABRICS, PAINTED_ORNAMENTS, DEFAULT_P2_PAINTED_PORTRAIT, type PaintedPortrait } from '../../sim/rail/portraitDesign';
import { AGE_LABELS, ANCESTRIES, HAIR_COLORS, HAIR_STYLES, FACIAL_HAIR, CATALOG_PAGE_SIZE, type CatalogAge, type CatalogFilters, type CatalogEntry } from '../../sim/rail/portraitCatalog';
import { Likeness } from './Likeness';
import { nudgeOrnament } from '../../sim/rail/portraitOrnaments';
type Props = {
  value?: Portrait; onChange:(p: Portrait)=>void; name?:string; age:CatalogAge; years:number;
  filters:CatalogFilters; onFiltersChange:(f:CatalogFilters)=>void; matches:readonly CatalogEntry[];
};

export function PaintedPortraitControls({value,onChange,name,age,years,filters,onFiltersChange,matches}:Props) {
  const signature=JSON.stringify([age,filters]);
  const [pageState,setPage]=useState({signature:'',page:0});
  const page=pageState.signature===signature?Math.min(pageState.page,Math.max(0,Math.ceil(matches.length/CATALOG_PAGE_SIZE)-1)):Math.max(0,Math.floor(matches.findIndex(s=>s.id===value?.painted?.sitter)/CATALOG_PAGE_SIZE));
  const offset=page*CATALOG_PAGE_SIZE;
  const design=value?.painted;
  const setDesign=(change:Partial<PaintedPortrait>)=>{
    if(value && design) {
      const next={...design,...change};
      if(next.sitter !== design.sitter || (change.ornamentPosition === undefined && 'ornamentPosition' in change)) delete next.ornamentPosition;
      onChange({...value,painted:next});
    }
  };
  const setPageNumber=(n:number)=>setPage({signature,page:n});
  const filter=<K extends 'ancestry'|'hairColor'|'hairStyle'|'facialHair'>(key:K,label:string,options:readonly NonNullable<CatalogFilters[K]>[])=>(
    <label><span>{label}</span><select aria-label={label} value={filters[key]??''} onChange={e=>onFiltersChange({...filters,[key]:e.target.value||undefined})}>
      <option value="">Any</option>{options.map(x=><option key={x} value={x}>{x}</option>)}
    </select></label>
  );
  const clear=<button type="button" className="secondary small" aria-label="Clear appearance filters" title="Clear appearance filters" onClick={()=>{onFiltersChange({gender:filters.gender});setPage({signature:'',page:0});}}>Clear</button>;
  const reset=<button type="button" className="secondary small" aria-label="Reset portrait finish" title="Reset backdrop, cloth, accessory, framing and orientation" disabled={!design} onClick={()=>setDesign({backdrop:DEFAULT_P2_PAINTED_PORTRAIT.backdrop,fabric:DEFAULT_P2_PAINTED_PORTRAIT.fabric,ornament:DEFAULT_P2_PAINTED_PORTRAIT.ornament,framing:DEFAULT_P2_PAINTED_PORTRAIT.framing,mirror:DEFAULT_P2_PAINTED_PORTRAIT.mirror,ornamentPosition:undefined})}>Reset</button>;
  const narrowed=[filters.ancestry,filters.hairColor,filters.hairStyle,filters.facialHair].filter(Boolean).length;
  const [more,setMore]=useState(narrowed>0);
  return <section className="portrait-catalog" aria-label="Portrait catalog">
    <div className="catalog-filters catalog-main">
      <div className="catalog-age"><span>Portrait age</span><output aria-label="Portrait age">{AGE_LABELS[age]} ({years} years)</output></div>
      <label><span>Gender</span><select aria-label="Gender" value={filters.gender??'male'} onChange={e=>onFiltersChange({...filters,gender:e.target.value as 'male'|'female',facialHair:undefined,hairStyle:undefined})}>
        <option value="male">Male</option><option value="female">Female</option>
      </select></label>
      <button type="button" className="link catalog-more-toggle" aria-expanded={more} aria-controls="catalog-more" data-tip="Narrow the faces by ancestry and hair, and set the backdrop, cloth and framing" onClick={()=>setMore(!more)}>{more?'▾':'▸'} More{narrowed ? ` (${narrowed} filter${narrowed>1?'s':''})` : ''}</button>
    </div>
    <div className="catalog-choice-layout">
      <div className="studio-easel">
        {value && design?<Likeness p={value} size={180} label={name?('Portrait of '+name):'Your portrait'}/>:<div className="catalog-no-preview">No portrait selected</div>}
        <div className="catalog-toolbar" role="group" aria-label="Portrait controls">
          <button type="button" className="secondary small catalog-arrow" aria-label="Previous portraits" title="Previous portraits" disabled={page===0} onClick={()=>setPageNumber(page-1)}>←</button>
          <span role="status" className="catalog-count" aria-label={matches.length+' matching portraits'}>{matches.length ? (offset+1)+'–'+Math.min(offset+CATALOG_PAGE_SIZE,matches.length)+' of '+matches.length : '0 matches'}</span>
          <button type="button" className="secondary small catalog-arrow" aria-label="Next portraits" title="Next portraits" disabled={offset+CATALOG_PAGE_SIZE>=matches.length} onClick={()=>setPageNumber(page+1)}>→</button>
          <button type="button" className="secondary small" aria-label="Random portrait" title="Choose a random matching portrait" disabled={!matches.length} onClick={()=>{const i=Math.floor(Math.random()*matches.length);setDesign({sitter:matches[i]!.id});setPageNumber(Math.floor(i/CATALOG_PAGE_SIZE));}}>Random</button>
        </div>
      </div>
      <div className="catalog-gallery">
        {!matches.length ? <p className="catalog-empty">No portraits match. Clear the filters under More.</p> : <>
          <div className="catalog-grid" role="radiogroup" aria-label="Painted likeness">
            {matches.slice(offset,offset+CATALOG_PAGE_SIZE).map(s=><button key={s.id} type="button" role="radio" aria-checked={design?.sitter===s.id} aria-label={s.label+' ('+s.id+')'} title={s.label} data-sitter={s.id}
              className={'catalog-choice'+(design?.sitter===s.id?' active':'')} onClick={()=>setDesign({sitter:s.id})}>
              {value && design && <Likeness p={{...value,painted:{...design,sitter:s.id,fabric:'original',ornament:'none',framing:'bust',mirror:false}}} size={62} mount={false} label={s.label}/>}
            </button>)}
          </div>
        </>}
      </div>
    </div>
    {more && <div className="catalog-more" id="catalog-more">
      <div className="catalog-filters">
        {filter('ancestry','Ancestry',ANCESTRIES)}
        {filter('hairColor','Hair color',HAIR_COLORS)}
        {filter('hairStyle','Hair style',HAIR_STYLES)}
        {filter('facialHair','Facial hair',FACIAL_HAIR)}
        <div className="catalog-more-action">{clear}</div>
      </div>
      <fieldset className="catalog-finish" disabled={!design}>
        <legend>Portrait finish</legend>
        <div className="catalog-filters">
          <label><span>Backdrop</span><select aria-label="Backdrop" value={design?.backdrop??'walnut'} onChange={e=>setDesign({backdrop:e.target.value as PaintedPortrait['backdrop']})}>{PAINTED_BACKDROPS.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select></label>
          <label><span>Cloth tone</span><select aria-label="Cloth tone" value={design?.fabric??'original'} onChange={e=>setDesign({fabric:e.target.value as PaintedPortrait['fabric']})}>{PAINTED_FABRICS.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select></label>
          <label><span>Accessory</span><select aria-label="Accessory" value={design?.ornament??'none'} onChange={e=>setDesign({ornament:e.target.value as PaintedPortrait['ornament']})}>{PAINTED_ORNAMENTS.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select></label>
          <label><span>Framing</span><select aria-label="Framing" value={design?.framing??'bust'} onChange={e=>setDesign({framing:e.target.value as PaintedPortrait['framing']})}><option value="bust">Bust</option><option value="close">Close</option></select></label>
          <label className="catalog-mirror"><input type="checkbox" checked={design?.mirror??false} onChange={e=>setDesign({mirror:e.target.checked})}/> Face the other way</label>
          <div className="catalog-more-action">{reset}</div>
        </div>
        {design?.version===2 && design.ornament && design.ornament!=='none' && (
          <div role="group" aria-label="Adjust accessory position" style={{display:'flex',alignItems:'center',gap:4,flexWrap:'wrap',marginTop:6}}>
            <span className="quiet small">Accessory position</span>
            {([['←','left',-2,0],['→','right',2,0],['↑','up',0,-2],['↓','down',0,2]] as const).map(([arrow,direction,dx,dy])=>(
              <button key={direction} type="button" className="secondary small catalog-arrow" aria-label={'Move accessory '+direction} title={'Move accessory '+direction}
                onClick={()=>setDesign({ornamentPosition:nudgeOrnament(design,dx,dy)})}>{arrow}</button>
            ))}
            <button type="button" className="secondary small" disabled={!design.ornamentPosition} aria-label="Reset accessory position" title="Restore the calibrated accessory placement" onClick={()=>setDesign({ornamentPosition:undefined})}>Reset position</button>
          </div>
        )}
      </fieldset>
    </div>}
  </section>;
}
