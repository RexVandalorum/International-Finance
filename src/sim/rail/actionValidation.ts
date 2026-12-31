// Reject malformed numeric commands before a handler makes a clone or draws
// from the RNG. Domain handlers still decide affordability, eligibility, rates
// and other rules. Signed transfers, zero bids and the -1 bond ledger index
// have deliberate meanings; do not apply a blanket positive-number rule.
import type { RailAction, RailGameState } from './railGame';

const n = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER;
const positive = (v: unknown) => n(v) && v > 0;
const nonnegative = (v: unknown) => n(v) && v >= 0;
const integer = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v);
const count = (v: unknown) => integer(v) && v >= 0;
const shares = (v: unknown) => integer(v) && v > 0;
const fraction = (v: unknown) => n(v) && v >= 0 && v <= 1;
/** Your part of a new company: over a half, and up to all of it. */
const majorityStake = (v: unknown) => n(v) && v > 0.5 && v <= 1;
const optional = (v: unknown, test: (v: unknown) => boolean) => v === undefined || test(v);
const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const cleanKey = (k: string) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';

// Every numeric leaf, even on a future command, must be finite. Explicit
// checks below also reject missing values and strings in numeric positions.
function safeValues(value: unknown, depth = 0): boolean {
  if (depth > 30) return false;
  if (typeof value === 'number') return n(value);
  if (Array.isArray(value)) return value.every(v => safeValues(v, depth + 1));
  if (record(value)) return Object.entries(value).every(([k, v]) => cleanKey(k) && safeValues(v, depth + 1));
  return value === undefined || value === null || typeof value === 'boolean' || typeof value === 'string';
}
function mix(v: unknown): boolean {
  return record(v) && nonnegative(v.cash) && nonnegative(v.bonds) && nonnegative(v.stock) && Number(v.cash) + Number(v.bonds) + Number(v.stock) > 0;
}
function spec(v: unknown): boolean {
  return record(v) && optional(v.mix, mix);
}
/** A page of the Statistician's Office, as the save keeps it. */
function officeView(v: unknown): boolean {
  if (!record(v) || !Array.isArray(v.path) || v.path.length > 12 || !record(v.period)) return false;
  return v.path.every((s) => record(s) && typeof s.k === 'string' && (s.id === undefined || typeof s.id === 'string')) && typeof v.period.unit === 'string' && (typeof v.beside === 'string' || record(v.beside));
}
export function validOrderInput(v: unknown): boolean {
  if (!record(v) || !shares(v.qty) || typeof v.asset !== 'string' || !cleanKey(v.asset) ||
      (v.market !== 'rail' && v.market !== 'exchange' && v.market !== 'firm') || (v.side !== 'buy' && v.side !== 'sell' && v.side !== 'cover') ||
      (v.good !== 'gtc' && v.good !== 'month')) return false;
  if (!optional(v.limit, positive) || !optional(v.stop, positive) || !optional(v.trail, positive)) return false;
  switch (v.type) {
    case 'limit': return positive(v.limit);
    case 'stop': return positive(v.stop);
    case 'stopLimit': return positive(v.limit) && positive(v.stop);
    case 'trailing': return n(v.trail) && v.trail > 0 && v.trail < 0.5;
    default: return false;
  }
}

