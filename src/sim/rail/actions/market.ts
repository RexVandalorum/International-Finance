import { reviewStrategy } from '../strategicReview';
import { bogusProblem, joinPool, joinProblem, tradeBogus } from '../speculators';
import { callCorner, cornerProblem, endScheme, hireTreasuryMan, lockupProblem, schemeProblem, squeezeProblem, startLockup, startScheme, startSqueeze, treasuryManProblem } from '../schemes';
import { lend, lendProblem } from '../lending';
import { coverRailShort, railCoverProblem, railShortProblem, sellRailShort } from '../railShort';
import { coverProblem, coverShortfall } from '../shortfall';
import { buyOut, buyOutProblem, tradeEdge } from '../backgrounds';
import { advanceProblem, repayAdvance, takeAdvance } from '../financeHouses';
import { loanProblem, repayLoan, takeLoan } from '../loans';
import { coverProblem as shortCoverProblem, coverShort, sellShort, shortProblem } from '../street';
import { directorLoanProblem, lendToRoad } from '../directorLoans';
import { noteSaleProblem, sellNote } from '../noteSale';
import { borrowPrivately, privateLoanProblem, privateOffers } from '../lenders';
import {

  publicShares,
} from '../control';
import { blockProblem, buyBlock } from '../bondBlocks';
import { bondTradeProblem, tradeBonds } from '../wrecking';
import { marginBuy, marginLoan, repayMargin } from '../margin';
import { BROKERS, closeBroker, deposit, depositProblem, hireBroker, hireBrokerProblem, setBrokerProblem, withdraw, withdrawProblem, type BrokerAccount } from '../broker';
import { cancelOrder, orderProblem, placeOrder, runOrders } from '../orders';
import { historyDue, historyToday, reviewWageStrikes, strikeReviewDue } from '../events';
import { assetProblem, exchangeWeek, tradeAsset } from '../exchange';
import { buyCost, buyShares, recordDeal, printTrade, sellShares, canManage, type RailGameState, type RailAction } from '../railGame';

