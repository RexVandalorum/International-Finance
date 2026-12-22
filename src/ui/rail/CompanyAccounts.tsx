import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { formatDollars, formatPct } from '../format';
import { ColumnViewEditor, ViewMenu } from './Controls';
import { eighths } from './Ticker';
import { cur } from '../../sim/rail/money';

/** Company comparisons use either live/last-posted accounts or a closed report,
 * never a mixture of dates. The two sets of views have separate preferences. */
export type CompanyRow = {
  id: string; name: string; ownership?: number; treasury?: number; net?: number;
  gross?: number; expenses?: number; interest?: number; ratio?: number;
  dividendCoverage?: number; bonds?: number; price?: number; dividend?: number;
  condition?: number; miles?: number; constructionRemaining?: number;
  constructionProgress?: number; constructionCount?: number; nextDebt?: number; nextDebtDate?: string;
  priorNet?: number; priceChange?: number; resultDate?: string; coverageDate?: string;
  status?: string; category?:string; capital?:number; paid?:number;
};
type Mode = 'live' | 'period';
type Col = { label: string; tip: string; show: (r: CompanyRow) => ReactNode; tone?: (r: CompanyRow) => string; };
const money = (n?: number) => n === undefined ? '—' : formatDollars(n);
const pct = (n?: number) => n === undefined ? '—' : formatPct(n);
const tone = (n?: number) => n === undefined || n === 0 ? '' : n > 0 ? 'up' : 'down';
const COLS: Record<string, Col> = {
  ownership: { label: 'Your shares', tip: 'Your ownership as a share of the company', show: r => pct(r.ownership) },
  treasury: { label: 'Treasury', tip: 'Corporate cash, not personal cash', show: r => money(r.treasury), tone: r => tone(r.treasury) },
  net: { label: 'Net earnings', tip: 'Net earnings for the dated accounting period', show: r => <>{money(r.net)}{r.resultDate && <small>{r.resultDate}</small>}</>, tone: r => tone(r.net) },
  priorNet: { label: 'Prior net earnings', tip: 'Net earnings for the preceding period of the same length', show:r=>money(r.priorNet) },
  priceChange: { label: 'Share price change', tip: 'Quoted price movement over the completed period', show:r=>pct(r.priceChange),tone:r=>tone(r.priceChange) },
  gross: { label: 'Gross earnings', tip: 'Gross receipts for the accounting period', show: r => money(r.gross) },
  expenses: { label: 'Working expenses', tip: 'Recorded working expenses', show: r => money(r.expenses) },
  interest: { label: 'Interest', tip: 'Recorded interest expense', show: r => money(r.interest) },
  ratio: { label: 'Operating ratio', tip: 'Working expenses divided by gross receipts', show: r => pct(r.ratio) },
  dividendCoverage: { label: 'Dividend cover', tip: 'Latest declared half-year earnings per share divided by dividend per share', show: r => <>{r.dividendCoverage===undefined?'—':r.dividendCoverage.toFixed(1)+'×'}{r.dividendCoverage!==undefined&&r.coverageDate&&<small>{r.coverageDate}</small>}</> },
  bonds: { label: 'Bonded debt', tip: 'Recorded outstanding bonded debt', show: r => money(r.bonds) },
  price: { label: 'Share price', tip: 'Quoted share price', show: r => r.price===undefined?'—':eighths(r.price) },
  dividend: { label: 'Dividend / year', tip: 'Annual dividend per share at the recorded rate', show: r => r.dividend===undefined?'—':cur()+r.dividend.toFixed(2) },
  condition: { label: 'Condition', tip: 'Track and engines, out of 100', show: r => r.condition===undefined?'—':Math.round(r.condition*100).toString() },
  miles: { label: 'Miles', tip: 'Route miles', show: r => r.miles===undefined?'—':r.miles.toLocaleString('en-US') },
  constructionRemaining: { label: 'Works budget left', tip: 'Recorded budget less expenditure for active works', show: r => money(r.constructionRemaining) },
  constructionProgress: { label: 'Works budget spent', tip: 'Share of active construction budget paid, which is not how far the work has got', show: r => pct(r.constructionProgress) },
  constructionCount: { label: 'Active works', tip: 'Count of recorded active construction contracts', show:r=>r.constructionCount===undefined?'—':r.constructionCount.toLocaleString('en-US') },
  nextDebt: { label: 'Next principal due', tip: 'Next recorded corporate principal maturity and date', show:r=><>{money(r.nextDebt)}{r.nextDebtDate&&<small>{r.nextDebtDate}</small>}</> },
  capital:{label:'Capital invested',tip:'Total paid in to this private company',show:r=>money(r.capital)},
  paid:{label:'Paid to you',tip:'Total distributions to date',show:r=>money(r.paid)},
  status: { label: 'Status', tip: 'Recorded status of the railroad', show: r => r.status ?? '—' },
};
const CHOICES: Record<Mode,string[]> = {
  live: ['capital','paid','priceChange','ownership','treasury','net','gross','expenses','interest','ratio','dividendCoverage','bonds','price','constructionCount','constructionRemaining','constructionProgress','nextDebt','status'],
  period: ['capital','paid','ownership','treasury','net','gross','expenses','interest','ratio','bonds','price','dividend','condition','miles','priorNet','priceChange','constructionCount','constructionRemaining','constructionProgress','status'],
};
type View = { id:string; name:string; cols:string[] };
type Store = { views:View[]; active:string };
const STANDARD: View = {id:'standard',name:'Standard',cols:['ownership','treasury','net','gross','price','priceChange','dividendCoverage','capital','paid']};
const MAX = 8;
const keys = (mode:Mode) => 'international-finance:rail:desk-company-views:'+mode;
function load(mode:Mode):Store {
  try {
    const raw=JSON.parse(localStorage.getItem(keys(mode))??'null') as Store|null;
    if(raw&&Array.isArray(raw.views)){
      const ids=new Set<string>();
      const views=raw.views.filter(v=>v&&typeof v.id==='string'&&v.id!==STANDARD.id&&!ids.has(v.id)&&ids.add(v.id)).slice(0,MAX)
        .map(v=>({id:v.id,name:String(v.name??'My view').slice(0,24),cols:[...new Set((Array.isArray(v.cols)?v.cols:[]).filter(c=>CHOICES[mode].includes(c)))]}));
      return {views,active:views.some(v=>v.id===raw.active)?raw.active:STANDARD.id};
    }
  }catch{/* Browser preference only. */}
  return {views:[],active:STANDARD.id};
}
const stores:Record<Mode,Store> = {live:load('live'),period:load('period')};
const listeners=new Set<()=>void>();
function save(mode:Mode,s:Store) {
  stores[mode]=s;
  try{localStorage.setItem(keys(mode),JSON.stringify(s));}catch{/* Browser preference only. */}
  listeners.forEach(l=>l());
}
const subscribe=(l:()=>void)=>{listeners.add(l);return ()=>{listeners.delete(l);};};