export function validAction(action: RailAction): boolean {
  const raw: unknown = action;
  if (!record(raw) || !safeValues(raw)) return false;
  // Prevent inherited object members from being mistaken for road, market,
  // broker or other lookup identifiers.
  for (const k of ['railroad', 'buyer', 'target', 'road', 'trunk', 'city', 'asset', 'house', 'lender', 'id', 'key', 'body', 'legislature']) {
    const value = raw[k];
    if (typeof value === 'string' && !cleanKey(value)) return false;
  }
  switch (action.type) {
    case 'buy': case 'sell': case 'shortRail': case 'coverRail': case 'issueStock': case 'buyIn': case 'resellTreasury': case 'shellSell': case 'spinOff':
      return shares(action.shares);
    case 'tradeBogus': return count(action.id) && shares(action.shares) && (action.side === 'buy' || action.side === 'sell');
    case 'cartel': case 'sellLight': return count(action.id);
    case 'buildLight': return shares(action.miles);
    case 'tradeAbroad': return integer(action.face) && action.face !== 0;
    case 'tradeAsset': return integer(action.lots) && action.lots !== 0;
    case 'sellShort': case 'coverShort': return shares(action.lots);
    case 'takeLoan': case 'repayLoan': case 'advance': case 'repayMargin': case 'brokerDeposit': case 'brokerWithdraw': case 'issueBonds': case 'buyLots':
      return positive(action.amount);
    case 'buyLot': case 'buildHouses': case 'sellLot': return action.spot === undefined || count(action.spot);
    case 'lend': return count(action.request) && positive(action.amount);
    case 'plate':
      if (action.do !== 'keep' && !count(action.id)) return false;
      switch (action.do) {
        case 'keep': return typeof action.name === 'string' && officeView(action.view);
        case 'rename': return typeof action.name === 'string';
        case 'move': return action.by === 1 || action.by === -1;
        case 'drop': return true;
        default: return false;
      }
    case 'dropMatter': return typeof action.key === 'string';
    case 'foundWorks': return optional(action.co, count) && optional(action.stake, majorityStake);
    case 'buyLocalWorks': return optional(action.co, count);
    case 'buyRivalWorks': return count(action.id) && optional(action.co, count);
    case 'firmShares': case 'firmShort': case 'firmCover': return count(action.id) && shares(action.shares);
    case 'firmMove': return count(action.id) && ['stand', 'withdraw', 'canvass', 'take', 'block'].includes(action.move);
    case 'firmDividend': return count(action.id) && positive(action.amount);
    case 'companyPayout': return count(action.id);
    case 'combineCompanies': return count(action.id) && count(action.into) && optional(action.keep, (k) => record(k) && Object.entries(k).every(([p, v]) => ['president', 'treasurer', 'counsel'].includes(p) && (v === 'from' || v === 'into')));
    case 'linePayIn': case 'companyPayIn': return count(action.id) && positive(action.amount);
    case 'foreclosureBid': case 'lobbySpend': return nonnegative(action.amount);
    case 'shellCapital': return n(action.amount) && action.amount !== 0;
    case 'hireBroker': return positive(action.amount) && shares(action.risk) && nonnegative(action.monthly);
    case 'brokerSet': return shares(action.risk) && nonnegative(action.monthly);
    case 'borrowPrivately': return positive(action.amount) && optional(action.asked, positive);
    case 'lendToRoad': return positive(action.amount) && nonnegative(action.rate) && fraction(action.commission) && shares(action.months);
    case 'retireBonds': return integer(action.issue) && action.issue >= -1 && positive(action.amount);
    case 'sellDirectorNote': return count(action.index) && positive(action.face);
    case 'tradeBonds': return positive(action.face) && (action.side === 'buy' || action.side === 'sell');
    case 'buyBondBlock': return count(action.block) && positive(action.face);
    case 'worksBonds': case 'lineBonds': return count(action.id) && positive(action.amount) && shares(action.years);
    case 'worksContract': return count(action.id) && positive(action.tons) && positive(action.price) && shares(action.years);
    case 'amendWorksContract': return count(action.id) && count(action.contract) && positive(action.tons) && positive(action.price) && shares(action.years);
    case 'breakWorksContract': return count(action.id) && count(action.contract);
    case 'retireWorksBonds': case 'retireLineBonds': return count(action.id) && count(action.bond);
    case 'foundLine': return positive(action.capital) && optional(action.stake, majorityStake);
    case 'found':
      return positive(action.capital) && optional(action.publicShares, count) && optional(action.reserve, fraction) &&
        optional(action.bonds, v => record(v) && positive(v.amount) && typeof v.bank === 'string' && cleanKey(v.bank)) &&
        optional(action.route, v => record(v) && optional(v.spec, spec));
    case 'charter': case 'charterRoute': case 'charterSpur': return optional(action.spec, spec);
    case 'upgrade': case 'addStop': case 'regauge': case 'fundWork': case 'buildCrossing': return optional(action.mix, mix);
    case 'absorb': return action.payment === 'cash' || action.payment === 'shares' || mix(action.payment);
    case 'boardMotion': return optional(action.mix, mix) && optional(action.ratio, positive);
    case 'organizeShell': return optional(action.plan, v => record(v) && optional(v.capital, nonnegative) &&
      optional(v.deals, deals => record(deals) && Object.values(deals).every(d => record(d) &&
        (d.pay === 'cash' || d.pay === 'none' || (d.pay === 'shares' && fraction(d.share))))));
    case 'startScheme': return optional(action.stake, nonnegative);
    case 'lockUp': return positive(action.stake);
    case 'joinSpecPool': return count(action.spec) && positive(action.stake);
    case 'coverShortfall': return optional(action.shares, v => record(v) && Object.values(v).every(count)) &&
      optional(action.items, v => Array.isArray(v) && v.every(k => typeof k === 'string') && new Set(v).size === v.length);
    case 'placeOrder': return validOrderInput(action.order);
    case 'exchangeWeek': return count(action.week) && action.week <= 3;
    case 'setRates': return positive(action.index);
    case 'coalDock': return positive(action.room);
    case 'raceBet': return positive(action.sum) && (action.side === 'east' || action.side === 'west');
    case 'guarantee': return nonnegative(action.sum);
    case 'tunnelBill': return action.canvass === null || nonnegative(action.canvass);
    case 'setPayout': case 'shellAllot': case 'shellGift': case 'campaign': return fraction(action.type === 'setPayout' ? action.payout : action.share);
    case 'setLever': return n(action.value);
    case 'setLabor': return record(action.policy) && (action.policy.kind !== 'payScale' || n(action.policy.value));
    case 'milkRoad': return optional(action.rate, fraction);
    case 'rebate': return fraction(action.cut) && optional(action.works, count);
    case 'freightAsk': case 'freightSign': case 'evenAsk': return count(action.works);
    case 'freightAnswer': return count(action.id) && fraction(action.cut);
    case 'federal': case 'stateBill': case 'seeChairman': case 'routeBillMove': case 'endorseMove': case 'commissionMove': return action.side === 1 || action.side === -1;
    case 'endorseCut': return fraction(action.cut);
    case 'holdingStock': return integer(action.shares) && action.shares !== 0;
    case 'leaseConvicts': return shares(action.men);
    case 'lobbyOrder': return action.side === undefined || action.side === 1 || action.side === -1;
    case 'hire': return count(action.candidate);
    case 'improveWorks': return count(action.id) && typeof action.item === 'string';
    case 'hireCorpOfficer': return count(action.id) && count(action.candidate);
    case 'shellHire': return count(action.pick);
    case 'sellVessel': return count(action.id) && count(action.vessel);
    case 'backRace': case 'payJudgment': case 'refuseJudgment': return count(action.index);
    case 'endRebate': case 'endScheme': case 'decideClaim': case 'favour': case 'fireCorpOfficer': case 'corpBoardHire': case 'worksLevers': case 'expandWorks': case 'sellWorks': case 'orderVessel': case 'lineCalls': case 'lineLevers': case 'sellLine': case 'answerMergerOffer': case 'freightEnd': case 'evenAnswer': case 'evenLeave':
      return count(action.id);
    // Works and crossings under way carry string ids.
    case 'cancelWork': case 'cancelCrossing': return typeof action.id === 'string';
    default: return true;
  }
}

/** The cash balances may legitimately be negative (floating debt). Share
 * counts and principal cannot be. The check runs only after a player command,
 * not on every one of the engine's monthly stages. */
export function financialProblem(state: RailGameState): string | null {
  if (!Number.isFinite(state.cash) || !nonnegative(state.marginLoan ?? 0) || !nonnegative(state.personalLoan ?? 0)) return '';
  for (const [id, c] of Object.entries(state.companies)) {
    if (!shares(c.shares) || !positive(c.price) || !Number.isFinite(c.treasury) ||
        !Number.isFinite(c.bonds) || c.bonds < -1e-7 || !Number.isFinite(c.bondInterest) ||
        !count(c.treasuryStock ?? 0) || !Object.values(c.stakes).every(count)) return id;
    if (!count(state.holdings[id] ?? 0) || (state.holdings[id] ?? 0) > c.shares) return id;
  }
  return Object.values(state.holdings).every(count) ? null : '';
}
