import { endRebate, makeRebate, rebateProblem } from '../rebates';
import { answerEven, answerFreight, askFreight, askProblem, endFreight, evenProblem, leaveEven, proposeEven, signFreight } from '../freightSchemes';
import { buyOwnTerminal, ownTerminalProblem } from '../terminals';
import { armyLotProblem, buyArmyLot, rushProblem, setRush } from '../reconstruction';
import { outbid, outbidFor, saleOf, steerProblem, stockDeal, takeBlock, tenderFor, tenderShares, tradeStock } from '../holding';
import { assessmentProblem, payAssessment } from '../morgan';
import { spinOff, spinOffProblem } from '../spinoff';
import { buyIn, buyInProblem, resaleProblem, resell } from '../treasuryStock';
import { directorRepaid } from '../directorLoans';
import { Rng } from '../../rng';
import {
  BOND_COMMISSION, MAX_STOCK_ISSUE,
  STOCK_ISSUE_DISCOUNT
  ,
} from '../building';
import { bidProblem, milkProblem, passCoupon, passCouponProblem, placeBid, setMilking } from '../wrecking';
import { applyDarkArt } from '../darkArts';
import { leaseProblem, signLease, surrenderLease, surrenderProblem } from '../leases';
import { answerContract, bidProblem as leaseBidProblem, breakContract, breakProblem, contractProblem, raiseBid, takeBid, takeBidProblem } from '../trunks';
import { bankById, bankOffer, RETIRE_PREMIUM, retireBonds, retireProblem } from '../banks';
import { coin } from '../money';
import { bankDoing, canManage, worldOf, bondInputs, bondTerms, roadShort, type RailGameState, type RailAction } from '../railGame';

