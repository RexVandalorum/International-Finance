import { useMemo, type ReactNode } from 'react';
import type { RailGameState } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { isMania } from '../../sim/rail/era';
import { formatDate, formatDollars, formatPct } from '../format';
import { buildDeskModel, when, type DeskTarget } from './deskModel';
import { businessWord, moodWord } from './MarketDetail';
import { RoadText } from './RoadText';
import type { Selection } from './selection';
import './baronsDesk.css';

const money = (v: number | undefined) => v === undefined ? '—' : formatDollars(v);
const pct = (v: number | undefined) => v === undefined ? '—' : formatPct(v);
const signed = (v: number) => (v > 0 ? '+' : '') + formatDollars(v);
const tone = (v: number | undefined) => v === undefined || v===0 ? '' : v>0 ? 'up' : 'down';
function Change({value}: {value?: number}) {
  return <small className={tone(value)}>{value===undefined ? 'No recorded comparison' : `${signed(value)} since recorded balance`}</small>;
}
function Metric({label,value,children}: {label:string;value:string;children?:ReactNode}) {
  return <div className="baron-metric"><dt>{label}</dt><dd>{value}</dd>{children && <div className="baron-metric-note">{children}</div>}</div>;
}
function SectionHead({title,action,onClick}: {title:string;action:string;onClick:()=>void}) {
  return <div className="baron-section-head"><h3>{title}</h3><button type="button" className="link" onClick={onClick}>{action}</button></div>;
}
export function BaronsDesk({game,network,worth,onTarget,onSelect}: {
  game:RailGameState;network:Network;worth:number;
  onTarget:(target:DeskTarget)=>void;onSelect:(s:Selection)=>void;
}) {
  const model=useMemo(()=>buildDeskModel(game,network,worth),[game,network,worth]);
  const roads=isMania(game.scenarioId)?'railways':'railroads';
  return <main className="barons-desk" aria-label="Baron's Desk">
    <div className="baron-desk-sheet">
      <header className="baron-desk-title">
        <div><h2>The Baron’s Desk</h2><p>{game.player?.name ? `${game.player.name} · ` : ''}{network.scenario.name}</p></div>
        <a href="#baron-notices" className={model.notices.some(n=>n.priority===0)?'down':''}>{model.notices.length ? `${model.notices.length} matter${model.notices.length===1?'':'s'} requiring attention` : 'No priority notices'}</a>
      </header>
      <section className="baron-summary" aria-label="Personal financial position">
        <dl className="baron-metrics">
          <Metric label="Personal net worth" value={money(model.worth)}><Change value={model.worthChange}/></Metric>
          <Metric label="Cash in hand" value={money(model.cash)}><Change value={model.cashChange}/></Metric>
          <Metric label="Available bank credit" value={money(model.credit)}><small>{model.creditProblem ?? `Bank debt ${money(model.loan)}`}</small></Metric>
          <Metric label="Margin loan" value={money(model.margin)}><small>Share equity {formatPct(model.equity)}</small></Metric>
          <Metric label="Booked dividends & coupons" value={money(model.income)}><small>{model.income===undefined?'No closed cash ledger':model.incomeDate}</small></Metric>
        </dl>
        <div className="baron-summary-foot"><span>Estimated monthly staff wages &amp; household upkeep: <strong>{money(model.commitments)}</strong></span><span>Staff {money(model.wages)} · Household {money(model.household)}</span>
          <button type="button" className="link" onClick={()=>onTarget({drawer:'personal',section:'banker'})}>Your banker</button>
          <button type="button" className="link" onClick={()=>onTarget({drawer:'report'})}>Personal report</button>
        </div>
      </section>
      <div className="baron-grid">
        <section className="baron-panel baron-companies" aria-label={`Controlled ${roads}`}>
          <SectionHead title={`Controlled ${roads}`} action="Company list" onClick={()=>onTarget({drawer:'railroads'})}/>
          {model.roads.length===0 ? <div className="baron-empty"><p>You do not control a {isMania(game.scenarioId)?'railway':'railroad'} at present.</p><button type="button" className="link" onClick={()=>onTarget({drawer:'railroads'})}>Review shareholdings</button><button type="button" className="link" onClick={()=>onTarget({drawer:'construction'})}>Review construction &amp; charters</button></div> : <>
            <div className="baron-table-wrap" tabIndex={0} role="region" aria-label="Company accounts table, scroll horizontally if needed">
              <table className="baron-table"><thead><tr><th scope="col">Company</th><th scope="col">Your shares</th><th scope="col">Treasury</th><th scope="col">Last net income</th><th scope="col">Operating ratio</th><th scope="col">Dividend cover</th></tr></thead>
              <tbody>{model.roads.map(r=><tr key={r.id}>
                <th scope="row"><button type="button" className="link" onClick={()=>onTarget({road:r.id,tab:'finances'})}>{r.name}</button>{r.receivership>0&&<small className="down">In receivership</small>}</th>
                <td>{pct(r.ownership)}</td><td className={tone(r.treasury)}>{money(r.treasury)}</td>
                <td className={tone(r.net)}>{money(r.net)}{r.resultDate&&<small>{r.resultDate}</small>}</td><td>{pct(r.ratio)}</td>
                <td>{r.dividendCoverage===undefined?'—':`${r.dividendCoverage.toFixed(1)}×`}{r.dividendCoverage!==undefined&&<small>{r.coverageDate}</small>}</td>
              </tr>)}</tbody></table>
            </div>
            <div className="baron-road-briefs">{model.roads.filter(r=>r.construction||r.nextIssue).map(r=><article key={r.id} className="baron-road-brief">
              <h4>{r.name}</h4>
              {r.construction&&<div className="baron-job">
                <div><span>{r.construction.count} active contract{r.construction.count===1?'':'s'} · spending</span><strong>{pct(r.construction.completion)}</strong></div>
                {r.construction.completion!==undefined&&<progress max={1} value={r.construction.completion} aria-label={`${r.name} construction spending against budget`}/>}
                <small>{money(r.construction.remaining)} budget remaining{r.construction.stalled?' · Stalled':r.construction.held?' · Held':''}</small>
                <button type="button" className="link" onClick={()=>onTarget({drawer:'construction',road:r.id})}>Review works</button>
              </div>}
              {r.nextIssue&&<div className="baron-job"><span>Next recorded principal maturity</span><strong>{money(r.nextIssue.amount)} · {formatDate(r.nextIssue.year,r.nextIssue.month)}</strong><button type="button" className="link" onClick={()=>onTarget({road:r.id,tab:'finances'})}>Review debt</button></div>}
            </article>)}</div>
          </>}
          <p className="baron-note">Treasury is company money. Income and operating ratio use the last available operating result; dividend cover uses the last declared half-year account. A dash means the record is unavailable.</p>
        </section>
        <section className="baron-panel baron-notices" id="baron-notices" aria-label="Matters of importance" tabIndex={-1}>
          <SectionHead title="Matters of importance" action="Read Gazette" onClick={()=>onTarget({drawer:'gazette'})}/>
          {model.notices.length===0?<p className="baron-note">{game.finished?'The campaign is finished.':'No current priority notices. Monitor the accounts and monthly reports.'}</p>:<div className="baron-notice-list">{model.notices.map(n=><article className={`baron-notice priority-${n.priority}`} key={n.id}>
            <p className="baron-notice-context"><strong>{n.priority===0?'Urgent':n.priority===1?'Attention':'Upcoming'}</strong> · {n.context}</p>
            <h4>{n.title}</h4><p>{n.detail}</p>
            <button type="button" className="link" onClick={()=>onTarget(n.target)}>{n.action} →</button>
          </article>)}</div>}
        </section>
        <section className="baron-panel baron-market" aria-label="Market brief">
          <SectionHead title="Market brief" action="Open markets" onClick={()=>onTarget({drawer:'markets'})}/>
          <dl className="baron-brief">
            <div><dt>Business</dt><dd>{businessWord(game)}</dd></div><div><dt>Stock market</dt><dd>{moodWord(game)}</dd></div>
            <div><dt>Grain trade</dt><dd>{model.grain}</dd></div><div><dt>Call money (annual)</dt><dd>{formatPct(model.callRate)} · {model.money}</dd></div>
            <div><dt>Bond market</dt><dd className={model.crunch?'down':''}>{model.crunch?'Credit tight':'Open'}</dd></div>
          </dl>
          <h4>Largest share-price moves</h4><p className="baron-note">Since the last recorded market quote.</p>
          {model.movers.length===0?<p className="baron-note">No recorded movement since that quote.</p>:<ul className="baron-movers">{model.movers.map(m=><li key={m.id}><button type="button" className="link" onClick={()=>onTarget({road:m.id})}>{m.name}</button><span>{money(m.price)} <strong className={tone(m.change)}>{m.change>0?'+':''}{formatPct(m.change)}</strong></span></li>)}</ul>}
        </section>
        <section className="baron-panel baron-politics" aria-label="Politics and rivals">
          <SectionHead title="Politics &amp; rivals" action="Political office" onClick={()=>onTarget({drawer:'politics'})}/>
          {model.bills.length===0?<p className="baron-note">No recorded bills or your charter votes currently pending.</p>:<ul className="baron-events">{model.bills.slice(0,4).map(b=><li key={b.id}><button type="button" className="link" onClick={()=>onTarget({drawer:'politics'})}>{b.title}</button><small>{b.body} · {when(b.months)}</small></li>)}</ul>}
          <h4>Latest reports</h4>
          {model.news.length===0?<p className="baron-note">No political or rival news has arrived this month.</p>:<ul className="baron-news">{model.news.map((n,i)=><li key={n.id??i}><RoadText text={n.text} network={network} onSelect={onSelect}/></li>)}</ul>}
        </section>
      </div>
    </div>
  </main>;
}
