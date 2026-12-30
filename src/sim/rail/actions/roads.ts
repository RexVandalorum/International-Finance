import { aidProblem, askAid } from '../japan';
import { poolBroken, settled } from '../grudges';
import { askBranch, branchProblem } from '../branchLines';
import { buildSite, openOpera, operaProblem, orderWires, siteProblem, SITES, wiresProblem } from '../electricRoads';
import { gaugeMoveProblem, moveGauge } from '../gaugeBill';
import { answerRice, riceProblem } from '../riceRiots';
import { answerBank, bankProblem } from '../bankPanic';
import { addBuses, busProblem } from '../buses';
import { HOUSE_MOVES, houseProblem as familyProblem, moveHouse } from '../familyHouse';
import { answerQuake, quakeProblem } from '../kantoQuake';
import { answerRaids, raidProblem } from '../airRaids';
import { answerLetter, answerTaking, letterProblem, takingProblem } from '../warOrders';
import { orderTerminus, terminusProblem } from '../london';
import { makePlea, movePurchase, pleaProblem, purchaseMoveProblem } from '../japanPurchase';
import { subscribeProblem, subscribeWar } from '../warLoans';
import { askLeave, leaveProblem } from '../wantedLines';
import { MOVES } from '../federal';
import { Rng } from '../../rng';
import { answerInquiry, inquiryProblem } from '../boom';
import { answerSale, saleProblem } from '../theSale';
import { abroadProblem, allotmentProblem, answerConcession, askAllotment, concessionProblem, tradeAbroad } from '../abroad';
import { houseProblem, setHouse } from '../greatBanks';
import { buildLight, lightProblem, sellLight } from '../lightRailways';
import { answerCartel, cartelProblem } from '../syndicate';
import { BRIEFS, railBoardHire } from '../boardHire';
import {
  canTakeControl, controllerName,
  PLAYER,
} from '../control';
import {
  DEFAULT_SPEC,

  SHELL_MARKUPS, payMix, termsFactor, type BuildSpec,
} from '../building';
import { laborPolicyProblem, setLaborPolicy } from '../labor';
import { enroll, strike, type Association } from '../association';
import { rateCap } from '../politics';
import {
  candidates, leverValueOk, refreshSelf, setLeverValue, takePost, takePostProblem, POST_LABEL, POST_LEVERS, POSTS, SEVERANCE
  ,
} from '../executives';
import {
  shellActive

  ,
} from '../shell';
import { orderWork, shareStation, stationShareProblem, workProblem } from '../works';
import { askFor, deferAsk, fundAsk } from '../worksOfficer';
import { orderRegauge, regaugeProblem } from '../gauge';
import { takeLine, takeLineProblem } from '../contractLines';
import { fundLloyds, fundLloydsProblem, lloydsProblem, lloydsOut, redeemLloyds, redeemLloydsProblem, sellLloyds } from '../financeHouses';
import { answerGuarantee, guaranteeProblem } from '../barings';
import { answerMen, menProblem } from '../railwaymen';
import { actsProblem, buyActs, busesProblem, buyBuses, electricProblem, electrify } from '../tubes';
import { tunnelProblem, voteTunnel } from '../tunnel';
import { brakeProblem, fitBrakes } from '../brakes';
import { answerCase, askRise, askThrough, caseProblem, proofProblem, reviseRates, revisionOpen, throughProblem } from '../commission';
import { dockProblem, orderDock } from '../docks';
import { greatProblem, takeGreat } from '../greatWorks';
import { betProblem, placeBet, raceProblem, setRace } from '../raceNorth';
import { answerCall, callProblem } from '../shareCalls';
import { moveTreaty, signTreaty, treatyMoveProblem, treatyProblem } from '../treaties';
import { answerAsk, askAnswerProblem, clearingProblem, endPower, endPowerProblem, joinClearing, powerProblem, seekPower } from '../runningPowers';
import { actProblem, moveAct } from '../idleActs';
import { answerCommittee, askCommittee, askProblem, committeeProblem } from '../committees';
import { coalRateProblem, haulsAtPfennig, setCoalRate } from '../coalRate';
import { askCrown, crownAskProblem } from '../crownStock';
import { setWarOrder, warOrderProblem } from '../germanWars';
import { bridgeAskFor, crossingProblem, deferCrossing, orderCrossing } from '../bridges';
import { coin } from '../money';
import { survey as surveyTown } from '../resources';
import { worldOf, canManage, RATE_RANGE, noteOverrule, stopProblem, stopOptions, divisionOf, contractTermsOf, upgradeProblem, upgradeQuote, standardRate, type RailGameState, type RailAction } from '../railGame';