/** The market actions: the new state, the old one when refused, or null for an action not of this kind. */
export function marketStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'buy': {
      const c = state.companies[action.railroad];
      const n = action.shares;
      if (!c || !Number.isSafeInteger(n) || n <= 0 || n > publicShares(state, action.railroad) || state.railShorts?.[action.railroad]) return state;
      const cost = buyCost(c, n) * (1 - tradeEdge(state));
      if (!Number.isFinite(cost) || cost <= 0) return state;
      const terms = action.margin ? marginBuy(state, action.railroad, cost) : cost > state.cash ? 'short' : { cash: cost, loan: 0 };
      if (!action.margin) {
        if (terms === 'short') return state;
        const next = structuredClone(state);
        return buyShares(next, action.railroad, n) ? next : state;
      }
      if (typeof terms === 'string') return state;
      const next = structuredClone(state);
      next.cash -= terms.cash;
      if (terms.loan > 0) next.marginLoan = marginLoan(next) + terms.loan;
      next.holdings[action.railroad] = (next.holdings[action.railroad] ?? 0) + n;
      recordDeal(next, { side: 'buy', id: action.railroad, qty: n, amount: cost, ...(terms.loan > 0 ? { margin: true } : {}) });
      const nc = next.companies[action.railroad]!;
      printTrade(nc, n, 'buy');
      return next;
    }
    case 'sell': {
      const c = state.companies[action.railroad];
      const held = state.holdings[action.railroad] ?? 0;
      if (!c || !Number.isSafeInteger(action.shares) || action.shares <= 0) return state;
      const n = Math.min(action.shares, held);
      if (!Number.isSafeInteger(n) || n <= 0) return state;
      const next = structuredClone(state);
      return sellShares(next, action.railroad, n) > 0 ? next : state;
    }
    case 'repayMargin': {
      if (!Number.isFinite(action.amount) || action.amount <= 0 || marginLoan(state) <= 0 || state.cash <= 0) return state;
      const next = structuredClone(state);
      repayMargin(next, action.amount);
      return next;
    }
    case 'hireBroker': {
      if (!(action.house in BROKERS) || hireBrokerProblem(state, action.house, action.amount) || setBrokerProblem({ ...state, broker: {} as BrokerAccount }, action.risk, action.monthly)) return state;
      const next = structuredClone(state);
      hireBroker(next, action.house, action.amount, action.risk, action.monthly, next.news);
      return next;
    }
    case 'brokerDeposit': {
      if (depositProblem(state, action.amount)) return state;
      const next = structuredClone(state);
      deposit(next, action.amount);
      return next;
    }
    case 'brokerWithdraw': {
      if (withdrawProblem(state, action.amount)) return state;
      const next = structuredClone(state);
      withdraw(next, action.amount);
      return next;
    }
    case 'brokerSet': {
      if (setBrokerProblem(state, action.risk, action.monthly)) return state;
      const next = structuredClone(state);
      next.broker!.risk = action.risk;
      next.broker!.monthly = Math.round(action.monthly);
      return next;
    }
    case 'brokerClose': {
      if (!state.broker || state.broker.frozen) return state;
      const next = structuredClone(state);
      closeBroker(next, next.news);
      return next;
    }
    case 'strategicReview': return reviewStrategy(state);
    case 'datedEvents': {
      const shock = historyDue(state), strike = strikeReviewDue(state);
      if (!shock && !strike) return state;
      const next = structuredClone(state);
      if (shock) {
        historyToday(next, next.news);
        runOrders(next, next.news);
      }
      if (strike) reviewWageStrikes(next, next.news);
      return next;
    }
    case 'exchangeWeek': {
      if (state.finished || action.week <= (state.exchange?.week ?? 0)) return state;
      const next = structuredClone(state);
      exchangeWeek(next, action.week);
      // The broker looks at his book at the new prices.
      runOrders(next, next.news);
      return next;
    }
    case 'placeOrder': {
      if (orderProblem(state, action.order)) return state;
      const next = structuredClone(state);
      placeOrder(next, action.order);
      return next;
    }
    case 'cancelOrder': {
      if (!state.orders?.some((o) => o.id === action.id)) return state;
      const next = structuredClone(state);
      cancelOrder(next, action.id);
      return next;
    }
    case 'sellShort': {
      if (shortProblem(state, action.id, action.lots)) return state;
      const next = structuredClone(state);
      sellShort(next, action.id, action.lots, next.news);
      return next;
    }
    case 'coverShort': {
      if (state.finished || shortCoverProblem(state, action.id, action.lots)) return state;
      const next = structuredClone(state);
      coverShort(next, action.id, action.lots, next.news);
      return next;
    }
    case 'tradeAsset': {
      if (state.finished || assetProblem(state, action.id, action.lots)) return state;
      const next = structuredClone(state);
      tradeAsset(next, action.id, action.lots, next.news);
      return next;
    }
    case 'borrowPrivately': {
      if (!canManage(state, action.railroad)) return state;
      const amount = Math.round(action.amount);
      const asked = Math.round(action.asked ?? amount);
      if (privateLoanProblem(state, action.railroad, action.lender, amount, asked)) return state;
      const next = structuredClone(state);
      const offer = privateOffers(next, action.railroad, asked).find((o) => o.lender === action.lender)!;
      borrowPrivately(next, action.railroad, offer, amount, next.news);
      return next;
    }
    case 'lendToRoad': {
      const terms = { amount: Math.round(action.amount), rate: action.rate, commission: action.commission, months: action.months };
      if (directorLoanProblem(state, action.railroad, terms)) return state;
      const next = structuredClone(state);
      lendToRoad(next, action.railroad, terms, next.news);
      return next;
    }
    case 'sellDirectorNote': {
      if (noteSaleProblem(state, action.railroad, action.index, action.face)) return state;
      const next = structuredClone(state);
      sellNote(next, action.railroad, action.index, action.face, next.news);
      return next;
    }
    case 'tradeBonds': {
      if (bondTradeProblem(state, action.railroad, action.face, action.side)) return state;
      const next = structuredClone(state);
      tradeBonds(next, action.railroad, action.face, action.side, next.news);
      return next;
    }
    case 'buyBondBlock': {
      if (blockProblem(state, action.block, action.face)) return state;
      const next = structuredClone(state);
      buyBlock(next, action.block, action.face, next.news);
      return next;
    }
    case 'buyOutBackers': {
      if (buyOutProblem(state)) return state;
      const next = structuredClone(state);
      buyOut(next, next.news);
      return next;
    }
    case 'takeLoan':
    case 'repayLoan': {
      if (action.type === 'takeLoan' ? loanProblem(state, action.amount) : !(action.amount > 0) || !(state.personalLoan ?? 0) || state.cash <= 0) return state;
      const next = structuredClone(state);
      if (action.type === 'takeLoan') takeLoan(next, action.amount);
      else repayLoan(next, action.amount);
      return next;
    }
    case 'advance': {
      if (action.move === 'take' ? advanceProblem(state, action.amount) : !(action.amount > 0) || !state.interest?.advance || state.cash <= 0) return state;
      const next = structuredClone(state);
      if (action.move === 'take') takeAdvance(next, action.amount);
      else repayAdvance(next, action.amount);
      return next;
    }
    case 'shortRail': {
      if (railShortProblem(state, action.railroad, action.shares)) return state;
      const next = structuredClone(state);
      sellRailShort(next, action.railroad, action.shares, next.news);
      return next;
    }
    case 'lend': {
      if (lendProblem(state, action.request, action.amount)) return state;
      const next = structuredClone(state);
      lend(next, action.request, action.amount, next.news);
      return next;
    }
    case 'coverRail': {
      if (railCoverProblem(state, action.railroad, action.shares)) return state;
      const next = structuredClone(state);
      coverRailShort(next, action.railroad, action.shares, next.news);
      return next;
    }
    case 'startScheme': {
      if (schemeProblem(state, action.kind, action.market, action.asset, action.stake ?? 0)) return state;
      const next = structuredClone(state);
      startScheme(next, action.kind, action.market, action.asset, action.stake ?? 0, next.news);
      return next;
    }
    case 'endScheme': {
      if (!state.schemes?.some((x) => x.id === action.id)) return state;
      const next = structuredClone(state);
      endScheme(next, action.id, next.news);
      return next;
    }
    case 'callCorner': {
      if (cornerProblem(state, action.market, action.asset)) return state;
      const next = structuredClone(state);
      callCorner(next, action.market, action.asset, next.news);
      return next;
    }
    case 'startSqueeze': {
      if (squeezeProblem(state, action.kind, action.railroad, action.freight, action.asset)) return state;
      const next = structuredClone(state);
      startSqueeze(next, action.kind, action.railroad, action.freight, action.asset, next.news);
      return next;
    }
    case 'lockUp': {
      if (lockupProblem(state, action.stake)) return state;
      const next = structuredClone(state);
      startLockup(next, action.stake, next.news);
      return next;
    }
    case 'treasuryMan': {
      if (treasuryManProblem(state)) return state;
      const next = structuredClone(state);
      hireTreasuryMan(next, next.news);
      return next;
    }
    case 'joinSpecPool': {
      if (joinProblem(state, action.spec, action.stake)) return state;
      const next = structuredClone(state);
      joinPool(next, action.spec, action.stake, next.news);
      return next;
    }
    case 'tradeBogus': {
      if (bogusProblem(state, action.id, action.shares, action.side)) return state;
      const next = structuredClone(state);
      tradeBogus(next, action.id, action.shares, action.side, next.news);
      return next;
    }
    case 'coverShortfall': {
      if (coverProblem(state, action)) return state;
      const next = structuredClone(state);
      coverShortfall(next, action, next.news);
      return next;
    }
  }
  return null;
}
