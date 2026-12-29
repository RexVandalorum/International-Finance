import { priced } from '../prices';
import { claimProblem, decideClaim } from '../claims';
import { Rng } from '../../rng';
import { applyPolitics } from '../politics';
import {
  CONGRESS_COST, congressProblem

  ,
} from '../shell';
import { backRace, campaign, CAMPAIGN_TIERS, campaignProblem, raceProblem } from '../elections';
import { federalMove, federalProblem, MOVES } from '../federal';
import { run, runProblem } from '../office';
import { bidForBoss, bidProblem, dropBoss, retainBoss, retainProblem } from '../bosses';
import { grantFavour, grantProblem, refuseFavour } from '../favours';
import { introduceBill, introduceProblem, stateChairman, stateChairmanProblem, stateMove, stateMoveProblem } from '../stateBills';
import { budgetMonthly, BUDGETS, bodies, LOBBY_SPEND_MAX, tierAt, isTarget, LOBBYISTS, placeProject, PRESETS, projectProblem, setPreset, type ProjectOrder } from '../lobbyist';
import { GUARD_TIERS, guardTier, payJudgment, payProblem, quash, quashProblem, refuseJudgment } from '../legal';
import { officialProblem, workOfficial } from '../charters';
import { askRouteBill, routeMove, routeMoveProblem, pressProblem, pressRouteBill, routeClaimProblem } from '../routeBills';
import { askEndorsement, askMove, askMoveProblem, askProblem, aheadProblem, backProblem, backSide, certifyAhead, commissionMove, commissionMoveProblem, cutProblem, endorsement } from '../endorsements';
import { endLease, leaseProblem, signLease } from '../convicts';
import { canManage, type RailGameState, type RailAction } from '../railGame';
import { keepProblem, keepPromise, payMan, payManProblem, promiseMan, promiseProblem } from '../politicalMemory';
import { calm, calmProblem } from '../backlash';
import { moveSuit, moveTrust, proposePool, proposePoolProblem, shieldProblem, suitMoveProblem, takeShield, trustProblem } from '../monopolies';

