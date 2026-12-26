import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { periodIndex as index } from '../../sim/rail/monthClose';
import { JOBS } from '../../sim/rail/agentJobs';
import { buildReport, currentPositions, REPORT_LABEL, REPORT_MONTHS, type ReportEvery } from '../../sim/rail/report';
import { formatDollars as money, formatDollarsCompact as formatCompact, formatPct } from '../format';
import { companyPage } from './companyRows';
import { buildDeskModel, when, type DeskTarget } from './deskModel';
import { deskHistory, deskCompanies, monthName, inRange, type Range } from './deskHistory';
import { DeskTiles } from './DeskTiles';
import { ManagerMatters } from './ManagerMatters';
import { managerOf } from '../../sim/rail/agents';
import { bullets } from './ActionTiles';
import { RoadText } from './RoadText';
import { CompanyAccounts } from './CompanyAccounts';
import { Holdings } from './Holdings';
import { PeriodGazette, type GazettePrefs } from './Gazette';
import { PersonalAccounts, reportView, Road } from './Report';
import type { Step } from '../../sim/rail/officeBooks';
import { PLAYER } from '../../sim/rail/control';
import { FROM_LABEL } from './AgentWord';
import { SPEEDS, type Speed } from './Clock';
import type { Selection } from './selection';
import { booksOf, cashLine, fortuneOf, OfficeDoor } from './officeDoor';
import './baronsDesk.css';

