import { BRIEFS, corpBoardHire } from '../boardHire';
import {
  ALLOTS, capitalProblem, giftProblem, giveShares, moveCapital, organizeShell, PAYOUT_RATE, shellActive, shellCandidates, shellSell, shellSellProblem, shellProblem, ROLE_LABEL, SHELL_ROLES,
} from '../shell';
import { coin } from '../money';
import { buyOut as buyRivalWorks } from '../capitalists';
import { buildHouses, buyLot, buyLots, sellAllLots, sellLot, sellLots } from '../townLots';
import { buyLocal } from '../localWorks';
import { combineCompanies, dealShares, extraDividend, lineDemand, payInto, setCompanyPayout, worksDemand } from '../companyShares';
import { hasCompanies } from '../worksCompany';
import { coverFirm, firmCoverProblem, firmKey, firmShortProblem, shortFirm } from '../firmMarket';
import { firmMove } from '../firmControl';
import { fireCorp, hireCorp } from '../corpOfficers';
import { expandWorks, foundWorks, improveWorks, sellProblem, sellWorks, setLevers } from '../industry';
import { foundLine, issueLineBonds, orderVessel, payIn, retireLineBonds, sellLine, sellLineProblem, sellVessel, setCalls, setLineLevers } from '../shipping';
import { amendContract, breakContract, issueWorksBonds, retireWorksBonds, signContract } from '../worksFinance';
import { worldOf, canManage, type RailGameState, type RailAction } from '../railGame';

