import { periodIndex as index, type Period } from '../../sim/rail/monthClose';
import { journalFor } from '../../sim/rail/deskJournal';
import { instrument } from '../../sim/rail/exchange';
import { type RailGameState, MONTH_NAMES } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { reportNewsPeriods, type Report } from '../../sim/rail/report';
import type { buildDeskModel } from './deskModel';
import type { CompanyRow } from './CompanyAccounts';
import { companiesOf, companyOf, worksIn, yourPart } from '../../sim/rail/worksCompany';
import { worksDebt } from '../../sim/rail/industry';

export type Range = {start:number;end:number};
export const inRange=({start,end}:Range)=>(d:Period)=>index(d)>=start&&index(d)<=end;
export function monthName(i:number) {
  return MONTH_NAMES[(i-1)%12]!.slice(0,3)+' '+Math.floor((i-1)/12);
}
export function deskHistory(game:RailGameState,network:Network,range:Range){
  const within=inRange(range);
  const periods=reportNewsPeriods(game,Math.max(0,index(game)-range.start),true).filter(within);
  const news=periods.flatMap(m=>m.items.slice().reverse().map(n=>({month:index(m),n})));
  const orders=journalFor(game).filter(within).map(d=>({
    month:index(d),day:d.day,title:d.title,cash:d.cash,company:d.company,agent:d.agent,
    detail:[d.company&&network.railroads.get(d.company)?.short,d.detail].filter(Boolean).join(' · '),
  }));
  const trades=(game.ledger??[]).filter(within).map(d=>{
    const bought=d.side==='buy';
    const title=d.pool?(bought?'Joined pool':'Pool payout'):d.short?(bought?'Covered':'Sold short'):(bought?'Bought':'Sold');
    const name=d.pool??d.firm??(d.exchange?instrument(d.id)?.short:network.railroads.get(d.id)?.short)??d.id;
    return {month:index(d),day:0,title,company:d.exchange||d.firm?undefined:d.id,agent:false,
      detail:name+(d.pool?'':' · '+d.qty.toLocaleString('en-US')+(d.exchange?' lots':' shares'))+(d.margin?' · on margin':''),
      cash:d.amount*(bought?-1:1)};
  });
  const actions=[...orders,...trades].reverse().sort((a,b)=>b.month-a.month||b.day-a.day);
  const cash=(game.cashBook??[]).filter(within);
  const totals=new Map<string,number>();
  for(const c of cash) for(const [name,value] of Object.entries(c.lines)) totals.set(name,(totals.get(name)??0)+value);
  return {periods,news,actions,cash,totals};
}

type Book=Period & {interest?:number;net:number} & ({gross:number;expenses:number}|{revenue:number});
function accounts(all:Book[],range:Range) {
  const rows=all.filter(inRange(range));
  if(!rows.length)return {resultDate:'No posted accounts'};
  let gross=0,net=0,interest=0,expenses=0;
  for(const b of rows){
    gross+='gross' in b?b.gross:b.revenue;
    net+=b.net;
    interest+=b.interest??0;
    expenses+='expenses' in b?b.expenses:b.revenue-b.net-(b.interest??0);
  }
  return {gross,net,interest,expenses,ratio:gross>0?expenses/gross:undefined,
    resultDate:rows.length+' posted month'+(rows.length===1?'':'s')};
}
export function deskCompanies(game:RailGameState,model:ReturnType<typeof buildDeskModel>,range:Range,report?:Report):CompanyRow[]{
  const rows:CompanyRow[]=report?report.roads.map(r=>{
    const jobs=r.building.filter(b=>!b.waiting),budget=jobs.reduce((s,b)=>s+b.cost,0),spent=jobs.reduce((s,b)=>s+b.spent,0);
    return {id:r.id,name:r.name,category:'Railroad',ownership:r.shares?r.yours/r.shares:undefined,
      treasury:r.treasury,...r.now,ratio:r.now.gross>0?r.now.expenses/r.now.gross:undefined,bonds:r.bonds,price:r.price,
      dividend:r.dividend,condition:r.condition,miles:r.miles,status:r.strike?'Strike':'At close',
      priorNet:r.before?.net,priceChange:r.priceBefore>0?r.price/r.priceBefore-1:undefined,
      constructionCount:jobs.length,constructionRemaining:budget?Math.max(0,budget-spent):undefined,constructionProgress:budget?spent/budget:undefined};
  }):model.roads.map(r=>{
    const c=game.companies[r.id]!;
    const base=c.priceHistory.at(-1-(index(game)-range.start));
    const last=range.end===index(game)?c.price:c.priceHistory.at(-(index(game)-range.end));
    return {id:r.id,name:r.name,ownership:r.ownership,treasury:r.treasury,bonds:r.bonds,category:'Railroad',
      ...accounts(c.results,range),dividendCoverage:r.dividendCoverage,coverageDate:r.coverageDate,
      price:c.price,priceChange:base&&last!==undefined?last/base-1:undefined,
      constructionRemaining:r.construction?.remaining,constructionProgress:r.construction?.completion,constructionCount:r.construction?.count??0,
      nextDebt:r.nextIssue?.amount,nextDebtDate:r.nextIssue?monthName(index(r.nextIssue)):undefined,
      status:r.receivership>0?'Receivership':r.strike?'Strike':r.construction?.stalled?'Works stalled':'Operating'};
  });
  for(const f of game.shippingLines??[])rows.push({category:'Shipping line',id:'line-'+f.id,name:f.name,
    ...(f.shares?{ownership:yourPart(f)}:{}),
    status:f.fleet.length+(f.fleet.length===1?' vessel':' vessels'),treasury:f.treasury,capital:f.capital,paid:f.paid,
    bonds:(f.bonds??[]).reduce((s,b)=>s+b.amount,0),...accounts(f.books,range)});
  for(const c of companiesOf(game)){
    const works=worksIn(game,c.id);
    rows.push({category:'Industrial company',id:'company-'+c.id,name:c.name,ownership:yourPart(c),treasury:c.treasury,
      status:works.some(w=>w.strike)?'Strike':works.every(w=>w.building)?'Building':works.length>1?works.length+' works':'Operating',
      capital:c.capital,paid:c.paid,bonds:works.reduce((s,w)=>s+worksDebt(w),0),...accounts(c.books,range)});
  }
  for(const f of (game.industries??[]).filter(w=>!companyOf(game,w)))rows.push({category:'Industrial works',id:'works-'+f.id,name:f.name,
    status:f.building?'Building':f.strike?'Strike':'Operating',capital:f.invested,paid:f.paid,
    bonds:(f.bonds??[]).reduce((s,b)=>s+b.amount,0),...accounts(f.books,range)});
  if(game.shell&&!game.shell.exposed)rows.push({category:'Construction company',id:'shell',name:game.shell.name,
    status:'Private',paid:game.shell.profits});
  return rows;
}