const periods={monthly:'Month',quarterly:'Quarter',yearly:'Year',custom:'Custom'};
const tabs=['Overview','Your Dealings','Companies','Investments','Agents'] as const;
type Tab=typeof tabs[number];
type Props={
  game:RailGameState;network:Network;worth:number;closed:boolean;modal:boolean;gazettePrefs:GazettePrefs;
  act:(a:RailAction)=>void;onTarget:(target:DeskTarget)=>void;onSelect:(s:Selection)=>void;
  every:ReportEvery;setEvery:(e:ReportEvery)=>void;popUp:boolean;setPopUp:(v:boolean)=>void;
  resumeSpeed:Speed;onContinue:(speed:Speed)=>void;onClose?:()=>void;
};
const delta=(v:number)=><span className={v<0?'down':v>0?'up':''}>{v>0?'+':''}{money(v)}</span>;
const line=(label:string,value:ReactNode)=><div className="tib-desk-row" key={label}><span>{label}</span><strong>{value}</strong></div>;
type History=ReturnType<typeof deskHistory>;
function Orders({items}:{items:History['actions']}){
  return <ol className="desk-list">{items.map((a,i)=><li key={i}>
    <small>{a.day?a.day+' ':''}{monthName(a.month)}</small>
    <div className="tib-desk-row"><strong>{a.title}</strong>{a.cash!==0&&delta(a.cash)}</div>{a.detail}
  </li>)}</ol>;
}
export function BaronsDesk(p:Props){
  const {game,network,worth,onTarget,onSelect,closed,modal}=p;
  const [chosenSpeed,setChosenSpeed]=useState<Speed | null>(null);
  const selectedSpeed=chosenSpeed ?? p.resumeSpeed;
  const [tab,setTab]=useState<Tab>('Overview');
  const [period,setPeriod]=useState<keyof typeof periods>(closed?p.every:'quarterly');
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState('');
  const [sender,setSender]=useState('');
  const today=index(game),last=game.archive[0]?index(game.archive[0]):today;
  const earliest=game.archive.length?index(game.archive.at(-1)!):today;
  const end=closed?last:today;
  const [custom,setCustom]=useState<Range>({start:Math.max(earliest,end-2),end});
  const range=period==='custom'?{start:Math.max(earliest,custom.start),end:Math.max(earliest,custom.end)}:
    {start:Math.max(earliest,end-REPORT_MONTHS[period]+1),end};
  const span=monthName(range.start)+(range.start===range.end?'':' – '+monthName(range.end));
  const options=Array.from({length:today-earliest+1},(_,i)=>today-i);
  const model=useMemo(()=>buildDeskModel(game,network,worth),[game,network,worth]);
  const history=useMemo(()=>deskHistory(game,network,range),[game,network,range.start,range.end]);
  const {actions,news,totals,cash}=history;
  const snapshot=closed&&period!=='custom'&&game.archive.length>0&&game.monthClose?.reports?buildReport(game,REPORT_MONTHS[period]):undefined;
  const companies=deskCompanies(game,model,range,snapshot);
  const positions=useMemo(()=>snapshot?.positions??currentPositions(game,today-range.start),[snapshot,game,today,range.start]);
  const portfolio=positions.reduce((s,h)=>s+h.value,0);
  const stamps=snapshot?'At close':'Today';
  const staff=news.filter(x=>x.n.from);
  const jobs=game.agentJobs??[];
  const root=useRef<HTMLElement>(null);
  const switchTab=(t:Tab)=>{
    setTab(t);setKind('');setQuery('');setSender('');
    root.current?.parentElement?.scrollTo(0,0);
    root.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[tabs.indexOf(t)]?.focus({preventScroll:true});
  };
  const link=(text:string)=><RoadText text={text} network={network} onSelect={onSelect}/>;
  const stories=(items:History['news'])=><ul className="desk-list">{items.map(({month,n},i)=>
    <li key={n.id??i}><small>{n.from?FROM_LABEL[n.from]+' · ':''}{n.occurred?.day??n.day??''} {monthName(month)}</small>{link(n.text)}</li>)}</ul>;
  const to=(t:Tab,label:string)=><button className="link" onClick={()=>switchTab(t)}>{label} →</button>;
  const nav=(label:string,target:DeskTarget)=><button className="link" onClick={()=>onTarget(target)}>{label}</button>;
  const search=<input type="search" placeholder={'Search '+tab.toLowerCase()} aria-label={'Search '+tab.toLowerCase()} value={query} onChange={e=>setQuery(e.target.value)}/>;
  const matches=(s:string)=>s.toLowerCase().includes(query.trim().toLowerCase());
  const filtered=actions.filter(a=>matches(a.title+' '+a.detail));
  const investments=positions.filter(h=>(!kind||h.kind===kind)&&matches(h.name));
  const dispatches=staff.filter(({n})=>(!sender||n.from===sender)&&matches(n.text));
  const notices=model.notices;
  const bills=model.bills;
  const politics=news.filter(({n})=>n.kind==='politics');
  const booked=cash.length>0;
  const income=['Dividends on railroad shares','Coupons on railroad bonds','Coupons and dividends on the Exchange'].reduce((s,k)=>s+(totals.get(k)??0),0);
  const showNotice=(n:typeof notices[number])=><div key={n.id} className="desk-notice">
    <strong className={n.priority===0?'down':''}>{n.title}</strong><small>{n.context}</small><p>{n.detail}</p>{nav(n.action,n.target)}
  </div>;
  const reportName=closed?(period==='custom'?'Custom report':REPORT_LABEL[period]+' report'):'Baron’s Desk';
  const caption=range.end===today&&!game.finished?'Through today':'Closed months';
  return <section ref={root} className={'barons-desk'+(modal?' desk-modal':'')} aria-label={reportName}>
    <header className="desk-head">
      <h2>{closed?reportName:'The Baron’s Desk'}</h2>
      <div className="tib-desk-row"><strong>{span}</strong><small>{caption}</small></div>
      <div role="group" className="desk-period" aria-label="Time period">
        {(Object.keys(periods) as (keyof typeof periods)[]).map(k=><button key={k} aria-pressed={period===k} onClick={()=>{
          if(k==='custom'&&period!=='custom')setCustom(range);
          setPeriod(k);
        }}>{periods[k]}</button>)}
      </div>
      {period==='custom'&&<div className="desk-range">
        {(['start','end'] as const).map(key=><label key={key}>{key==='start'?'From':'Through'}
          <select aria-label={key==='start'?'From':'Through'} value={range[key]} onChange={e=>{
            const v=Number(e.target.value);
            setCustom(key==='start'?{start:v,end:Math.max(v,range.end)}:{start:Math.min(range.start,v),end:v});
          }}>{options.map(i=><option value={i} key={i}>{monthName(i)}</option>)}</select></label>)}
      </div>}
      <div className="tib-desk-row desk-delivery">
        <div className="desk-delivery-options">
          <label><input type="checkbox" checked={p.popUp} onChange={e=>p.setPopUp(e.target.checked)}/>Pop up automatically</label>
          <select value={p.every} aria-label="Report frequency" onChange={e=>p.setEvery(e.target.value as ReportEvery)}>
            {(Object.keys(REPORT_LABEL) as ReportEvery[]).map(k=><option key={k} value={k}>{REPORT_LABEL[k]}</option>)}
          </select>
        </div>
        {p.onClose&&<div className="desk-continue">
          <button type="button" className="primary" onClick={()=>p.onContinue(selectedSpeed)}>Carry On</button>
          <div className="desk-speed" role="group" aria-label="Speed after report">
            <button type="button" aria-label="Pause after report" title="Stay paused" aria-pressed={selectedSpeed===0} onClick={()=>setChosenSpeed(0)}>❚❚</button>
            {SPEEDS.map((s,i)=><button key={s} type="button" aria-label={`${s===0.5?'½':s}× speed after report`} title={`${s===0.5?'½':s}× speed`} aria-pressed={selectedSpeed===s} onClick={()=>setChosenSpeed(s)}>{'▶'.repeat(i+1)}</button>)}
          </div>
        </div>}
      </div>
      {!p.popUp&&<small>Reports will pause the game in this drawer.</small>}
      {closed&&!p.onClose&&<button className="link" onClick={()=>onTarget({drawer:'desk'})}>← Return to live Desk</button>}
    </header>
    <nav className="desk-tabs" role="tablist" aria-label="Baron’s Desk views">
      {tabs.map((t,i)=><button key={t} role="tab" tabIndex={tab===t?0:-1} aria-selected={tab===t}
        onKeyDown={e=>{
          const next=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?tabs.length-1:null;
          if(next!==null){e.preventDefault();switchTab(tabs[(next+tabs.length)%tabs.length]!);}
        }}
        onClick={()=>switchTab(t)}>{t}</button>)}
    </nav>
    {tab==='Overview'&&<section aria-label="Live overview">
      {snapshot&&period!=='custom'&&<details className="desk-books"><summary>Closing accounts · {money(snapshot.worth)} {delta(snapshot.worth-snapshot.worthBefore)}</summary>
        <PersonalAccounts game={game} every={period} onOffice={office=>onTarget({office})}/></details>}
      <DeskTiles urgent={notices.filter(n=>!n.priority).length} content={{
        wealth:<>
          <div className="desk-balances"><div><small>Net worth · {stamps}</small><strong><OfficeDoor to={{path:[{k:'worth'}]}}>{money(snapshot?.worth??worth)}</OfficeDoor></strong></div>
            <div><small>Cash in hand · {stamps}</small><strong><OfficeDoor to={fortuneOf('cash')}>{money(snapshot?.cash??game.cash)}</OfficeDoor></strong></div></div>
          {!snapshot&&model.worthChange!==undefined&&line('Net worth since last month',<OfficeDoor to={{path:[{k:'worth'}],split:'moved',period:{unit:'month'}}}>{delta(model.worthChange)}</OfficeDoor>)}
          {!snapshot&&model.cashChange!==undefined&&line('Cash since last month',<OfficeDoor to={{...fortuneOf('cash'),period:{unit:'month'}}}>{delta(model.cashChange)}</OfficeDoor>)}
          {!snapshot&&model.topMove&&<div className="tib-desk-row"><span>Moved most</span><strong><button className="link" onClick={()=>onSelect({kind:'railroad',id:model.topMove!.id})}>{model.topMove.name}</button> {delta(model.topMove.change)}</strong></div>}
          {line('Dividends & coupons',booked?money(income):'No entries')}
          {booked&&<details><summary>Cash movements · {cash.length} mo.</summary>{[...totals].map(([k,v])=>line(k,money(v)))}</details>}
          <div className="tib-desk-row">{nav('Your banker',{drawer:'personal',section:'banker'})}
            {!closed&&(game.archive.length?nav('Last report',{drawer:'report'}):<small>First report pending</small>)}</div>
        </>,
        priority:!notices.length?<p>No decisions pending today.</p>:<>
          {notices.slice(0,2).map(showNotice)}{notices.length>2&&<details><summary>{notices.length-2} more matters</summary>{notices.slice(2).map(showNotice)}</details>}</>,
        manager:managerOf(game)&&<ManagerMatters game={game} act={p.act} onTarget={onTarget} open={2}/>,
        spending:<><strong className="tile-figure">{money(model.commitments)}</strong><small>Estimated per month now</small>
          {line('Staff',money(model.wages))}{line('Home',money(model.household))}
          {model.outlook.interest>=1&&line('Interest',money(model.outlook.interest))}
          {Math.abs(model.outlook.works+model.outlook.rents)>=1&&line('Works and rents',`${model.outlook.works+model.outlook.rents<0?'−':'+'}${money(Math.abs(model.outlook.works+model.outlook.rents))}`)}
          {!snapshot&&<div className="desk-outlook" data-tip={bullets('Your cash ahead, after staff, home and interest',
            model.outlook.income>=1&&`Dividends and coupons, about ${money(model.outlook.income)} a month lately, taken half either way`,
            model.outlook.works!==0&&`Your works, about ${money(model.outlook.works)} a month, and ${money(model.outlook.worksSwing)} either way as prices move`,
            model.outlook.rents!==0&&`Town rents, ${money(model.outlook.rents)} a month`,
            'Trades, purchases and windfalls are left out')}>
            {model.outlook.months.map((m,i)=>(i===0||i===model.outlook.months.length-1)&&line(i===0?'Cash in 1 month':`Cash in ${i+1} months`,
              <span className={m.low<0?'down':''}>{formatCompact(m.low)}{formatCompact(m.high)!==formatCompact(m.low)?` to ${formatCompact(m.high)}`:''}</span>))}
          </div>}
          {booked&&line('Household in range',totals.get('The household')?<OfficeDoor to={period!=='custom'&&reportView(game,period,cashLine('The household').path)}>{money(totals.get('The household')!)}</OfficeDoor>:money(0))}
          {nav('Review spending',{drawer:'personal',section:'spending'})}</>,
        politics:<><strong className="tile-figure">{bills.length} pending</strong><small>Votes & charters today</small>
          {bills[0]&&<p>{bills[0].title} · {when(bills[0].months)}</p>}
          {politics.length>0&&<details><summary>{politics.length} updates</summary>{stories(politics)}</details>}
          {nav('Political office',{drawer:'politics'})}</>,
        companies:<><strong className="tile-figure">{companies.length}</strong><small>Businesses</small>
          {model.roads.length>0&&<table className="desk-roads"><thead><tr><th scope="col">Road</th><th scope="col" className="num" data-tip="The company’s own cash, not yours">Treasury</th><th scope="col" className="num" data-tip="Net earnings in its last posted month">Net</th></tr></thead>
            <tbody>{model.roads.map(r=>{
              const trouble=r.receivership>0?'In receivership':r.strike>0?'On strike':r.construction?.stalled?'Works stalled':r.distress?'In distress':r.dueNow>r.treasury?'Principal due':(game.companies[r.id]?.condition??1)<0.5?'Track worn out':undefined;
              return <tr key={r.id}><th scope="row"><button className="link" onClick={()=>onTarget({road:r.id,tab:'finances'})} data-tip={r.name}>{network.railroads.get(r.id)?.short??r.name}</button>{trouble&&<span className="down desk-flag" data-tip={trouble} aria-label={trouble}> ⚠</span>}</th>
                <td className={'num'+(r.treasury<0?' down':'')}>{formatCompact(r.treasury)}</td>
                <td className={'num'+((r.net??0)<0?' down':'')}>{r.net===undefined?'—':<OfficeDoor to={{...booksOf(r.id),period:{unit:'month'}}}>{formatCompact(r.net)}</OfficeDoor>}</td></tr>;
            })}</tbody></table>}
          {to('Companies','Company books')}</>,
        portfolio:<><strong className="tile-figure">{money(portfolio)}</strong><small>Net holdings · {stamps}</small>{to('Investments','View holdings')}</>,
        staff:<><strong className="tile-figure">{staff.length}</strong><small>Reports · {jobs.length} active jobs now</small>{to('Agents','Read reports')}</>,
        orders:<><strong className="tile-figure">{actions.length}</strong><small>Trades & orders</small>{to('Your Dealings','See activity')}</>,
        credit:<>{line('Available today',money(model.credit))}{line('Bank loan',model.loan>0?<OfficeDoor to={fortuneOf('personalLoan')}>{money(model.loan)}</OfficeDoor>:money(model.loan))}{line('Margin',model.margin>0?<OfficeDoor to={fortuneOf('marginLoan')}>{money(model.margin)}</OfficeDoor>:money(model.margin))}{line('Equity',formatPct(model.equity))}{nav('Banking',{drawer:'personal',section:'banker'})}</>,
        market:<>{line('Call rate today',formatPct(model.callRate))}{model.movers.map(m=>line(m.name,formatPct(m.change)))}{nav('Open markets',{drawer:'markets'})}</>,
        press:<details><summary>Read the period’s news</summary><PeriodGazette game={game} network={network} months={history.periods} prefs={p.gazettePrefs} onSelect={onSelect}/></details>,
      }}/>
    </section>}
    {tab==='Your Dealings'&&<section className="desk-page">
      <h3>Your Dealings</h3>{search}
      <p className="quiet small">Newest month first. Trades show transaction value. Other orders show cash changes. Older saves may only include trades.</p>
      {filtered.length?<Orders items={filtered}/>:<p>{query?'No matching orders.':'No recorded orders for this period.'}</p>}
      <details><summary>Personal diary</summary>{news.some(x=>x.n.kind==='personal')?stories(news.filter(x=>x.n.kind==='personal')):<p>No diary entries.</p>}</details>
    </section>}
    {tab==='Companies'&&<section className="desk-page">
      <h3 data-tip={'Earnings cover posted months in this range. '+(snapshot?'Railroad balances are fixed at close. Private company balances are live.':'Ownership and balances are live.')+' Open a tile to see its books and activity.'}>Companies</h3>
      {companies.length>0&&search}
      {companies.length&&!companies.some(c=>matches(c.name+' '+c.category))?<p>No matching companies.</p>:
      <CompanyAccounts mode={snapshot?'period':'live'} rows={companies.filter(c=>matches(c.name+' '+c.category))} renderDetail={r=>{
        const road=snapshot?.roads.find(x=>x.id===r.id);
        const companyOrders=actions.filter(a=>a.company===r.id);
        const events=news.filter(({n})=>n.railroad===r.id||n.text.includes(r.name));
        const log=((game.shippingLines?.find(f=>'line-'+f.id===r.id)??game.industryCos?.find(f=>'company-'+f.id===r.id))?.log??[]).filter(inRange(range));
        const isRoad=r.category==='Railroad';
        const manage=()=>onTarget({road:r.id,tab:'finances'});
        return <>
          {!isRoad&&<p className="quiet small">Private company · no quoted shares. Capital and payouts are lifetime figures.</p>}
          {r.net===undefined&&<p>No operating results posted for this range.</p>}
          {isRoad?<button onClick={manage}>Open finances</button>:nav(r.id==='shell'?'Construction':'Manage business',r.id==='shell'?{drawer:'construction'}:{drawer:'industry',company:companyPage(game,r.id)})}
          <h4>Activity</h4>
          {!!companyOrders.length&&<Orders items={companyOrders}/>}
          {!road&&stories(events)}
          {log.map((x,i)=><p key={i}><small>{monthName(index(x))}</small>{x.text}</p>)}
          {!companyOrders.length&&!log.length&&!(road?road.actions.length:events.length)&&<p>No activity recorded.</p>}
          {road&&period!=='custom'&&<Road r={road} period={periods[period]} link={link} onOpen={manage} {...(game.companies[road.id]?.controller===PLAYER?{onOffice:(steps:Step[])=>onTarget({office:reportView(game,period,[{k:'road',id:road.id},...steps])})}:{})}/>}
        </>;
      }}/>}
      <div className="tib-desk-row">{nav('All railroads',{drawer:'railroads'})}{nav('Industry & shipping',{drawer:'industry',company:'list'})}</div>
    </section>}
    {tab==='Investments'&&<section className="desk-page">
      <div className="tib-desk-row"><h3>Investments</h3>{nav('Open markets',{drawer:'markets'})}</div>
      <p>{stamps} · {money(portfolio)} net at quoted prices</p>
      {positions.length>0&&<div className="desk-filters">{search}
        <select aria-label="Investment type" value={kind} onChange={e=>setKind(e.target.value)}><option value="">All types</option>
          {[...new Set(positions.map(h=>h.kind))].map(k=><option key={k}>{k}</option>)}</select></div>}
      {!!positions.length&&!investments.length?<p>No matching holdings.</p>:<Holdings positions={investments} showChange={!!snapshot||range.end===today} onRoad={road=>onTarget({road,tab:'finances'})}/>}
      {range.end<today&&!snapshot&&<p className="quiet small">Older portfolios weren’t saved. Holdings are live.</p>}
      <details><summary>Investment activity · {span}</summary>
        {actions.some(a=>!a.day||a.title==='Traded bonds')?<Orders items={actions.filter(a=>!a.day||a.title==='Traded bonds')}/>:<p>No trades in this period.</p>}
      </details>
    </section>}
    {tab==='Agents'&&<section className="desk-page">
      <div className="tib-desk-row"><h3>Agents</h3>{nav('Manage agents',{drawer:'agents'})}</div>
      <h4>Active today</h4>
      {jobs.length?jobs.map((j,i)=><p key={i}>{JOBS[j.job].label} · {j.months} mo. left<small>{FROM_LABEL[JOBS[j.job].post]} {network.scenario.barons.find(b=>b.id===j.target)?.name??j.target}</small></p>):<p>No assignments in progress.</p>}
      {actions.some(x=>x.agent)&&<details><summary>Orders you gave</summary><Orders items={actions.filter(x=>x.agent)}/></details>}
      <h4>Reports · {span}</h4>
      {!!staff.length&&<div className="desk-filters">{search}
        <select aria-label="Reported by" value={sender} onChange={e=>setSender(e.target.value)}><option value="">All agents</option>
          {[...new Set(staff.map(x=>x.n.from!))].map(k=><option key={k} value={k}>{FROM_LABEL[k]}</option>)}</select></div>}
      {dispatches.length?stories(dispatches):<p>{staff.length?'No matching reports.':'No agent reports for this period.'}</p>}
    </section>}
  </section>;
}