/** The industry actions: the new state, the old one when refused, or null for an action not of this kind. */
export function industryStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'shellHire': {
      const s = state.shell;
      if (!s || s.exposed || !SHELL_ROLES.includes(action.role)) return state;
      const o = shellCandidates(state, action.role)[action.pick];
      if (!o || s.officers?.[action.role]?.name === o.name) return state;
      const next = structuredClone(state);
      (next.shell!.officers ??= {})[action.role] = o;
      next.news.push({ kind: 'personal', text: `${o.name} becomes ${ROLE_LABEL[action.role].toLowerCase()} of ${s.name}, at ${coin(o.salary)} a month.` });
      return next;
    }
    case 'shellFire': {
      if (!state.shell?.officers?.[action.role]) return state;
      const next = structuredClone(state);
      delete next.shell!.officers![action.role];
      return next;
    }
    case 'shellAllot': {
      if (!shellActive(state) || !ALLOTS.includes(action.share)) return state;
      const next = structuredClone(state);
      next.shell!.allot = action.share;
      return next;
    }
    case 'shellSell': {
      if (shellSellProblem(state, action.railroad, action.shares)) return state;
      const next = structuredClone(state);
      shellSell(next, action.railroad, action.shares, next.news);
      return next;
    }
    case 'organizeShell': {
      if (shellProblem(state, action.name, action.plan)) return state;
      const next = structuredClone(state);
      organizeShell(next, action.name, action.plan ?? {}, next.news);
      return next;
    }
    case 'shellPayout': {
      if (!shellActive(state) || !(action.rule in PAYOUT_RATE)) return state;
      const next = structuredClone(state);
      next.shell!.payout = action.rule;
      return next;
    }
    case 'shellCapital': {
      if (capitalProblem(state, action.amount)) return state;
      const next = structuredClone(state);
      moveCapital(next, action.amount, next.news);
      return next;
    }
    case 'shellGift': {
      if (giftProblem(state, action.key, action.share)) return state;
      const next = structuredClone(state);
      giveShares(next, action.key, action.share, next.news);
      return next;
    }
    case 'foundWorks': {
      const own = { co: action.co, stake: action.stake };
      if (action.stake !== undefined && action.co === undefined && action.stake < 1 && 1 - action.stake > worksDemand(state, action.kind, action.city) + 1e-9) return state;
      const next = structuredClone(state);
      return foundWorks(next, worldOf(next).network, action.kind, action.city, action.name, own) ? next : state;
    }
    case 'setOfficerCut': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.on) nc.officerCut = true;
      else {
        delete nc.officerCut;
        delete nc.cutUnpaid;
      }
      return next;
    }
    case 'hireCorpOfficer': {
      const next = structuredClone(state);
      return hireCorp(next, action.kind, action.id, action.post, action.candidate) ? next : state;
    }
    case 'fireCorpOfficer': {
      const next = structuredClone(state);
      return fireCorp(next, action.kind, action.id, action.post) ? next : state;
    }
    case 'corpBoardHire': {
      if (!BRIEFS.includes(action.brief)) return state;
      const next = structuredClone(state);
      return corpBoardHire(next, action.kind, action.id, action.brief, next.news) ? next : state;
    }
    case 'worksLevers': {
      const next = structuredClone(state);
      return setLevers(next, action.id, action) ? next : state;
    }
    case 'expandWorks': {
      const next = structuredClone(state);
      return expandWorks(next, action.id, worldOf(next).network) ? next : state;
    }
    case 'improveWorks': {
      const next = structuredClone(state);
      return improveWorks(next, action.id, action.item, worldOf(next).network) ? next : state;
    }
    case 'worksBonds': {
      const next = structuredClone(state);
      return issueWorksBonds(next, action.id, action.amount, action.years, next.news) ? next : state;
    }
    case 'retireWorksBonds': {
      const next = structuredClone(state);
      return retireWorksBonds(next, action.id, action.bond) ? next : state;
    }
    case 'worksContract': {
      const next = structuredClone(state);
      return signContract(next, action.id, { railroad: action.railroad, tons: action.tons, price: action.price, years: action.years }, next.news) ? next : state;
    }
    case 'amendWorksContract': {
      const next = structuredClone(state);
      return amendContract(next, action.id, action.contract, { tons: action.tons, price: action.price, years: action.years }, next.news) ? next : state;
    }
    case 'breakWorksContract': {
      const next = structuredClone(state);
      return breakContract(next, action.id, action.contract, next.news) ? next : state;
    }
    case 'sellWorks': {
      if (!state.industries?.some((w) => w.id === action.id) || sellProblem(state, action.id)) return state;
      const next = structuredClone(state);
      sellWorks(next, action.id);
      return next;
    }
    case 'foundLine': {
      if (action.stake !== undefined && action.stake < 1 && 1 - action.stake > lineDemand(state, action) + 1e-9) return state;
      const next = structuredClone(state);
      return foundLine(next, worldOf(next).network, action) ? next : state;
    }
    case 'orderVessel': {
      const next = structuredClone(state);
      return orderVessel(next, action.id, action.cls, worldOf(next).network) ? next : state;
    }
    case 'sellVessel': {
      const next = structuredClone(state);
      return sellVessel(next, action.id, action.vessel) ? next : state;
    }
    case 'lineCalls': {
      const next = structuredClone(state);
      return setCalls(next, worldOf(next).network, action.id, action.calls) ? next : state;
    }
    case 'lineLevers': {
      const next = structuredClone(state);
      return setLineLevers(next, action.id, action) ? next : state;
    }
    case 'linePayIn': {
      const next = structuredClone(state);
      return (hasCompanies(next.scenarioId) ? payInto(next, 'line', action.id, action.amount) : payIn(next, action.id, action.amount)) ? next : state;
    }
    case 'companyPayIn': {
      const next = structuredClone(state);
      return payInto(next, 'company', action.id, action.amount) ? next : state;
    }
    case 'companyPayout': {
      const next = structuredClone(state);
      return setCompanyPayout(next, action.id, action.payout) ? next : state;
    }
    case 'firmShares': {
      const next = structuredClone(state);
      return dealShares(next, action.firm, action.id, action.deal, action.shares, action.margin) ? next : state;
    }
    case 'firmShort': {
      const key = firmKey(action.firm, action.id);
      if (firmShortProblem(state, key, action.shares)) return state;
      const next = structuredClone(state);
      shortFirm(next, key, action.shares, next.news);
      return next;
    }
    case 'firmCover': {
      const key = firmKey(action.firm, action.id);
      if (firmCoverProblem(state, key, action.shares)) return state;
      const next = structuredClone(state);
      coverFirm(next, key, action.shares, next.news);
      return next;
    }
    case 'firmMove': {
      const next = structuredClone(state);
      return firmMove(next, firmKey(action.firm, action.id), action.move, next.news) ? next : state;
    }
    case 'firmDividend': {
      const next = structuredClone(state);
      return extraDividend(next, action.firm, action.id, action.amount) ? next : state;
    }
    case 'combineCompanies': {
      const next = structuredClone(state);
      return combineCompanies(next, action.id, action.into, action.name, next.news, action.keep) ? next : state;
    }
    case 'lineBonds': {
      const next = structuredClone(state);
      return issueLineBonds(next, action.id, action.amount, action.years) ? next : state;
    }
    case 'retireLineBonds': {
      const next = structuredClone(state);
      return retireLineBonds(next, action.id, action.bond) ? next : state;
    }
    case 'sellLine': {
      if (sellLineProblem(state, action.id)) return state;
      const next = structuredClone(state);
      sellLine(next, action.id);
      return next;
    }
    case 'buyRivalWorks': {
      const next = structuredClone(state);
      return buyRivalWorks(next, action.id, next.news, { co: action.co }) ? next : state;
    }
    case 'buyLots': {
      const next = structuredClone(state);
      return buyLots(next, action.city, action.amount) ? next : state;
    }
    case 'buyLot': {
      const next = structuredClone(state);
      return buyLot(next, action.city, action.spot) ? next : state;
    }
    case 'buildHouses': {
      const next = structuredClone(state);
      return buildHouses(next, action.city, action.spot) ? next : state;
    }
    case 'buyLocalWorks': {
      const next = structuredClone(state);
      return buyLocal(next, action.city, action.kind, next.news, { co: action.co }) ? next : state;
    }
    case 'sellLots': {
      if (!state.lots?.some((h) => h.city === action.city)) return state;
      const next = structuredClone(state);
      sellLots(next, action.city);
      return next;
    }
    case 'sellLot': {
      if (!state.lots?.some((h) => h.city === action.city)) return state;
      const next = structuredClone(state);
      return sellLot(next, action.city, action.spot) ? next : state;
    }
    case 'sellAllLots': {
      if (!state.lots?.length) return state;
      const next = structuredClone(state);
      return sellAllLots(next) ? next : state;
    }
  }
  return null;
}