/** Uses the same named-view picker and reorderable column editor as Holdings.
 * A narrow drawer presents columns as ordered labelled cells rather than hiding them. */
export function CompanyAccounts({rows,mode,renderDetail}: {rows:CompanyRow[];mode:Mode;renderDetail:(row:CompanyRow)=>ReactNode}) {
  const s=useSyncExternalStore(subscribe,()=>stores[mode]);
  const view=s.views.find(v=>v.id===s.active)??STANDARD;
  const [editing,setEditing]=useState(false);
  const cols=view.cols.filter(c=>CHOICES[mode].includes(c));
  const choices=CHOICES[mode].map(id=>({id,label:COLS[id]!.label,tip:COLS[id]!.tip}));
  const setView=(v:View)=>save(mode,{...stores[mode],views:stores[mode].views.map(x=>x.id===v.id?v:x)});
  const add=()=>{
    const id='c'+Date.now().toString(36);
    const old=stores[mode];
    save(mode,{views:[...old.views,{id,name:'View '+(old.views.length+1),cols:[...cols]}],active:id});
    setEditing(true);
  };
  if(!rows.length)return <p className="quiet small">No controlled companies recorded.</p>;
  return <div className="company-accounts" aria-label={mode==='live'?'Live company accounts':'Period company accounts'}>
    <div className="company-view-tools">
      <ViewMenu views={[STANDARD,...s.views]} current={view.id} pick={id=>{save(mode,{...stores[mode],active:id});setEditing(false);}}
        onNew={s.views.length<MAX?add:undefined} onEdit={view.id!==STANDARD.id?()=>setEditing(!editing):undefined} editing={editing}/>
    </div>
    {editing&&view.id!==STANDARD.id&&<ColumnViewEditor view={view} all={choices} change={setView} remove={()=>{save(mode,{views:stores[mode].views.filter(v=>v.id!==view.id),active:STANDARD.id});setEditing(false);}}/>}
    {rows.map(r=><details className="desk-company" key={r.id}>
      <summary><strong>{r.name}</strong><small>{r.category} · {r.status}</small></summary>
      <dl className="tib-desk-facts">{cols.filter(id=>id==='status'||r[id as keyof CompanyRow]!==undefined).map(id=>{
        const col=COLS[id]!;
        return <div key={id}><dt data-tip={col.tip}>{col.label}</dt><dd className={col.tone?.(r)}>{col.show(r)}</dd></div>;
      })}</dl>
      {renderDetail(r)}
    </details>)}
  </div>;
}
