import type { RailAction, RailGameState } from './railGame';

/** This is player history, never an input to simulation or replay. The UI
 * carries the journal across published states including worker settlements. */
export type DeskEntry = { year:number; month:number; day:number; title:string; detail:string; cash:number; company?:string; agent?:boolean };
const journals = new WeakMap<RailGameState, DeskEntry[]>();
export const journalFor = (game:RailGameState) => journals.get(game) ?? [];
export function attachJournal(game:RailGameState, entries:DeskEntry[]) { journals.set(game, entries); }
export function restoreJournal(game:RailGameState, value:unknown) {
  if (!Array.isArray(value)) return;
  const safe:DeskEntry[]=[];
  for (const e of value.slice(-1200)) {
    if (!e || !Number.isInteger(e.year) || !Number.isInteger(e.month) || e.month<1 || e.month>12 ||
      !Number.isInteger(e.day) || e.day<1 || e.day>31 || !Number.isFinite(e.cash) ||
      typeof e.title!=='string' || typeof e.detail!=='string') continue;
    safe.push({year:e.year,month:e.month,day:e.day,title:e.title.slice(0,100),detail:e.detail.slice(0,240),
      cash:e.cash,company:typeof e.company==='string'?e.company.slice(0,100):undefined,agent:e.agent===true});
  }
  attachJournal(game,safe);
}
const words = (s:string) => s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' ').toLowerCase();
const labels:Record<string,string> = {
  takeLine:'Took a line to build',terminus:'Ordered a London terminus',lloyds:'Lloyd\'s bonds',advance:'An advance on your shares',
  takeLoan:'Borrowed from the bank',repayLoan:'Repaid bank loan',repayMargin:'Repaid margin',
  agentJob:'Assigned an agent',hireAgent:'Changed staff',buyItem:'Bought a possession',sellItem:'Sold a possession',
  tradeBonds:'Traded bonds',found:'Chartered a railroad',foundWorks:'Established works',foundLine:'Founded a shipping line',
  setMaintenance:'Changed maintenance',setPayout:'Changed dividend policy',setRates:'Changed rates',
  improveWorks:'Bought new plant',firmShares:'Dealt in company shares',firmMove:'Moved for the chair',firmDividend:'Paid an extra dividend',companyPayIn:'Paid into a company',companyPayout:'Changed dividend policy',combineCompanies:'Joined two companies',worksLevers:'Changed works policy',lineLevers:'Changed shipping policy',setLever:'Changed operating policy',
};
/** Names an order in the player's words where its fields would not, such as a possession bought (see householdDetail). */
export type OrderDetail = (before:RailGameState, after:RailGameState, action:RailAction) => string | undefined;
export function recordOrder(entries:DeskEntry[], before:RailGameState, after:RailGameState, action:RailAction, describe?:OrderDetail):DeskEntry[] {
  // Clearing your Desk and keeping a page of the Office are no dealings.
  if (action.type === 'plate' || action.type === 'dropMatter') return entries;
  // The trade blotter already carries quantities, prices, shorts and margin.
  if (before===after || ['buy','sell','tradeAsset','sellShort','coverShort','shortRail','coverRail','joinSpecPool','firmShort','firmCover'].includes(action.type)||(action.type==='firmShares'&&(action.deal==='buy'||action.deal==='sell')&&!!(after.ledger?.at(-1)?.firm))) return entries;
  const a=action as unknown as Record<string,unknown>;
  const kind=a.firm==='company'||/compan/i.test(action.type)?'company':a.kind==='line'||a.firm==='line'||/line|vessel/i.test(action.type)?'line':a.kind==='works'||/works/i.test(action.type)?'works':undefined;
  const firm=kind==='line'?(action.type==='foundLine'?after.shippingLines?.at(-1):before.shippingLines?.find(f=>f.id===a.id)):
    kind==='works'?(action.type==='foundWorks'?after.industries?.at(-1):before.industries?.find(f=>f.id===a.id)):
    kind==='company'?before.industryCos?.find(f=>f.id===a.id):undefined;
  const project=typeof a.project==='string'?before.projects.find(x=>x.id===a.project)?.railroad:undefined;
  const company=firm?kind+'-'+firm.id:typeof a.railroad==='string'?a.railroad:typeof a.road==='string'?a.road:project??(action.type==='found'?'own-'+before.nextId:/shell/i.test(action.type)?'shell':undefined);
  const details=Object.entries(a).flatMap(([k,v])=>{
    if (['type','railroad','id','road','project'].includes(k)||(k==='amount'&&before.cash!==after.cash)||v==null||typeof v==='object'||(k==='name'&&firm)) return [];
    const info=typeof v==='boolean'?(v?'yes':'no'):typeof v==='number'?v.toLocaleString('en-US'):words(String(v));
    return [(['name','item','job','kind','motion','policy'].includes(k)?'':words(k)+' ')+info];
  });
  const household=describe?.(before,after,action);
  // A possession reads as one line, "Bought a Steam Launch".
  const owned=household&&(action.type==='buyItem'||action.type==='sellItem');
  const title=owned?(action.type==='buyItem'?'Bought ':'Sold ')+household.replace(/^(A|An) /,a=>a.toLowerCase()):labels[action.type]??words(action.type).replace(/^./,s=>s.toUpperCase());
  return entries.concat({year:before.year,month:before.month,day:before.clock.day,title,
    detail:(owned ? [] : household ? [household] : [firm?.name,...details]).filter(Boolean).join(' · ').slice(0,240),cash:after.cash-before.cash,company,
    agent:/agent|lobbyist|broker|guards|story/i.test(action.type)}).slice(-1200);
}
