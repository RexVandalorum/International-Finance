import { electricFounding, orderWires } from '../electricRoads';
import { trackPrice } from '../railPrice';
import { terminalProblem, withTerminal } from '../terminals';
import { MAX_RESERVE, reservedShares } from '../treasuryStock';
import { answerOffer, offerProblem } from '../baronMergers';
import { buildCostTrait } from '../traits';
import {

  PLAYER,
} from '../control';
import {
  buildPace, CHARTER_COST, DEFAULT_SPEC, specProblem, CHARTER_MONTHS,
  survey,
  surveyProblem, surveySpur, spurProblem, payMix,
} from '../building';
import { CONGRESS, LEGISLATURES, TARIFF_FACTOR } from '../politics';
import {
  constructionFactor
  ,
} from '../executives';
import {
  shellActive

  ,
} from '../shell';
import { setStayOut } from '../consolidation';
import { rightOfWayFactor } from '../lobbying';
import { askConsent, consentPending } from '../stateBills';
import { chartersNeeded } from '../charters';
import { absorb, mergerProblem, mixOf } from '../merger';
import { coin } from '../money';
import { newRoadGauge } from '../gaugeDay';
import {
  newTech
  ,
} from '../technology';
import { generalProblem } from '../boom';
import { worksLeft } from '../idleActs';
import { keptForState } from '../wantedLines';
import { canManage, worldOf, routeProblem, railStep, PAR, foundingProblem, getRailScenario, shortName, MONTH_NAMES, subscriptionProceeds, YEARLY_RATE_DRIFT, recordDeal, type RailGameState, type RailAction } from '../railGame';

