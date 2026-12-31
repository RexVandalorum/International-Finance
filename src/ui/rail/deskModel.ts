import { blocks } from '../../sim/rail/theSale';
import { PLAYER } from '../../sim/rail/control';
import { marginMaint, pressedFor, callRate, marginEquity, marginLoan } from '../../sim/rail/margin';
import { housesHere } from '../../sim/rail/bankHouses';
import { housesSaid, openHouses, standing, yoursWith } from '../../sim/rail/bankBooks';
import { loanProblem, loanRoom, personalLoan } from '../../sim/rail/loans';
import { railNetWorth, operatingRatio, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { wageForecast } from '../../sim/rail/wagesWatch';
import { upkeep } from '../../sim/rail/personal';
import { liveWarnings, receiverForecast } from '../../sim/rail/receiverWatch';
import { BILLS } from '../../sim/rail/federal';
import { billTitle } from '../../sim/rail/stateBills';
import { grainWord, moneyWord } from '../../sim/rail/cycle';
import type { Network } from '../../sim/rail/network';
import { formatDate, formatDollars, formatPct } from '../format';
import { freightAskDay, hasArrived, offerDay, warningDay } from './arrivals';
import { TRADES, worksBy, worksSaid } from '../../sim/rail/freightSchemes';
import { arrivedNews } from './pauseNews';
import { bondBlocks } from '../../sim/rail/bondBlocks';
import { cashOutlook } from './cashOutlook';
import type { Drawer } from './alerts';
import { marketNotices } from './marketNotices';
import type { Good } from '../../sim/rail/regionMarkets';
import type { IndustryPick } from './IndustryDrawer';
import type { WorksKind } from '../../sim/rail/industry';
import type { OfficeView } from '../../sim/rail/officeBooks';

/** Display-only projection. Commands stay in the existing drawers and windows. */
/** A tab of a road's window. Management opens at the rates, among the president's choices. */
export type RoadTab = 'finances' | 'labor' | 'traffic' | 'management' | 'backroom';
export type DeskTarget = { drawer: Drawer; road?: string; section?: 'banker' | 'spending'; good?: Good; company?: NonNullable<IndustryPick['company']>; found?: { kind: WorksKind; city: string } } | { road: string; tab?: RoadTab }
  /** A page of the Statistician's Office. */
  | { office: OfficeView };
export interface DeskNotice {
  id: string; priority: 0 | 1 | 2; context: string; title: string; detail: string;
  action: string; target: DeskTarget;
}
export interface DeskBill { id: string; title: string; body: string; months: number }
const idx = (d: { year: number; month: number }) => d.year * 12 + d.month - 1;
const money = formatDollars;
const sentence = (s: string) => s.replace(/^./, c => c.toUpperCase());
export const when = (months: number) => months <= 0 ? 'Due this month' : `In ${months} month${months === 1 ? '' : 's'}`;

export function buildDeskModel(game: RailGameState, network: Network, worth = railNetWorth(game)) {
  const last = game.worthBook?.at(-1);
  const lastWorth = game.worthHistory.at(-1);
  const previous = game.archive[0];
  const closedBook = previous && game.cashBook?.find(m => m.year === previous.year && m.month === previous.month);
  // Use recorded income lines only; repayments, sales and borrowing are not income.
  const cashIncome = closedBook ? ['Dividends on railroad shares', 'Coupons on railroad bonds', 'Coupons and dividends on the Exchange']
    .reduce((sum, label) => sum + (closedBook.lines[label] ?? 0), 0) : undefined;
  const room = loanRoom(game);
  const creditProblem = room > 0 ? loanProblem(game, room) : null;
  const wages = wageForecast(game);
  const household = upkeep(game);
  const commitments = wages.due + household;
  const outlook = cashOutlook(game);
  // Houses that could not meet much of a run, where something of yours is with them.
  const doubted = housesHere(game) ? openHouses(game).filter(({h,b}) => standing(game,h,b).word==='Weak').map(({h}) => { const y = yoursWith(game,h.id); return {h, sum:y.loan+y.account+y.bonds}; }).filter(x => x.sum>1) : [];
  const notices: DeskNotice[] = [];
  const name = (id: string) => network.railroads.get(id)?.name ?? id;
  const roadModels = Object.entries(game.companies)
    .filter(([id, c]) => c.controller === PLAYER && network.railroads.has(id))
    .map(([id, c]) => {
      const result = c.results.at(-1);
      const account = c.accounts.at(-1);
      const due = (c.issues ?? []).filter(i => i.amount > 0)
        .slice().sort((a,b) => idx(a) - idx(b));
      const dueNow = due.filter(i => idx(i) <= idx(game)).reduce((sum,i) => sum+i.amount,0);
      const nextIssue = due[0];
      const construction = game.projects.filter(p => p.railroad === id && p.stage === 'building');
      const total = construction.reduce((sum,p) => sum+Math.max(0,p.cost),0);
      const spent = construction.reduce((sum,p) => sum+Math.max(0,p.spent),0);
      return {
        id, name: name(id), ownership: c.shares > 0 ? (game.holdings[id] ?? 0) / c.shares : undefined,
        treasury: c.treasury, net: result?.net, gross: result?.gross, expenses: result?.expenses, interest: result?.interest, price: c.price, resultDate: result ? formatDate(result.year,result.month) : undefined,
        ratio: result && result.gross > 0 ? operatingRatio(c.results, 1) : undefined,
        dividendCoverage: account && account.dividend > 0 ? account.earningsPerShare/account.dividend : undefined,
        coverageDate: account ? `${account.year} · ${account.half === 1 ? 'first' : 'second'} half` : undefined,
        nextIssue, dueNow, bonds: c.bonds, receivership: c.receivership, strike: c.strike ?? 0, distress: !!c.distress,
        construction: construction.length ? { count: construction.length, completion: total > 0 ? Math.min(1,spent/total) : undefined, remaining: Math.max(0,total-spent), stalled: construction.some(p=>p.stalled), held: construction.some(p=>p.held) } : undefined,
      };
    }).sort((a,b) => a.name.localeCompare(b.name));
  const bills: DeskBill[] = [
    ...(game.federal?.bills ?? []).map(b => ({id:`f:${b.id}`, title:BILLS[b.id].title, body:'National legislature', months:b.monthsLeft})),
    ...(game.stateBills?.open ?? []).map(b => ({id:`s:${b.body}:${b.id}`, title:billTitle(b), body:b.body, months:b.monthsLeft})),
    ...game.projects.filter(p=>p.stage==='charter' && (p.owner ?? PLAYER)===PLAYER).map(p=>({id:`p:${p.id}`,title:`${name(p.railroad)} charter`,body:(p.states ?? []).join(', ') || 'Charter',months:p.monthsLeft})),
  ].sort((a,b)=>a.months-b.months || a.title.localeCompare(b.title));
  if (!game.finished) {
    if (game.cash < -0.5) notices.push({id:'overdrawn',priority:0,context:'Personal account',title:'Your account is overdrawn',detail:`The banker requires ${money(-game.cash)} to bring the account square.`,action:'Review personal accounts',target:{drawer:'personal',section:'banker'}});
    if (game.shortfall) notices.push({id:'household',priority:0,context:'Personal account',title:'Unpaid household bills',detail:`${money(game.shortfall.due)} remains due. Settle it in the bills notice.`,action:'Review household spending',target:{drawer:'personal',section:'spending'}});
    const called = pressedFor(game);
    if (called>0) notices.push({id:'pressed',priority:0,context:'Personal account · Month end',title:'Your margin loan is called',detail:`${sentence(housesSaid([game.marginPressed!]))} has shut, and the next lender wants ${money(called)} paid down. Short of that, your broker sells your shares.`,action:'Review personal accounts',target:{drawer:'personal',section:'banker'}});
    for (const x of doubted) notices.push({id:`house:${x.h.id}`,priority:2,context:'Your banks',title:`${x.h.said.replace(/^the /,'')} is weak`,detail:`You have ${money(x.sum)} of business with it.`,action:'Review the banks',target:{drawer:'markets'}});
    if (marginLoan(game)>0 && marginEquity(game)<marginMaint(game)) notices.push({id:'margin',priority:0,context:'Personal account',title:'Margin equity below maintenance',detail:`Equity is ${formatPct(marginEquity(game))}, and the broker's least is ${formatPct(marginMaint(game))}.`,action:'Review markets',target:{drawer:'markets'}});
    if (wages.gap>0) notices.push({id:'wages',priority:0,context:'Personal account · Month end',title:'Staff wage shortfall',detail:`Your banker reckons ${money(wages.gap)} more is needed for wages.`,action:'Review your agents',target:{drawer:'agents'}});
    else if (outlook.months.at(-1)!.low<0 && game.cash>=commitments) notices.push({id:'outlook',priority:1,context:'Personal account · Coming months',title:'Cash may run short',detail:`At the present rate of income and outgoings your cash could fall to ${money(outlook.months.at(-1)!.low)} within ${outlook.months.length} months.`,action:'Review personal accounts',target:{drawer:'personal',section:'banker'}});
    else if (commitments>0 && game.cash<commitments) notices.push({id:'cash',priority:1,context:'Personal account · Month end',title:'Limited cash cushion',detail:`Current cash falls short of estimated staff wages and household upkeep by ${money(commitments-game.cash)}. Other income and expenses are not projected.`,action:'Review personal accounts',target:{drawer:'personal',section:'banker'}});
    for (const r of roadModels) {
      if (r.receivership>0) notices.push({id:`receiver:${r.id}`,priority:0,context:r.name,title:'In receivership',detail:`Receiver in charge for ${r.receivership} more ${r.receivership===1?'month':'months'}.`,action:'Review railroad finances',target:{road:r.id,tab:'finances'}});
      if (r.dueNow>0) notices.push({id:`bond:${r.id}`,priority:r.treasury<r.dueNow?0:1,context:r.name,title:'Recorded principal due',detail:`${money(r.dueNow)} of recorded bond or loan principal is due this month or overdue. This is corporate, not personal, debt.`,action:'Review railroad finances',target:{road:r.id,tab:'finances'}});
      if (r.strike>0) notices.push({id:`strike:${r.id}`,priority:1,context:r.name,title:'Strike disrupts service',detail:`The strike has ${r.strike} ${r.strike===1?'month':'months'} to run.`,action:'Review railroad labor',target:{road:r.id,tab:'labor'}});
      if (r.construction?.stalled) notices.push({id:`works:${r.id}`,priority:1,context:r.name,title:'Construction stalled',detail:'Contractors have stopped for want of money.',action:'Review construction',target:{drawer:'construction',road:r.id}});
    }
    for (const w of liveWarnings(game)) {
      if (!network.railroads.has(w.railroad) || !hasArrived(game, warningDay(game,w), game.clock.day)) continue;
      const forecast = receiverForecast(game,w);
      if (forecast && forecast.debt>forecast.limit) notices.push({id:`forecast:${w.railroad}`,priority:0,context:name(w.railroad),title:'Treasurer warns of receivership',detail:`At month's end the floating debt would be ${money(forecast.debt)}, over the limit of ${money(forecast.limit)}.`,action:'Review railroad finances',target:{road:w.railroad,tab:'finances'}});
    }
    for (const o of game.mergerOffers ?? []) {
      if (!network.railroads.has(o.target) || !hasArrived(game, offerDay(game,o),game.clock.day)) continue;
      notices.push({id:`offer:${o.id}`,priority:1,context:name(o.target),title:'Merger offer awaiting reply',detail:`Offer made ${formatDate(o.year,o.month)}. Answer it before it lapses.`,action:'Review railroad',target:{road:o.target}});
    }
    // Service failing on your own roads: track worn out, a bridge lost.
    for (const r of roadModels) {
      const c = game.companies[r.id]!;
      if (c.condition < 0.5 && c.receivership === 0) notices.push({id:`track:${r.id}`,priority:1,context:r.name,title:'Track and engines worn out',detail:`Condition ${Math.round(c.condition*100)} of 100. Trains slow, costs climb and accidents follow.`,action:'Review the road',target:{road:r.id}});
      if ((c.warMonths ?? 0) > 0) notices.push({id:`war:${r.id}`,priority:2,context:r.name,title:'Rate war',detail:`Rates have been cut well below the tariff for ${c.warMonths} ${c.warMonths===1?'month':'months'}, and earnings suffer.`,action:'Review the road',target:{road:r.id}});
    }
    notices.push(...marketNotices(game, network, roadModels.filter(r=>r.receivership===0)));
    for (const a of game.bridgeAsks ?? []) {
      if (a.reason !== 'washout' || game.companies[a.railroad]?.controller !== PLAYER || !network.railroads.has(a.railroad)) continue;
      notices.push({id:`bridge:${a.railroad}:${a.river}`,priority:0,context:name(a.railroad),title:`Bridge lost over the ${a.river}`,detail:'Through trains are cut until it is rebuilt or a ferry takes the cars over.',action:'Review the road',target:{road:a.railroad}});
    }
    // Offers that lapse if left unanswered.
    for (const a of game.worksAsks ?? []) {
      if (game.companies[a.railroad]?.controller !== PLAYER || !network.railroads.has(a.railroad)) continue;
      notices.push({id:`worksask:${a.railroad}:${a.city}:${a.kind}`,priority:1,context:name(a.railroad),title:'Works proposal waiting',detail:`${a.by} asks ${money(a.cost)} for works at ${network.cities.get(a.city)?.name ?? a.city}, reckoned to bring ${money(a.gain)} a year.`,action:'Review construction',target:{drawer:'construction',road:a.railroad}});
    }
    for (const a of game.freight?.asks ?? []) {
      const w = worksBy(game, a.works);
      if (!w || !hasArrived(game, freightAskDay(game,a), game.clock.day)) continue;
      const who = worksSaid(game, w);
      const road = a.railroad && network.railroads.has(a.railroad) ? a.railroad : undefined;
      if (a.even) notices.push({id:`even:${a.id}`,priority:1,context:road?name(road):'Your works',title:'An agreement waits for you',detail:`${sentence(who)} asks you into an agreement of the ${TRADES[a.even.trade].men} with the railroads. No answer is a refusal.`,action:road?'Review the road':'Review your works',target:road?{road}:{drawer:'industry'}});
      else if (road) notices.push({id:`freight:${a.id}`,priority:1,context:name(road),title:'A works owner wants a rebate',detail:`${sentence(who)} asks for ${Math.round(a.cut*100)}% of its charges back. No answer is a refusal.`,action:'Review the back room',target:{road,tab:'backroom'}});
    }
    for (const [id, o] of Object.entries(game.germany?.sale?.offers ?? {})) {
      if (o.answer || !network.railroads.has(id) || !blocks(game, id)) continue;
      notices.push({id:`state:${id}`,priority:1,context:name(id),title:'The state offers to buy it',detail:`${Math.round(o.pct*100)} for each hundred of its stock. No answer is a refusal.`,action:'Review the road',target:{road:id}});
    }
    for (const b of bondBlocks(game).filter(b=>b.months<=1 && network.railroads.has(b.railroad))) {
      notices.push({id:`block:${b.id}`,priority:2,context:name(b.railroad),title:'Bond offering closing',detail:`${b.seller} withdraws ${money(b.face)} of bonds at ${Math.round(b.price*100)} ${when(b.months).toLowerCase()}.`,action:'Review markets',target:{drawer:'markets'}});
    }
    // A rival's stake near your own in a road you run.
    for (const r of roadModels) {
      const c = game.companies[r.id]!;
      const mine = game.holdings[r.id] ?? 0;
      if (c.shares <= 0 || mine <= 0) continue;
      const [who, theirs] = Object.entries(c.stakes).filter(([h]) => h !== PLAYER).sort((a,b)=>b[1]-a[1])[0] ?? ['', 0];
      if (!who || theirs < mine * 0.8) continue;
      const baron = network.scenario.barons.find(b=>b.id===who)?.name ?? who;
      notices.push({id:`control:${r.id}`,priority:theirs>=mine?0:1,context:r.name,title:'Your control is challenged',detail:`${baron} holds ${formatPct(theirs/c.shares)} against your ${formatPct(mine/c.shares)}. Buy more or win the public before the meeting.`,action:'Review shares',target:{drawer:'railroads',road:r.id}});
    }
    for (const b of bills.filter(b=>b.months<=3)) notices.push({id:`vote:${b.id}`,priority:2,context:b.body,title:b.title,detail:b.months<=1?`Vote ${when(b.months).toLowerCase()}. The outcome remains uncertain.`:`Vote ${when(b.months).toLowerCase()}. There is still time to lobby.`,action:'Review politics',target:{drawer:'politics'}});
  }
  notices.sort((a,b)=>a.priority-b.priority || a.context.localeCompare(b.context) || a.id.localeCompare(b.id));
  const movers = Object.entries(game.companies).flatMap(([id,c])=>{
    const prior=c.priceHistory.at(-1);
    if (!network.railroads.has(id) || prior === undefined || prior<=0 || !Number.isFinite(c.price)) return [];
    return [{id,name:name(id),price:c.price,change:c.price/prior-1}];
  }).filter(m=>Math.abs(m.change)>0.0001).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)||a.id.localeCompare(b.id)).slice(0,4);
  // The holding whose price moved your fortune most since last month.
  const topMove = Object.entries(game.holdings).flatMap(([id,n])=>{
    const c=game.companies[id]; const prior=c?.priceHistory.at(-1);
    if (!c || !n || prior === undefined || !network.railroads.has(id)) return [];
    return [{id,name:name(id),change:n*(c.price-prior)}];
  }).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))[0];
  const news: RailNews[] = (game.finished ? game.news : arrivedNews(game.news,{year:game.year,month:game.month,day:game.clock.day}))
    .filter(n=>n.kind==='politics'||n.kind==='rivals'||n.kind==='control').slice(-3).reverse();
  return { worth, cash:game.cash, worthChange:lastWorth===undefined?undefined:worth-lastWorth, cashChange:last?game.cash-(last.parts.cash??0):undefined,
    credit: creditProblem?0:room, creditProblem, loan:personalLoan(game), income:cashIncome,
    incomeDate:previous?formatDate(previous.year,previous.month):undefined, margin:marginLoan(game), equity:marginEquity(game),
    commitments, wages:wages.due, household, roads:roadModels, notices, bills, movers, news, callRate:callRate(game),
    outlook, grain:grainWord(game), money:moneyWord(game), crunch:game.creditCrunch>0, topMove: topMove && Math.abs(topMove.change)>=1 ? topMove : undefined,
  };
}
