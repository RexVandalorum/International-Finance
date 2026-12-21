import { PLAYER } from '../../sim/rail/control';
import { MARGIN_MAINT, callRate, marginEquity, marginLoan } from '../../sim/rail/margin';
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
import { hasArrived, offerDay, warningDay } from './arrivals';
import { arrivedNews } from './pauseNews';
import type { Drawer } from './alerts';

/** Display-only projection. Commands stay in the existing drawers and windows. */
export type DeskTarget = { drawer: Drawer; road?: string; section?: 'banker' | 'spending' } | { road: string; tab?: 'finances' | 'labor' };
export interface DeskNotice {
  id: string; priority: 0 | 1 | 2; context: string; title: string; detail: string;
  action: string; target: DeskTarget;
}
export interface DeskBill { id: string; title: string; body: string; months: number }
const idx = (d: { year: number; month: number }) => d.year * 12 + d.month - 1;
const money = formatDollars;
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
    if (game.shortfall) notices.push({id:'household',priority:0,context:'Personal account',title:'Unpaid household bills',detail:`${money(game.shortfall.due)} remains due. The existing household decision governs payment.`,action:'Review household spending',target:{drawer:'personal',section:'spending'}});
    if (marginLoan(game)>0 && marginEquity(game)<MARGIN_MAINT) notices.push({id:'margin',priority:0,context:'Personal account',title:'Margin equity below maintenance',detail:`Equity is ${formatPct(marginEquity(game))}; the broker's maintenance threshold is ${formatPct(MARGIN_MAINT)}.`,action:'Review markets',target:{drawer:'markets'}});
    if (wages.gap>0) notices.push({id:'wages',priority:0,context:'Personal account · Month end',title:'Staff wage shortfall',detail:`The existing banker forecast estimates ${money(wages.gap)} more is needed for wages.`,action:'Review your agents',target:{drawer:'agents'}});
    else if (commitments>0 && game.cash<commitments) notices.push({id:'cash',priority:1,context:'Personal account · Month end',title:'Limited cash cushion',detail:`Current cash falls short of estimated staff wages and household upkeep by ${money(commitments-game.cash)}. Other income and expenses are not projected.`,action:'Review personal accounts',target:{drawer:'personal',section:'banker'}});
    for (const r of roadModels) {
      if (r.receivership>0) notices.push({id:`receiver:${r.id}`,priority:0,context:r.name,title:'In receivership',detail:`Receiver in charge for ${r.receivership} more month(s).`,action:'Review railroad finances',target:{road:r.id,tab:'finances'}});
      if (r.dueNow>0) notices.push({id:`bond:${r.id}`,priority:r.treasury<r.dueNow?0:1,context:r.name,title:'Recorded principal due',detail:`${money(r.dueNow)} of recorded bond or loan principal is due this month or overdue. This is corporate, not personal, debt.`,action:'Review railroad finances',target:{road:r.id,tab:'finances'}});
      if (r.strike>0) notices.push({id:`strike:${r.id}`,priority:1,context:r.name,title:'Strike disrupts service',detail:`Strike currently has ${r.strike} month(s) remaining.`,action:'Review railroad labor',target:{road:r.id,tab:'labor'}});
      if (r.construction?.stalled) notices.push({id:`works:${r.id}`,priority:1,context:r.name,title:'Construction stalled',detail:'Contractors have stopped for want of money.',action:'Review construction',target:{drawer:'construction',road:r.id}});
    }
    for (const w of liveWarnings(game)) {
      if (!network.railroads.has(w.railroad) || !hasArrived(game, warningDay(game,w), game.clock.day)) continue;
      const forecast = receiverForecast(game,w);
      if (forecast && forecast.debt>forecast.limit) notices.push({id:`forecast:${w.railroad}`,priority:0,context:name(w.railroad),title:'Treasurer warns of receivership',detail:`Existing forecast: ${money(forecast.debt)} floating debt against limit ${money(forecast.limit)} at month end.`,action:'Review railroad finances',target:{road:w.railroad,tab:'finances'}});
    }
    for (const o of game.mergerOffers ?? []) {
      if (!network.railroads.has(o.target) || !hasArrived(game, offerDay(game,o),game.clock.day)) continue;
      notices.push({id:`offer:${o.id}`,priority:1,context:name(o.target),title:'Merger offer awaiting reply',detail:`Offer made ${formatDate(o.year,o.month)}; review before the offer lapses.`,action:'Review railroad',target:{road:o.target}});
    }
    for (const b of bills.filter(b=>b.months<=1)) notices.push({id:`vote:${b.id}`,priority:2,context:b.body,title:b.title,detail:`Vote ${when(b.months).toLowerCase()}. The outcome remains uncertain.`,action:'Review politics',target:{drawer:'politics'}});
  }
  notices.sort((a,b)=>a.priority-b.priority || a.context.localeCompare(b.context) || a.id.localeCompare(b.id));
  const movers = Object.entries(game.companies).flatMap(([id,c])=>{
    const prior=c.priceHistory.at(-1);
    if (!network.railroads.has(id) || prior === undefined || prior<=0 || !Number.isFinite(c.price)) return [];
    return [{id,name:name(id),price:c.price,change:c.price/prior-1}];
  }).filter(m=>Math.abs(m.change)>0.0001).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)||a.id.localeCompare(b.id)).slice(0,4);
  const news: RailNews[] = (game.finished ? game.news : arrivedNews(game.news,{year:game.year,month:game.month,day:game.clock.day}))
    .filter(n=>n.kind==='politics'||n.kind==='rivals'||n.kind==='control').slice(-3).reverse();
  return { worth, cash:game.cash, worthChange:lastWorth===undefined?undefined:worth-lastWorth, cashChange:last?game.cash-(last.parts.cash??0):undefined,
    credit: creditProblem?0:room, creditProblem, loan:personalLoan(game), income:cashIncome,
    incomeDate:previous?formatDate(previous.year,previous.month):undefined, margin:marginLoan(game), equity:marginEquity(game),
    commitments, wages:wages.due, household, roads:roadModels, notices, bills, movers, news, callRate:callRate(game),
    grain:grainWord(game), money:moneyWord(game), crunch:game.creditCrunch>0,
  };
}