/** The building actions: the new state, the old one when refused, or null for an action not of this kind. */
export function buildingStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'charter': {
      if (!canManage(state, action.railroad)) return state;
      const { network } = worldOf(state);
      const rr = network.railroads.get(action.railroad)!;
      if (surveyProblem(network, rr, state.projects, action.from, action.to, state.year) || keptForState(state, action.railroad, action.from, action.to)) return state;
      const spec = withTerminal(network, action.railroad, [action.from, action.to], { ...DEFAULT_SPEC, ...action.spec });
      if (specProblem(spec, state.year) || terminalProblem(state, network, action.railroad, [action.from, action.to], spec)) return state;
      if (spec.contractor === 'shell' && !shellActive(state)) return state;
      if (generalProblem(state, action.railroad, spec)) return state;
      if (payMix(spec).stock > 0 && state.companies[action.railroad]!.shares === 0) return state;
      const s0 = survey(network, action.from, action.to, spec, state.year, trackPrice(state, 'line', [action.from, action.to]))!;
      const ends = [action.from, action.to].map((c) => network.cities.get(c)?.state ?? '');
      const s = { ...s0, cost: Math.round((s0.cost * constructionFactor(state.companies[action.railroad]!) * buildCostTrait(state) * rightOfWayFactor(state, ends) * worksLeft(state, action.railroad, action.from, action.to) * TARIFF_FACTOR[state.tariff ?? 'war']) / 1000) * 1000 };
      const next = structuredClone(state);
      const states = chartersNeeded(state, action.railroad, action.from, action.to);
      next.companies[action.railroad]!.treasury -= CHARTER_COST * states.length;
      next.projects.push({
        id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: action.from, to: action.to, miles: s.miles, cost: s.cost, spent: 0,
        ...(s.months > Math.ceil(s.miles / buildPace(spec)) ? { months: s.months } : {}),
        stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, spec, ...(states.length ? { states } : {}), ...(action.hold ? { held: true } : {}),
      });
      return next;
    }
    case 'charterSpur': {
      if (!canManage(state, action.railroad)) return state;
      const { network } = worldOf(state);
      const rr = network.railroads.get(action.railroad)!;
      if (spurProblem(network, rr, state.projects, action.to, state.year)) return state;
      const spec = withTerminal(network, action.railroad, [action.to], { ...DEFAULT_SPEC, ...action.spec });
      if (specProblem(spec, state.year) || terminalProblem(state, network, action.railroad, [action.to], spec)) return state;
      if (spec.contractor === 'shell' && !shellActive(state)) return state;
      if (generalProblem(state, action.railroad, spec)) return state;
      if (payMix(spec).stock > 0 && state.companies[action.railroad]!.shares === 0) return state;
      const s0 = surveySpur(network, rr, action.to, spec, state.year, trackPrice(state, 'line', [action.to]))!;
      const ends = [s0.from, action.to].map((c) => network.cities.get(c)?.state ?? '');
      const s = { ...s0, cost: Math.round((s0.cost * constructionFactor(state.companies[action.railroad]!) * buildCostTrait(state) * rightOfWayFactor(state, ends) * TARIFF_FACTOR[state.tariff ?? 'war']) / 1000) * 1000 };
      const next = structuredClone(state);
      const states = chartersNeeded(state, action.railroad, s0.from, action.to);
      next.companies[action.railroad]!.treasury -= CHARTER_COST * states.length;
      next.projects.push({
        id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: s0.from, to: action.to, miles: s.miles, cost: s.cost, spent: 0,
        ...(s.months > Math.ceil(s.miles / buildPace(spec)) ? { months: s.months } : {}),
        stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, spec, junction: s0.junction,
        ...(states.length ? { states } : {}), ...(action.hold ? { held: true } : {}),
      });
      return next;
    }
    case 'charterRoute': {
      if (routeProblem(state, action.railroad, action.stops)) return state;
      let next = state;
      const paid = new Set<string>();
      for (let k = 1; k < action.stops.length; k++) {
        const from = action.stops[k - 1]!;
        const to = action.stops[k]!;
        const states = chartersNeeded(next, action.railroad, from, to);
        const after = railStep(next, { type: 'charter', railroad: action.railroad, from, to, spec: action.spec, hold: action.hold });
        if (after === next) return state;
        // A legislature charters the whole line once, however many legs cross its state.
        const again = states.filter((st) => paid.has(st)).length;
        for (const st of states) paid.add(st);
        if (again > 0) after.companies[action.railroad]!.treasury += CHARTER_COST * again;
        next = after;
      }
      return next;
    }
    case 'absorb': {
      if (mergerProblem(state, action.buyer, action.target, action.payment) || consentPending(state, action.target) || consentPending(state, action.buyer)) return state;
      const next = structuredClone(state);
      if (!askConsent(next, action.buyer, action.target, mixOf(action.payment), action.name, next.news)) absorb(next, action.buyer, action.target, action.payment, next.news, action.name);
      return next;
    }
    case 'stayOut': {
      const next = structuredClone(state);
      return setStayOut(next, action.consolidation, action.railroad, action.out) ? next : state;
    }
    case 'answerMergerOffer': {
      if (offerProblem(state, action.id)) return state;
      const next = structuredClone(state);
      answerOffer(next, action.id, action.accept, next.news);
      return next;
    }
    case 'found': {
      const capital = Math.floor(action.capital / PAR) * PAR;
      const offered = Math.max(0, Math.floor(action.publicShares ?? 0));
      if (foundingProblem(state, action.name, capital, offered)) return state;
      const reserve = action.reserve ?? 0;
      if (!(reserve >= 0 && reserve <= MAX_RESERVE)) return state;
      if ((action.electric || action.wide) && (!action.electric || electricFounding(state, !!action.wide))) return state;
      const next = structuredClone(state);
      const id = `own-${next.nextId++}`;
      const name = action.name.trim().slice(0, 48);
      const base = getRailScenario(state.scenarioId);
      next.founded.push({
        id, name, short: shortName(name), gauge: action.wide ? 'broad' : newRoadGauge(state), chartered: state.year, control: 'Founded by you', stock: capital, bonds: 0,
        insiders: 0, condition: 1, segments: [], blurb: `A company you chartered in ${MONTH_NAMES[state.month - 1]} ${state.year}, with ${coin(capital)} of your own money.`,
      });
      const mine = capital / PAR;
      const shares = mine + offered;
      const raised = subscriptionProceeds(state, offered);
      next.cash -= capital;
      next.holdings[id] = mine;
      // Your own subscription is a purchase at par, so the Holdings show the gain on it.
      const paid = { side: 'buy' as const, id, qty: mine, amount: capital };
      next.companies[id] = {
        shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [],
        rateIndex: Math.pow(YEARLY_RATE_DRIFT, state.year - base.startYear), topFlows: [],
        controller: PLAYER, stakes: {}, condition: 1, maintenance: 'normal', payout: 0, meetingMonth: state.month,
        challenge: false, canvassed: false, treasury: capital + raised, bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0, founded: true, charteredAt: state.year * 12 + state.month - 1, floated: state.market,
        tech: newTech(state.year),
      };
      next.founded.at(-1)!.stock = shares * PAR;
      if (mine > 0) recordDeal(next, paid);
      const reserved = reservedShares(shares, reserve);
      if (reserved > 0) next.companies[id]!.treasuryStock = reserved;
      if (action.home && LEGISLATURES[action.home] && action.home !== CONGRESS) (next.charters ??= {})[id] = [action.home];
      next.news.push({ kind: 'building', text: `You charter the ${name}${action.home ? ` in ${action.home}` : ''} with ${coin(capital)} of your own money${offered ? `, and the public subscribes for ${offered.toLocaleString('en-US')} shares, bringing in ${coin(raised)}` : ''}.${reserved ? ` A further ${reserved.toLocaleString('en-US')} shares are authorized and held back in the treasury, to be sold when the road needs money.` : ''}${action.route ? '' : ' It has no track yet, so apply for a charter for its first line.'}` });
      // Its papers say what it is before anyone hears where it is going.
      if (action.electric) orderWires(next, id, next.news);
      let done = next;
      // The line first: bankers lend on a line under construction.
      if (action.route) {
        const r = action.route;
        const extra = { ...(r.spec ? { spec: r.spec } : {}), ...(r.hold ? { hold: true } : {}) };
        done = r.via?.length
          ? railStep(done, { type: 'charterRoute', railroad: id, stops: [r.from, ...r.via, r.to], ...extra })
          : railStep(done, { type: 'charter', railroad: id, from: r.from, to: r.to, ...extra });
      }
      if (action.bonds && action.bonds.amount > 0) done = railStep(done, { type: 'issueBonds', railroad: id, amount: action.bonds.amount, bank: action.bonds.bank });
      return done;
    }
  }
  return null;
}