/** The corporate actions: the new state, the old one when refused, or null for an action not of this kind. */
export function corporateStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'holdingStock': {
      if (typeof stockDeal(state, action.firm, action.shares) === 'string') return state;
      const next = structuredClone(state);
      tradeStock(next, action.firm, action.shares, next.news);
      return next;
    }
    case 'holdingTender': {
      if (typeof tenderFor(state, action.firm, action.railroad) === 'string') return state;
      const next = structuredClone(state);
      tenderShares(next, action.firm, action.railroad, next.news);
      return next;
    }
    case 'holdingOutbid': {
      const o = outbidFor(state, action.firm);
      if (!o || o.why) return state;
      const next = structuredClone(state);
      outbid(next, action.firm, next.news);
      return next;
    }
    case 'holdingBlock': {
      const s = saleOf(state, action.firm);
      if (!s || s.why) return state;
      const next = structuredClone(state);
      takeBlock(next, action.firm, next.news);
      return next;
    }
    case 'payAssessment': {
      if (assessmentProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      payAssessment(next, action.railroad, next.news);
      return next;
    }
    case 'holdingSteer': {
      const co = state.holdingCos?.[action.firm];
      if (!co || (action.railroad !== null && steerProblem(state, action.firm, action.railroad))) return state;
      const next = structuredClone(state);
      if (action.railroad === null) delete next.holdingCos![action.firm]!.next;
      else next.holdingCos![action.firm]!.next = action.railroad;
      return next;
    }
    case 'lease': {
      if (leaseProblem(state, action.lessee, action.lessor)) return state;
      const next = structuredClone(state);
      signLease(next, action.lessee, action.lessor, next.news);
      return next;
    }
    case 'surrenderLease': {
      if (surrenderProblem(state, action.lessor)) return state;
      const next = structuredClone(state);
      surrenderLease(next, action.lessor, next.news);
      return next;
    }
    case 'takeLeaseBid': {
      if (takeBidProblem(state, action.road, action.trunk)) return state;
      const next = structuredClone(state);
      takeBid(next, action.road, action.trunk, next.news);
      return next;
    }
    case 'raiseLeaseBid': {
      if (leaseBidProblem(state, action.road, action.trunk)) return state;
      const next = structuredClone(state);
      raiseBid(next, action.road, action.trunk, next.news);
      return next;
    }
    case 'answerContract': {
      if (contractProblem(state, action.road, action.trunk)) return state;
      const next = structuredClone(state);
      answerContract(next, action.road, action.trunk, action.sign, next.news);
      return next;
    }
    case 'armyLot': {
      if (armyLotProblem(state, action.road)) return state;
      const next = structuredClone(state);
      buyArmyLot(next, action.road, next.news);
      return next;
    }
    case 'rushRebuild': {
      if (rushProblem(state, action.road)) return state;
      const next = structuredClone(state);
      setRush(next, action.road, action.on);
      return next;
    }
    case 'ownTerminal': {
      if (ownTerminalProblem(state, action.road, action.city)) return state;
      const next = structuredClone(state);
      buyOwnTerminal(next, action.road, action.city, next.news);
      return next;
    }
    case 'breakContract': {
      if (breakProblem(state, action.road)) return state;
      const next = structuredClone(state);
      breakContract(next, action.road, next.news);
      return next;
    }
    case 'retireBonds': {
      if (!canManage(state, action.railroad) || retireProblem(state.companies[action.railroad]!, action.issue, action.amount)) return state;
      const next = structuredClone(state);
      next.cash += directorRepaid(next.companies[action.railroad]!, action.issue, action.amount, RETIRE_PREMIUM);
      retireBonds(next.companies[action.railroad]!, action.issue, action.amount);
      next.news.push({ kind: 'finance', text: `The ${worldOf(next).network.railroads.get(action.railroad)!.short} calls in ${coin(action.amount)} of its bonds at ${Math.round(RETIRE_PREMIUM * 100)}% over par.` });
      return next;
    }
    case 'issueBonds': {
      if (!canManage(state, action.railroad)) return state;
      const amount = Math.round(action.amount);
      const bank = action.bank ? bankById(action.bank) : undefined;
      if (action.bank && !bank) return state;
      const inputs = bondInputs(state, action.railroad, amount);
      const offer = bank ? (inputs ? bankOffer(bank, inputs, state.year, state.month, bankDoing(state, bank)) : null) : bondTerms(state, action.railroad, amount);
      if (!offer) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      c.treasury += amount * (1 - (bank ? bank.commission : BOND_COMMISSION));
      c.bonds += amount;
      c.bondInterest += amount * offer.rate;
      if (offer.security === 'construction') c.constructionBonds += amount;
      if (bank) (c.issues ??= []).push({ bank: bank.id, amount, rate: offer.rate, year: state.year + bank.term, month: state.month, sinking: bank.sinking });
      next.news.push({ kind: 'finance', railroad: action.railroad, text: `The ${roadShort(next, action.railroad)} sells ${coin(amount)} of bonds at ${(offer.rate * 100).toFixed(1)}%${bank ? ` through ${bank.name}` : ''}${offer.security === 'construction' ? ', secured on the line now building' : ''}.` });
      return next;
    }
    case 'buyIn': {
      const n = Math.floor(action.shares);
      if (!canManage(state, action.railroad) || buyInProblem(state, action.railroad, n)) return state;
      const next = structuredClone(state);
      buyIn(next, action.railroad, n, roadShort(next, action.railroad), next.news);
      return next;
    }
    case 'resellTreasury': {
      const n = Math.floor(action.shares);
      if (!canManage(state, action.railroad) || resaleProblem(state, action.railroad, n)) return state;
      const next = structuredClone(state);
      resell(next, action.railroad, n, roadShort(next, action.railroad), next.news);
      return next;
    }
    case 'issueStock': {
      if (!canManage(state, action.railroad)) return state;
      const c0 = state.companies[action.railroad]!;
      const n = Math.floor(action.shares);
      if (n <= 0 || n > c0.shares * MAX_STOCK_ISSUE || c0.price < 10) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      c.treasury += n * c.price * STOCK_ISSUE_DISCOUNT;
      // The new shares go to the public; the extra supply weighs on the price.
      const raised = n * c.price * STOCK_ISSUE_DISCOUNT;
      c.price = Math.max(2, Math.round(c.price * (1 - (0.25 * n) / c.shares) * 8) / 8);
      c.shares += n;
      next.news.push({ kind: 'finance', railroad: action.railroad, text: `The ${roadShort(next, action.railroad)} issues ${n.toLocaleString('en-US')} new shares to the public and takes in ${coin(raised)}. There are now ${c.shares.toLocaleString('en-US')} shares outstanding.` });
      return next;
    }
    case 'waterStock':
    case 'printShares':
    case 'cookBooks':
    case 'bribe':
    case 'injunction':
    case 'breakStrike':
    case 'breakCorner':
    case 'enjoinDividend':
    case 'sabotage': {
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      if (!applyDarkArt(next, action, rng)) return state;
      next.rngState = rng.state;
      return next;
    }
    case 'milkRoad': {
      if (milkProblem(state, action.railroad, action.on, action.rate)) return state;
      const next = structuredClone(state);
      setMilking(next, action.railroad, action.on, next.news, action.rate);
      return next;
    }
    case 'passCoupon': {
      if (passCouponProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      passCoupon(next, rng, action.railroad, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'foreclosureBid': {
      if (bidProblem(state, action.railroad, action.amount)) return state;
      const next = structuredClone(state);
      placeBid(next, action.railroad, action.amount, next.news);
      return next;
    }
    case 'spinOff': {
      if (spinOffProblem(state, action.railroad, action.pairs, action.shares, action.name)) return state;
      const next = structuredClone(state);
      spinOff(next, action.railroad, action.pairs, action.shares, action.name, next.news);
      return next;
    }
    case 'rebate': {
      const { type: _t, ...offer } = action;
      if (rebateProblem(state, offer)) return state;
      const next = structuredClone(state);
      makeRebate(next, offer, next.news);
      return next;
    }
    case 'endRebate': {
      const next = structuredClone(state);
      return endRebate(next, action.id) ? next : state;
    }
    case 'freightAsk': {
      if (askProblem(state, action.works, action.railroad)) return state;
      const next = structuredClone(state);
      askFreight(next, action.works, action.railroad, next.news);
      return next;
    }
    case 'freightSign': {
      const next = structuredClone(state);
      return signFreight(next, action.works, action.railroad, next.news) ? next : state;
    }
    case 'freightEnd': {
      const next = structuredClone(state);
      return endFreight(next, action.id, next.news) ? next : state;
    }
    case 'freightAnswer': {
      const next = structuredClone(state);
      return answerFreight(next, action.id, action.cut, next.news) ? next : state;
    }
    case 'evenAsk': {
      if (evenProblem(state, action.works)) return state;
      const next = structuredClone(state);
      proposeEven(next, action.works, action.drawback === true, next.news);
      return next;
    }
    case 'evenAnswer': {
      const next = structuredClone(state);
      return answerEven(next, action.id, action.yes === true, next.news) ? next : state;
    }
    case 'evenLeave': {
      const next = structuredClone(state);
      return leaveEven(next, action.id, next.news) ? next : state;
    }
  }
  return null;
}