/** The roads actions: the new state, the old one when refused, or null for an action not of this kind. */
export function roadsStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'takeControl': {
      if (!canTakeControl(state, action.railroad)) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      const { scenario } = worldOf(state);
      const rr = scenario.railroads.find((r) => r.id === action.railroad)!;
      next.news.push({ pop: 'won', kind: 'control', text: `With a majority of the shares you call a special meeting of the ${rr.name} and take the chair from ${controllerName(scenario, c.controller)}.` });
      c.controller = PLAYER;
      c.challenge = false;
      c.canvassed = false;
      return next;
    }
    case 'setRates':
    case 'setMaintenance':
    case 'setPayout': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.type === 'setRates') nc.rateIndex = Math.min(RATE_RANGE.max, rateCap(state, action.railroad), Math.max(RATE_RANGE.min, action.index));
      if (action.type === 'setMaintenance') nc.maintenance = action.policy;
      if (action.type === 'setPayout') nc.payout = Math.min(1, Math.max(0, action.payout));
      noteOverrule(next, action.railroad, action.type === 'setRates' ? 'rates' : action.type === 'setMaintenance' ? 'maintenance' : 'payout');
      return next;
    }
    case 'setLever': {
      if (!canManage(state, action.railroad) || !leverValueOk(action.lever, action.value)) return state;
      // No one tells a hired president how much to spend on business.
      const pres = state.companies[action.railroad]!.execs?.president;
      if (action.lever === 'business' && pres && !pres.self) return state;
      const next = structuredClone(state);
      setLeverValue(next, action.railroad, action.lever, action.value);
      noteOverrule(next, action.railroad, action.lever);
      return next;
    }
    case 'setLabor': {
      if (!canManage(state, action.railroad) || laborPolicyProblem(state, action.railroad, action.policy)) return state;
      const next = structuredClone(state);
      setLaborPolicy(next.companies[action.railroad]!, action.policy);
      return next;
    }
    case 'setStock':
    case 'setSafety': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.type === 'setStock') nc.stock = action.stock;
      else nc.safety = action.safety;
      noteOverrule(next, action.railroad, action.type === 'setStock' ? 'stock' : 'safety');
      return next;
    }
    case 'hire': {
      if (!canManage(state, action.railroad) || !POSTS.includes(action.post)) return state;
      const e = candidates(state, action.railroad, action.post)[action.candidate];
      if (!e || state.companies[action.railroad]!.execs?.[action.post]) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      nc.execs = { ...nc.execs, [action.post]: e };
      nc.overrides = (nc.overrides ?? []).filter((l) => !POST_LEVERS[action.post].includes(l));
      next.news.push({ kind: 'control', text: `${e.name} takes office as ${POST_LABEL[action.post].toLowerCase()} of the ${worldOf(state).network.railroads.get(action.railroad)!.short}, at ${coin(e.salary)} a year.` });
      return next;
    }
    case 'fire': {
      const e = state.companies[action.railroad]?.execs?.[action.post];
      if (!e || !canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (!e.self) nc.treasury -= e.salary * SEVERANCE;
      delete nc.execs![action.post];
      nc.overrides = (nc.overrides ?? []).filter((l) => !POST_LEVERS[action.post].includes(l));
      if (e.self) refreshSelf(next);
      return next;
    }
    case 'boardHire': {
      if (!canManage(state, action.railroad) || !BRIEFS.includes(action.brief)) return state;
      const next = structuredClone(state);
      const short = worldOf(state).network.railroads.get(action.railroad)?.short ?? action.railroad;
      return railBoardHire(next, action.railroad, short, action.brief, next.news) ? next : state;
    }
    case 'takePost': {
      if (takePostProblem(state, action.railroad, action.post)) return state;
      const next = structuredClone(state);
      takePost(next, action.railroad, action.post);
      next.news.push({ kind: 'control', text: `You name yourself ${POST_LABEL[action.post].toLowerCase()} of the ${worldOf(state).network.railroads.get(action.railroad)!.short}.` });
      return next;
    }
    case 'handBack': {
      const c = state.companies[action.railroad];
      if (!c || !canManage(state, action.railroad) || !(c.overrides ?? []).includes(action.lever)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      nc.overrides = nc.overrides!.filter((l) => l !== action.lever);
      return next;
    }
    case 'addStop': {
      if (!canManage(state, action.railroad) || stopProblem(state, action.railroad, action.from, action.to, action.village)) return state;
      const option = stopOptions(state, action.railroad, action.from, action.to).find((o) => o.town.name === action.village)!;
      const seg = divisionOf(state, action.railroad, action.from, action.to)!;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const next = structuredClone(state);
      const cost = Math.round((option.cost * termsFactor(terms)) / 1000) * 1000;
      const spec: BuildSpec = { ...DEFAULT_SPEC, contractor: terms.contractor, ...(terms.markup ? { markup: terms.markup } : {}), ...(terms.mix ? { mix: terms.mix } : {}) };
      next.projects.push({ id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: seg.from, to: seg.to, miles: option.feeder, cost, spent: 0, stage: 'building', monthsLeft: 0, spec, upgrade: 'stop', stop: action.village, months: option.months });
      return next;
    }
    case 'upgrade': {
      if (action.kind === 'stop') return state;
      if (!canManage(state, action.railroad) || upgradeProblem(state, action.railroad, action.from, action.to, action.kind)) return state;
      const next = structuredClone(state);
      const seg = worldOf(state).network.railroads.get(action.railroad)!.segments.find((s) => (s.from === action.from && s.to === action.to) || (s.from === action.to && s.to === action.from))!;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const cost = Math.round((upgradeQuote(state, action.railroad, action.from, action.to, action.kind) * termsFactor(terms)) / 1000) * 1000;
      const spec: BuildSpec = { ...DEFAULT_SPEC, double: action.kind === 'double', contractor: terms.contractor, ...(terms.markup ? { markup: terms.markup } : {}), ...(terms.mix ? { mix: terms.mix } : {}) };
      next.projects.push({ id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: seg.from, to: seg.to, miles: seg.miles, cost, spent: 0, stage: 'building', monthsLeft: 0, spec, upgrade: action.kind });
      return next;
    }
    case 'askAid': {
      if (aidProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      askAid(next, action.railroad, next.news);
      return next;
    }
    case 'askLeave': {
      if (leaveProblem(state, action.railroad, action.line)) return state;
      const next = structuredClone(state);
      askLeave(next, action.railroad, action.line, next.news);
      return next;
    }
    case 'warLoan': {
      if (subscribeProblem(state, action.face)) return state;
      const next = structuredClone(state);
      subscribeWar(next, action.face, next.news);
      return next;
    }
    case 'purchasePlea': {
      if ((action.plea !== 'local' && action.plea !== 'more') || pleaProblem(state, action.railroad, action.plea)) return state;
      const next = structuredClone(state);
      makePlea(next, action.railroad, action.plea, next.news);
      return next;
    }
    case 'purchaseBill': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || purchaseMoveProblem(state, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      movePurchase(next, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'electrify': {
      if (wiresProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      orderWires(next, action.railroad, next.news);
      return next;
    }
    case 'lineSite': {
      if (!(action.kind in SITES) || typeof action.city !== 'string' || siteProblem(state, action.railroad, action.kind, action.city)) return state;
      const next = structuredClone(state);
      buildSite(next, action.railroad, action.kind, action.city, next.news);
      return next;
    }
    case 'opera': {
      if (operaProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      openOpera(next, action.railroad, next.news);
      return next;
    }
    case 'allotment': {
      if ((action.how !== 'name' && action.how !== 'friend') || allotmentProblem(state, action.how)) return state;
      const next = structuredClone(state);
      askAllotment(next, action.how, next.news);
      return next;
    }
    case 'gaugeBill': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || gaugeMoveProblem(state, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      moveGauge(next, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'askBranch': {
      if (typeof action.line !== 'string' || branchProblem(state, action.line)) return state;
      const next = structuredClone(state);
      askBranch(next, action.line, next.news);
      return next;
    }
    case 'riceRiot': {
      if (riceProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerRice(next, action.answer, next.news);
      return next;
    }
    case 'quakeAnswer': {
      if (quakeProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerQuake(next, action.answer, next.news);
      return next;
    }
    case 'bankAnswer': {
      if (bankProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerBank(next, action.answer, next.news);
      return next;
    }
    case 'busLine': {
      if (busProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      addBuses(next, action.railroad, next.news);
      return next;
    }
    case 'warLetter': {
      if (letterProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerLetter(next, action.answer, next.news);
      return next;
    }
    case 'warTaking': {
      if (takingProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerTaking(next, action.answer, next.news);
      return next;
    }
    case 'raidAnswer': {
      if (raidProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerRaids(next, action.answer, next.news);
      return next;
    }
    case 'familyHouse': {
      if (!HOUSE_MOVES.includes(action.move) || familyProblem(state, action.move)) return state;
      const next = structuredClone(state);
      moveHouse(next, action.move, next.news);
      return next;
    }
    case 'askCrown': {
      if (!['guarantee', 'shares', 'management'].includes(action.ask) || crownAskProblem(state, action.railroad, action.ask)) return state;
      const next = structuredClone(state);
      askCrown(next, action.railroad, action.ask, next.news);
      return next;
    }
    case 'lasker': {
      if ((action.answer !== 'settle' && action.answer !== 'stand') || inquiryProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerInquiry(next, action.answer, next.news);
      return next;
    }
    case 'answerCall': {
      if ((action.answer !== 'pay' && action.answer !== 'forfeit') || callProblem(state, action.railroad, action.answer)) return state;
      const next = structuredClone(state);
      answerCall(next, action.railroad, action.answer, next.news);
      return next;
    }
    case 'takeLine': {
      if (takeLineProblem(state, action.key)) return state;
      const next = structuredClone(state);
      takeLine(next, action.key, next.news);
      return next;
    }
    case 'terminus': {
      if (terminusProblem(state, action.railroad, action.stop)) return state;
      const next = structuredClone(state);
      orderTerminus(next, action.railroad, action.stop, next.news);
      return next;
    }
    case 'rateCase': {
      if ((action.answer !== 'settle' && action.answer !== 'fight') || caseProblem(state, action.id, action.answer)) return state;
      const next = structuredClone(state);
      answerCase(next, action.id, action.answer, next.news);
      return next;
    }
    case 'throughRates': {
      if (throughProblem(state, action.railroad, action.other)) return state;
      const next = structuredClone(state);
      askThrough(next, action.railroad, action.other, next.news);
      return next;
    }
    case 'reviseRates': {
      if (!revisionOpen(state, action.railroad)) return state;
      const next = structuredClone(state);
      reviseRates(next, action.railroad, action.raise === true, next.news);
      return next;
    }
    case 'proveRates': {
      if (proofProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      askRise(next, action.railroad, next.news);
      return next;
    }
    case 'fitBrakes': {
      const debentures = action.debentures === true;
      if (brakeProblem(state, action.railroad, debentures)) return state;
      const next = structuredClone(state);
      fitBrakes(next, action.railroad, debentures, next.news);
      return next;
    }
    case 'greatWork': {
      if (greatProblem(state, action.railroad, action.work, action.plan)) return state;
      const next = structuredClone(state);
      takeGreat(next, action.railroad, action.work, action.plan, next.news);
      return next;
    }
    case 'raceMove': {
      if (!['race', 'keep', 'terms'].includes(action.move) || raceProblem(state, action.railroad, action.move)) return state;
      const next = structuredClone(state);
      setRace(next, action.railroad, action.move, next.news);
      return next;
    }
    case 'raceBet': {
      if (betProblem(state, action.sum)) return state;
      const next = structuredClone(state);
      placeBet(next, action.side, action.sum);
      return next;
    }
    case 'coalDock': {
      if (dockProblem(state, action.railroad, action.port, action.room)) return state;
      const next = structuredClone(state);
      orderDock(next, action.railroad, action.port, action.room, next.news);
      return next;
    }
    case 'guarantee': {
      if (guaranteeProblem(state, action.sum)) return state;
      const next = structuredClone(state);
      answerGuarantee(next, action.sum, next.news);
      return next;
    }
    case 'electrifyLondon': {
      const borrow = action.borrow === true;
      if (electricProblem(state, action.railroad, borrow)) return state;
      const next = structuredClone(state);
      electrify(next, action.railroad, borrow, next.news);
      return next;
    }
    case 'tubeActs': {
      if (actsProblem(state)) return state;
      const next = structuredClone(state);
      buyActs(next, next.news);
      return next;
    }
    case 'buyBuses': {
      if (busesProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      buyBuses(next, action.railroad, next.news);
      return next;
    }
    case 'railwaymen': {
      if (menProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerMen(next, action.answer, next.news);
      return next;
    }
    case 'tunnelBill': {
      if (tunnelProblem(state, action.canvass)) return state;
      const next = structuredClone(state);
      voteTunnel(next, action.canvass, next.news);
      return next;
    }
    case 'lloyds': {
      const why = action.move === 'sell' ? lloydsProblem(state, action.railroad, action.amount ?? 0) : action.move === 'fund' ? fundLloydsProblem(state, action.railroad) : redeemLloydsProblem(state, action.railroad);
      if (why) return state;
      const next = structuredClone(state);
      if (action.move === 'sell') sellLloyds(next, action.railroad, Math.round(action.amount!), next.news);
      else if (action.move === 'fund') fundLloyds(next, action.railroad, next.news);
      else redeemLloyds(next, action.railroad, lloydsOut(next, action.railroad));
      return next;
    }
    case 'idleAct': {
      if ((action.move !== 'buy' && action.move !== 'abandon') || actProblem(state, action.railroad, action.key, action.move)) return state;
      const next = structuredClone(state);
      moveAct(next, action.railroad, action.key, action.move, next.news);
      return next;
    }
    case 'treaty': {
      if (!['join', 'refuse', 'notice', 'break', 'arbitrate'].includes(action.move) || treatyMoveProblem(state, action.railroad, action.treaty, action.move)) return state;
      const next = structuredClone(state);
      moveTreaty(next, action.railroad, action.treaty, action.move, next.news);
      return next;
    }
    case 'signTreaty': {
      if (treatyProblem(state, action.railroad, action.other, action.share, action.years, action.shut)) return state;
      const next = structuredClone(state);
      signTreaty(next, action.railroad, action.other, action.share, action.years, action.shut, next.news);
      return next;
    }
    case 'seekPower': {
      if ((action.how !== 'agree' && action.how !== 'act') || powerProblem(state, action.railroad, action.over, action.from, action.to, action.how)) return state;
      const next = structuredClone(state);
      seekPower(next, action.railroad, action.over, action.from, action.to, action.how, next.news);
      return next;
    }
    case 'endPower': {
      if (endPowerProblem(state, action.id)) return state;
      const next = structuredClone(state);
      endPower(next, action.id, next.news);
      return next;
    }
    case 'answerPower': {
      if (askAnswerProblem(state, action.id)) return state;
      const next = structuredClone(state);
      answerAsk(next, action.id, action.yes === true, next.news);
      return next;
    }
    case 'clearing': {
      if (clearingProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      joinClearing(next, action.railroad, next.news);
      return next;
    }
    case 'committee': {
      if (!['repay', 'stand', 'ask'].includes(action.answer)) return state;
      if (action.answer === 'ask' ? askProblem(state, action.railroad) : committeeProblem(state, action.railroad, action.answer)) return state;
      const next = structuredClone(state);
      if (action.answer === 'ask') askCommittee(next, action.railroad, next.news);
      else answerCommittee(next, action.railroad, action.answer, next.news);
      return next;
    }
    case 'answerSale': {
      if (!['take', 'refuse', 'more'].includes(action.answer) || saleProblem(state, action.railroad, action.answer)) return state;
      const next = structuredClone(state);
      answerSale(next, action.railroad, action.answer, next.news);
      return next;
    }
    case 'houseBank': {
      if (houseProblem(state, action.railroad, action.bank)) return state;
      const next = structuredClone(state);
      setHouse(next, action.railroad, action.bank, next.news);
      return next;
    }
    case 'cartel': {
      if (!['join', 'leave', 'more'].includes(action.answer) || cartelProblem(state, action.id, action.answer)) return state;
      const next = structuredClone(state);
      answerCartel(next, action.id, action.answer, next.news);
      return next;
    }
    case 'buildLight': {
      if (typeof action.miles !== 'number' || typeof action.gauge !== 'string' || lightProblem(state, action.city, action.miles, action.gauge)) return state;
      const next = structuredClone(state);
      buildLight(next, action.city, action.miles, action.gauge, next.news);
      return next;
    }
    case 'sellLight': {
      const next = structuredClone(state);
      return sellLight(next, action.id, next.news) ? next : state;
    }
    case 'tradeAbroad': {
      if (abroadProblem(state, action.id, action.face)) return state;
      const next = structuredClone(state);
      tradeAbroad(next, action.id, action.face, next.news);
      return next;
    }
    case 'concession': {
      if (!['take', 'press', 'gift'].includes(action.answer) || concessionProblem(state, action.answer)) return state;
      const next = structuredClone(state);
      answerConcession(next, action.answer, next.news);
      return next;
    }
    case 'coalRate': {
      if (typeof action.on !== 'boolean' || coalRateProblem(state, action.railroad) || haulsAtPfennig(state, action.railroad) === action.on) return state;
      const next = structuredClone(state);
      setCoalRate(next, action.railroad, action.on, next.news);
      return next;
    }
    case 'warOrder': {
      if ((action.order !== 'army' && action.order !== 'trade') || warOrderProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      setWarOrder(next, action.railroad, action.order);
      return next;
    }
    case 'orderWork': {
      if (!canManage(state, action.railroad) || workProblem(state, action.railroad, action.city, action.kind)) return state;
      if (action.markup !== undefined && (!shellActive(state) || !(action.markup in SHELL_MARKUPS))) return state;
      const next = structuredClone(state);
      orderWork(next, action.railroad, action.city, action.kind, next.news, action.markup);
      return next;
    }
    case 'shareStation': {
      if (!canManage(state, action.railroad) || stationShareProblem(state, action.railroad, action.city)) return state;
      const next = structuredClone(state);
      shareStation(next, action.railroad, action.city, next.news);
      return next;
    }
    case 'regauge': {
      const terms = contractTermsOf(state, action);
      if (!terms || regaugeProblem(state, action.railroad, action.gauge, terms.markup)) return state;
      if (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0) return state;
      const next = structuredClone(state);
      orderRegauge(next, action.railroad, action.gauge, terms, next.news);
      return next;
    }
    case 'fundWork': {
      if (!canManage(state, action.railroad) || !askFor(state, action.railroad, action.city, action.kind) || workProblem(state, action.railroad, action.city, action.kind)) return state;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const next = structuredClone(state);
      fundAsk(next, action.railroad, action.city, action.kind, next.news, terms);
      return next;
    }
    case 'buildCrossing': {
      if (crossingProblem(state, action.railroad, action.from, action.to, action.river, action.bridge, action.repair)) return state;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const next = structuredClone(state);
      orderCrossing(next, action.railroad, action.from, action.to, action.river, action.bridge, terms, next.news, { repair: action.repair });
      return next;
    }
    case 'deferCrossing': {
      if (!bridgeAskFor(state, action.railroad, action.from, action.to, action.river)) return state;
      const next = structuredClone(state);
      deferCrossing(next, action.railroad, action.from, action.to, action.river);
      return next;
    }
    case 'cancelCrossing': {
      const w = state.bridgeWorks?.find((x) => x.id === action.id);
      if (!w || w.owner || !canManage(state, w.railroad)) return state;
      const next = structuredClone(state);
      next.bridgeWorks = next.bridgeWorks!.filter((x) => x.id !== action.id);
      return next;
    }
    case 'deferWork': {
      if (!askFor(state, action.railroad, action.city, action.kind)) return state;
      const next = structuredClone(state);
      deferAsk(next, action.railroad, action.city, action.kind);
      return next;
    }
    case 'cancelWork': {
      if (!state.works?.some((w) => w.id === action.id)) return state;
      const next = structuredClone(state);
      next.works = next.works!.filter((w) => w.id !== action.id);
      return next;
    }
    case 'survey': {
      const next = structuredClone(state);
      return surveyTown(next, action.city, next.news) === false ? state : next;
    }
    case 'halt': {
      const p = state.projects.find((x) => x.id === action.project);
      if (!p || !canManage(state, p.railroad)) return state;
      const next = structuredClone(state);
      next.projects = next.projects.filter((x) => x.id !== action.project);
      if (!next.projects.some((x) => x.railroad === p.railroad)) next.companies[p.railroad]!.constructionBonds = 0;
      return next;
    }
    case 'joinPool':
    case 'declinePool': {
      const pool = state.pools.find((p) => p.id === action.pool);
      if (!pool || !pool.invited.includes(action.railroad) || !canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const np = next.pools.find((p) => p.id === action.pool)!;
      np.invited = np.invited.filter((id) => id !== action.railroad);
      if (action.type === 'joinPool') {
        if (np.assoc) enroll(next, np as Association, action.railroad);
        else {
          np.members.push(action.railroad);
          settled(next, np.members);
        }
        const rr = worldOf(state).network.railroads.get(action.railroad)!;
        next.companies[action.railroad]!.rateIndex = standardRate(state, action.railroad);
        next.news.push({ kind: 'pool', text: `Your ${rr.short} joins the pool and charges the standard tariff. ${np.assoc ? `It is allotted ${((np.assoc.allot[action.railroad] ?? 0) * 100).toFixed(1)}% of the traffic the members compete for.` : 'Cutting below it will break the pool.'}` });
      }
      return next;
    }
    case 'leavePool': {
      if (!canManage(state, action.railroad) || !state.pools.some((p) => p.members.includes(action.railroad))) return state;
      const next = structuredClone(state);
      for (const p of next.pools) {
        if (p.assoc && p.members.includes(action.railroad)) strike(next, p as Association, action.railroad);
        else if (p.members.includes(action.railroad)) {
          poolBroken(next, p.members, action.railroad);
          p.members = p.members.filter((id) => id !== action.railroad);
        }
      }
      next.pools = next.pools.filter((p) => p.members.length >= 2);
      return next;
    }
    case 'setWages': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      c.wages = action.wages;
      noteOverrule(next, action.railroad, 'wages');
      if (action.wages === 'standard' && c.strike) {
        c.strike = 0;
        next.news.push({ kind: 'event', text: `You restore the old wages on the ${worldOf(state).network.railroads.get(action.railroad)!.short} and the men go back to work.` });
      }
      return next;
    }
  }
  return null;
}