/** The politics actions: the new state, the old one when refused, or null for an action not of this kind. */
export function politicsStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'worksTrust': {
      if (!['form', 'join', 'leave'].includes(action.move) || trustProblem(state, action.kind, action.move)) return state;
      const next = structuredClone(state);
      moveTrust(next, action.kind, action.move, next.news);
      return next;
    }
    case 'proposePool': {
      if (proposePoolProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      proposePool(next, action.railroad, next.news);
      return next;
    }
    case 'holdingCharter': {
      if (shieldProblem(state)) return state;
      const next = structuredClone(state);
      takeShield(next, next.news);
      return next;
    }
    case 'trustSuit': {
      if (!['counsel', 'settle', 'evidence'].includes(action.move) || suitMoveProblem(state, action.suit, action.move)) return state;
      const next = structuredClone(state);
      moveSuit(next, action.suit, action.move, next.news);
      return next;
    }
    case 'claimRouteBill': {
      if (routeClaimProblem(state, action.bill, action.railroad)) return state;
      const next = structuredClone(state);
      askRouteBill(next, action.bill, action.railroad, next.news);
      return next;
    }
    case 'routeBillMove': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || routeMoveProblem(state, action.bill, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      routeMove(next, action.bill, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'pressRouteBill': {
      if (pressProblem(state, action.bill)) return state;
      const next = structuredClone(state);
      pressRouteBill(next, action.bill, next.news);
      return next;
    }
    case 'askEndorsement': {
      if (askProblem(state, action.railroad, action.state)) return state;
      const next = structuredClone(state);
      askEndorsement(next, action.railroad, action.state, next.news);
      return next;
    }
    case 'endorseMove': case 'commissionMove': {
      const [problem, move] = action.type === 'endorseMove' ? [askMoveProblem, askMove] : [commissionMoveProblem, commissionMove];
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || problem(state, action.railroad, action.state, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      move(next, action.railroad, action.state, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'certifyAhead': {
      if (aheadProblem(state, action.railroad, action.state)) return state;
      const next = structuredClone(state);
      certifyAhead(next, action.railroad, action.state, next.news);
      return next;
    }
    case 'endorseCut': {
      if (cutProblem(state, action.railroad, action.state, action.cut)) return state;
      const next = structuredClone(state);
      endorsement(next, action.railroad, action.state)!.cut = action.cut;
      return next;
    }
    case 'backSide': {
      if ((action.side !== 'republicans' && action.side !== 'redeemers') || backProblem(state, action.state)) return state;
      const next = structuredClone(state);
      backSide(next, action.state, action.side, next.news);
      return next;
    }
    case 'leaseConvicts': {
      if (leaseProblem(state, action.state, action.men, action.keep)) return state;
      const next = structuredClone(state);
      signLease(next, action.state, action.men, action.keep, next.news);
      return next;
    }
    case 'endConvicts': {
      if (!state.convicts?.[action.state]) return state;
      const next = structuredClone(state);
      endLease(next, action.state, next.news);
      return next;
    }
    case 'startProject': {
      const p = state.projects.find((q) => q.id === action.project);
      if (!p?.held || !canManage(state, p.railroad)) return state;
      const next = structuredClone(state);
      delete next.projects.find((q) => q.id === action.project)!.held;
      return next;
    }
    case 'workOfficial': {
      if (officialProblem(state, action.project, action.official, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      workOfficial(next, action.project, action.official, action.move, next.news, rng);
      next.rngState = rng.state;
      return next;
    }
    case 'quashWarrant': {
      if (quashProblem(state, action.state)) return state;
      const next = structuredClone(state);
      quash(next, action.state, next.news);
      return next;
    }
    case 'campaign': {
      if (!(CAMPAIGN_TIERS as readonly number[]).includes(action.share) || campaignProblem(state, action.legislature, action.share)) return state;
      const next = structuredClone(state);
      campaign(next, action.legislature, action.share, next.news);
      return next;
    }
    case 'payJudgment': {
      if (payProblem(state, action.index, !!action.sell)) return state;
      const next = structuredClone(state);
      payJudgment(next, action.index, !!action.sell, next.news);
      return next;
    }
    case 'refuseJudgment': {
      const j = state.legal?.judgments?.[action.index];
      if (!j || j.contempt) return state;
      const next = structuredClone(state);
      refuseJudgment(next, action.index, next.news);
      return next;
    }
    case 'hireGuards': {
      const tier = action.tier && GUARD_TIERS[action.tier] ? action.tier : undefined;
      if (!!state.legal?.guards === action.on && (!action.on || !tier || guardTier(state) === tier)) return state;
      const next = structuredClone(state);
      const l = (next.legal ??= { suits: [], warrants: [] });
      l.guards = action.on;
      if (action.on && tier) l.guardTier = tier;
      return next;
    }
    case 'lobbyBudget': {
      if (!(action.tier in BUDGETS) || !state.lobbyHire || budgetMonthly(state) === BUDGETS[action.tier].monthly) return state;
      const { lobbySpend: _, ...rest } = state;
      return { ...rest, lobbyBudget: action.tier };
    }
    case 'lobbySpend': {
      if (!state.lobbyHire || !Number.isFinite(action.amount)) return state;
      const amount = Math.max(0, Math.min(priced(state, LOBBY_SPEND_MAX), Math.round(action.amount)));
      if (budgetMonthly(state) === amount) return state;
      return { ...state, lobbySpend: amount, lobbyBudget: tierAt(amount, state.priceDrift ?? 1) };
    }
    case 'lobbyPreset': {
      if (!(action.preset in PRESETS) || (state.lobbyPresets ?? []).includes(action.preset) === action.on) return state;
      const next = structuredClone(state);
      setPreset(next, action.preset, action.on);
      return next;
    }
    case 'lobbyTarget': {
      if (!bodies().includes(action.body) || isTarget(state, action.body) === action.on) return state;
      return { ...state, lobbyManual: { ...state.lobbyManual, [action.body]: action.on } };
    }
    case 'lobbyOrder': {
      const o: ProjectOrder = { kind: action.kind, state: action.state, ...(action.project ? { project: action.project } : {}), ...(action.bill ? { bill: action.bill } : {}), ...(action.side ? { side: action.side } : {}) };
      if (projectProblem(state, o)) return state;
      const next = structuredClone(state);
      placeProject(next, o);
      return next;
    }
    case 'hireLobbyist': {
      if (action.id !== null && !(action.id in LOBBYISTS)) return state;
      if (action.id === (state.lobbyHire ?? null)) return state;
      const next = structuredClone(state);
      if (action.id) {
        const fresh = !next.lobbyHire;
        next.lobbyHire = action.id;
        if (fresh && !next.lobbyPresets && !next.lobbyManual) next.lobbyPresets = ['chartered', 'pending'];
        next.lobbyBudget ??= 'modest';
      } else {
        delete next.lobbyHire;
        next.lobbyBudget = 'none';
        delete next.lobbySpend;
      }
      return next;
    }
    case 'buyLegislature': {
      const next = structuredClone(state);
      if (!applyPolitics(next, 'buy', action.legislature)) return state;
      return next;
    }
    case 'federal': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || federalProblem(state, action.bill, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      federalMove(next, action.bill, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'stateBill': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || stateMoveProblem(state, action.body, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      stateMove(next, action.body, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'seeChairman': {
      if ((action.side !== 1 && action.side !== -1) || stateChairmanProblem(state, action.body)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      stateChairman(next, action.body, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'seeMan': {
      const { body, id, move } = action;
      const why = move === 'pay' ? payManProblem(state, body, id) : move === 'promise' ? promiseProblem(state, body, id) : move === 'keep' ? keepProblem(state, body, id) : 'No such move.';
      if (why) return state;
      const next = structuredClone(state);
      if (move === 'pay') {
        const rng = new Rng(next.rngState);
        payMan(next, body, id, rng, next.news);
        next.rngState = rng.state;
      } else if (move === 'promise') promiseMan(next, body, id, next.news);
      else keepPromise(next, body, id, next.news);
      return next;
    }
    case 'calm': {
      if (calmProblem(state, action.body, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      calm(next, action.body, action.move, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'runForOffice': {
      if (runProblem(state, action.kind, action.body)) return state;
      const next = structuredClone(state);
      run(next, action.kind, action.body, next.news);
      return next;
    }
    case 'boss': {
      if (action.retain ? retainProblem(state, action.id) : !state.bosses?.mine[action.id]) return state;
      const next = structuredClone(state);
      if (action.retain) retainBoss(next, action.id, next.news);
      else dropBoss(next, action.id, next.news);
      return next;
    }
    case 'bossBid': {
      if (bidProblem(state, action.id, action.tier)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      bidForBoss(next, action.id, action.tier, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'backRace': {
      if (raceProblem(state, action.index)) return state;
      const next = structuredClone(state);
      backRace(next, action.index, next.news);
      return next;
    }
    case 'favour': {
      if (!state.favours?.asks.some((a) => a.id === action.id) || (action.grant && grantProblem(state, action.id))) return state;
      const next = structuredClone(state);
      if (action.grant) {
        const rng = new Rng(next.rngState);
        grantFavour(next, action.id, rng, next.news);
        next.rngState = rng.state;
      } else refuseFavour(next, action.id);
      return next;
    }
    case 'introduceBill': {
      if (introduceProblem(state, action.body, action.bill, action.repeal, action.railroad)) return state;
      const next = structuredClone(state);
      introduceBill(next, action.body, action.bill, action.repeal, next.news, action.railroad);
      return next;
    }
    case 'shellCongress': {
      if (congressProblem(state)) return state;
      const next = structuredClone(state);
      next.cash -= priced(state, CONGRESS_COST);
      next.shell!.congress = true;
      return next;
    }
    case 'decideClaim': {
      if (claimProblem(state, action.id, action.choice)) return state;
      const next = structuredClone(state);
      decideClaim(next, action.id, action.choice, next.news);
      return next;
    }
  }
  return null;
}
