import { inNation } from '../../sim/rail/era';
import { BILLS, federalProblem, MOVE_ORDER, SESSION_MONTHS, type FederalMove } from '../../sim/rail/federal';
import { FAVOURS, iousIn } from '../../sim/rail/favours';
import { houseWords, stateMoveProblem } from '../../sim/rail/stateBills';
import { arrestChance, CONTEMPT_FINE, judgmentDue, payProblem, quashCost, quashProblem, saleableAssets, suitWinChance } from '../../sim/rail/legal';
import { debates, projectCost, projectOdds, projectProblem, projectsFor, type Debate, type ProjectKind } from '../../sim/rail/lobbyist';
import type { Network } from '../../sim/rail/network';
import { CONGRESS } from '../../sim/rail/politics';
import { canManage, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { hasRouteBills, installment, openRouteBills, rivalsFor, ROUTE_VOTE_MONTHS, routeMoveProblem, routeVoteOdds, supportFromOdds, monthsLeft, pressAmount, pressLacks, pressProblem, received, ROUTE_BILLS, ROUTE_REPAY_YEARS, ROUTE_STATE, routeBillTitle, routeBonus, routeClaimProblem, stateBroke, stillOwed, type RouteBill } from '../../sim/rail/routeBills';
import { useState } from 'react';
import { formatDollars } from '../format';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { Help, IconButton, tipIcon, type IconName } from './Icons';
import { BillCard, MOVE_ICON, StateBillCard } from './LegislaturesPanel';
import { shortName } from './LegislatureMap';
import { hasEndorsements } from '../../sim/rail/endorsements';
import { southTiles } from './StateAid';
import { OddsMarks, tipOdds } from './OddsMarks';
import { backlashTiles } from './Backlash';
import { hasBlocs } from '../../sim/rail/blocs';
import { Favours, PROJECT_ICON, ProjectList, type ProjectForm } from './LobbyPanel';

const DEBATE_ICON: Record<Debate['kind'], IconName> = { charter: 'charter', granger: 'halt', bill: 'law' };
const pct = (x: number) => `${Math.round(x * 100)}%`;


/** The projects open to you for something, as tooltip lines with price and odds. */
function projectLines(game: RailGameState, body: string, kinds: ProjectKind[], start?: Partial<ProjectForm>): string[] {
  return kinds.filter((k) => projectsFor(body).includes(k)).flatMap((k) => {
    const order = { kind: k, state: body, ...(start?.project ? { project: start.project } : {}), ...(start?.bill ? { bill: start.bill, side: start.side ?? 1 } : {}) };
    return projectProblem(game, order) ? [] : [`${tipIcon(PROJECT_ICON[k])} ${formatDollars(projectCost(game, order))} ${tipOdds(projectOdds(game, order))}`];
  });
}

/** The special projects for something, in its menu. */
function Projects({ network, game, act, body, kinds, start }: { network: Network; game: RailGameState; act: (a: RailAction) => void; body: string; kinds: ProjectKind[]; start?: Partial<ProjectForm> }) {
  const open = kinds.filter((k) => projectsFor(body).includes(k));
  if (!open.length) return null;
  return (
    <>
      <h4 className="label">Special projects</h4>
      <ProjectList network={network} game={game} act={act} body={body} kinds={open} start={start} />
    </>
  );
}

/** A bill, a charter or a rate law before a house: its card and your moves on it, and the lobbyist's projects for it. */
function billTile(network: Network, game: RailGameState, act: (a: RailAction) => void, d: Debate): ActionTile {
  const id = `bill:${d.body}:${d.kind}:${d.bill ?? d.projectId ?? d.title}`;
  const federal = d.body === CONGRESS;
  const where = federal ? CONGRESS : d.body;
  const start: Partial<ProjectForm> = { ...(d.projectId ? { project: d.projectId } : {}), ...(d.bill ? { bill: d.bill } : {}), ...(d.side ? { side: d.side } : {}) };
  const moves: FederalMove[] = d.kind === 'bill' && !d.waiting
    ? MOVE_ORDER.filter((m) => !(federal && d.bill ? federalProblem(game, d.bill, m) : stateMoveProblem(game, d.body, m)))
    : [];
  const card = () => {
    if (d.kind !== 'bill' || d.waiting) return null;
    if (federal && d.bill) {
      const b = game.federal?.bills.find((x) => x.id === d.bill);
      const spec = BILLS[d.bill];
      return b ? (
        <ul className="plain bills federal debate-bill">
          <BillCard game={game} body={CONGRESS} title={spec.title} blurb={spec.blurb} ifPassed={spec.ifPassed} lobby={spec.lobby} track={b} want={spec.good ? 1 : -1} session={SESSION_MONTHS}
            problem={(m) => federalProblem(game, b.id, m)} onMove={(m, side) => act({ type: 'federal', bill: b.id, move: m, side })} />
        </ul>
      ) : null;
    }
    return <ul className="plain bills debate-bill"><StateBillCard game={game} act={act} body={d.body} /></ul>;
  };
  return {
    id, kind: 'bill', icon: DEBATE_ICON[d.kind], title: d.title,
    sub: <><span className="tile-state">{where}</span>{d.waiting ? ' · waiting' : d.odds !== undefined ? <> <OddsMarks odds={d.odds} /></> : ''}</>,
    tip: bullets(`Before ${houseWords(d.body)}`, d.detail,
      d.kind === 'charter' ? (d.mine ? 'Your charter' : 'A rival charter') : d.kind === 'granger' ? 'A rate law' : null,
      d.waiting && 'Waits for the bill before it',
      moves.length > 0 && moves.map((m) => tipIcon(MOVE_ICON[m])).join(' '),
      ...(d.waiting ? [] : projectLines(game, d.body, [d.project], start)),
      'Click for moves and projects'),
    off: d.waiting,
    flag: d.mine && d.odds !== undefined && d.odds < 0.4 ? 'Short of votes' : null,
    body: d.waiting ? <p className="quiet small">The house takes it up when it is done with the bill before it.</p> : (
      <>
        {card()}
        <Projects network={network} game={game} act={act} body={d.body} kinds={[d.project]} start={start} />
      </>
    ),
  };
}

/** A Railroad Fever route bonus bill: claim it for a road of yours, or see how the claim stands. */
function RouteBillBody({ network, game, act, bill }: { network: Network; game: RailGameState; act: (a: RailAction) => void; bill: RouteBill }) {
  const roads = Object.keys(game.companies).filter((id) => canManage(game, id));
  const [road, setRoad] = useState(roads[0] ?? '');
  const claim = game.routeBills?.[bill.id];
  const ask = game.routeAsks?.[bill.id];
  if (ask && !claim) {
    const short = network.railroads.get(ask.railroad)?.short ?? ask.railroad;
    const left = Math.max(0, ask.filed + ROUTE_VOTE_MONTHS - (game.year * 12 + game.month - 1));
    const odds = routeVoteOdds(game, bill.id, ask.railroad);
    const asker = ask.by ? worldOf(game).scenario.barons.find((b) => b.id === ask.by)?.name : undefined;
    const lobby = [...(asker ? [{ who: asker, push: 1 }] : []), ...rivalsFor(game, bill.id, ask.railroad).map((who) => ({ who, push: -1 }))];
    return (
      <ul className="plain bills debate-bill">
        <BillCard game={game} body={ROUTE_STATE} title={`${short} bonus, ${routeBillTitle(game, bill)}`}
          blurb={`The ${short} asks the state to lend it ${formatDollars(routeBonus(game, bill))} free of interest for the line.`}
          ifPassed={`The ${short} gets the bonus, a third at once, and must reach ${network.cities.get(bill.to)?.name ?? bill.to} within ${bill.months / 12} years.`}
          lobby={lobby} track={{ ...ask, support: supportFromOdds(odds), monthsLeft: left }} want={canManage(game, ask.railroad) ? 1 : -1} by={asker}
          problem={(m) => routeMoveProblem(game, bill.id, m)} onMove={(m, side) => act({ type: 'routeBillMove', bill: bill.id, move: m, side })} />
      </ul>
    );
  }
  if (claim) {
    const short = network.railroads.get(claim.railroad)?.short ?? claim.railroad;
    const line = (
      <p className="small">
        {short}: {formatDollars(received(claim))} of {formatDollars(claim.total)}
        {claim.status === 'building' ? `, ${monthsLeft(game, bill.id)} mo. left` : claim.status === 'done' ? `, due ${Math.floor(claim.at / 12) + ROUTE_REPAY_YEARS}` : claim.status === 'stopped' ? ', stopped' : ', forfeit'}
      </p>
    );
    if (claim.status !== 'stopped' || claim.pressed !== undefined) return line;
    const why = pressProblem(game, bill.id);
    const lacks = pressLacks(game);
    return (
      <div className="pool-actions">
        {line}
        <IconButton icon="law" text="Press" label="Press the legislature"
          tip={why ? bullets('Press the legislature', ...(lacks.length ? lacks : [why])) : bullets('Press the legislature', `${formatDollars(pressAmount(game, claim))} of ${formatDollars(stillOwed(claim))} owed`, `Spends your influence in ${ROUTE_STATE}`, 'Once only')}
          disabled={!!why} onClick={() => act({ type: 'pressRouteBill', bill: bill.id })} />
      </div>
    );
  }
  const why = roads.length ? routeClaimProblem(game, bill.id, road) : 'You run no road.';
  return (
    <div className="pool-actions">
      {roads.length > 1 && (
        <select value={road} onChange={(e) => setRoad(e.target.value)} aria-label="Road">
          {roads.map((id) => <option key={id} value={id}>{network.railroads.get(id)?.short ?? id}</option>)}
        </select>
      )}
      <IconButton icon="law" text="Ask" label={`Ask the house for ${network.railroads.get(road)?.short ?? 'a road'}`}
        tip={why ?? bullets('Ask the house', `Votes in ${ROUTE_VOTE_MONTHS} months ${tipOdds(routeVoteOdds(game, bill.id, road))}`, `${formatDollars(installment(routeBonus(game, bill), 1))} if it passes`,
          ...rivalsFor(game, bill.id, road).map((n) => `${n} works against it`))}
        disabled={!!why} onClick={() => act({ type: 'claimRouteBill', bill: bill.id, railroad: road })} />
    </div>
  );
}

function routeBillTiles(network: Network, game: RailGameState, act: (a: RailAction) => void): ActionTile[] {
  if (!hasRouteBills(game)) return [];
  const open = openRouteBills(game);
  return ROUTE_BILLS.filter((b) => game.routeBills?.[b.id] || game.routeAsks?.[b.id] || open.includes(b)).map((bill) => {
    const claim = game.routeBills?.[bill.id];
    const ask = claim ? undefined : game.routeAsks?.[bill.id];
    if (ask) {
      const asker = network.railroads.get(ask.railroad)?.short ?? ask.railroad;
      const odds = routeVoteOdds(game, bill.id, ask.railroad);
      const mine = canManage(game, ask.railroad);
      const left = Math.max(0, ask.filed + ROUTE_VOTE_MONTHS - (game.year * 12 + game.month - 1));
      return {
        id: `route:${bill.id}`, kind: 'bill', icon: 'charter', title: routeBillTitle(game, bill),
        sub: <>{asker} · vote {left} mo. <OddsMarks odds={odds} /></>,
        tip: bullets(`Before the ${ROUTE_STATE} house`, `${asker} asks for ${formatDollars(routeBonus(game, bill))}`, `Votes in ${left} mo. ${tipOdds(odds)}`,
          ...rivalsFor(game, bill.id, ask.railroad).map((n) => `${n} works against it`),
          mine ? 'Work it like any bill, with testimony, dinners, the papers and favors' : 'Work against it like any bill, or let it pass',
          'Click for moves'),
        flag: mine && odds < 0.45 ? 'Short of votes' : null,
        body: <RouteBillBody network={network} game={game} act={act} bill={bill} />,
      };
    }
    const total = claim?.total ?? routeBonus(game, bill);
    const years = bill.months / 12;
    const by = claim && network.railroads.get(claim.railroad)?.short;
    const stopped = claim?.status === 'stopped';
    return {
      id: `route:${bill.id}`, kind: 'bill', icon: 'charter', title: routeBillTitle(game, bill),
      sub: claim ? (claim.status === 'forfeit' ? `${by} · forfeit` : stopped ? `${by} · stopped` : `${by} · ${claim.paid}/3`) : `${formatDollars(total)} · ${years} yrs`,
      tip: stopped
        ? bullets('Indiana route bonus', `The state is bankrupt and pays nothing more`, `${formatDollars(received(claim!))} lent is still owed in ${Math.floor(claim!.at / 12) + ROUTE_REPAY_YEARS}`,
          claim!.pressed === undefined ? 'A great lobbyist, a boss and influence there can press for part of the rest' : null)
        : bullets('Indiana route bonus', `${formatDollars(total)} lent free of interest, 60% of a direct line`,
          'A third on claiming, a third on the next track opened, a third on arrival',
          `Must arrive within ${years} years, or forfeit and repay`, `Repaid ${ROUTE_REPAY_YEARS} years after claiming`,
          stateBroke(game) ? null : 'Void if the state goes bankrupt',
          claim ? null : `The house votes on a claim in ${ROUTE_VOTE_MONTHS} months`,
          claim ? null : 'Click to ask'),
      done: claim?.status === 'done',
      off: claim?.status === 'forfeit' || (stopped && claim!.pressed !== undefined),
      flag: stopped && claim!.pressed === undefined && !pressProblem(game, bill.id) ? 'Can press' : claim?.status === 'building' && monthsLeft(game, bill.id) <= 6 ? 'Deadline near' : null,
      body: <RouteBillBody network={network} game={game} act={act} bill={bill} />,
    };
  });
}

/** Members' asks and who owes you, as one tile with a short list of who owes what. */
function favoursTile(game: RailGameState, act: (a: RailAction) => void): ActionTile {
  const asks = game.favours?.asks ?? [];
  const owed = [...new Set((game.favours?.ious ?? []).map((i) => i.body))].map((b) => ({ b, n: iousIn(game, b) })).filter((x) => x.n > 0);
  return {
    id: 'favours', kind: 'favour', icon: 'heart', title: 'Favors',
    sub: owed.length ? owed.map((x) => `${x.b === CONGRESS ? 'Cong.' : shortName(x.b)} ${x.n}`).join(' · ') : 'None owed',
    tip: bullets(
      ...asks.map((a) => `Asked by ${a.member} (${a.body}), ${FAVOURS[a.kind].label.toLowerCase()}, to answer within ${a.months} mo.`),
      ...owed.map((x) => `Owed ${x.n} in ${x.b}`),
      asks.length > 0 && `${tipIcon('heart')} ${tipIcon('refuse')}`,
      owed.length > 0 && 'Call in an IOU with the Call in move on a bill',
      'Refusing cools the house a little, and IOUs are forgotten after three years',
      'Click to answer'),
    done: owed.length > 0,
    flag: asks.length ? `${asks.length} member${asks.length === 1 ? ' asks' : 's ask'} a favor` : null,
    body: <Favours game={game} act={act} />,
  };
}

/** Each judgment, warrant and suit against you, as its own tile. */
function lawTiles(network: Network, game: RailGameState, act: (a: RailAction) => void): ActionTile[] {
  const l = game.legal;
  const short = (r: string) => network.railroads.get(r)?.short ?? r;
  const out: ActionTile[] = [];
  (l?.judgments ?? []).forEach((j, i) => {
    const due = judgmentDue(j);
    const shortOf = game.cash < due;
    out.push({
      id: `judgment:${j.state}:${j.railroad}:${j.cause}`, kind: j.contempt ? 'warrant' : 'suit', icon: j.contempt ? 'lock' : 'pay',
      title: j.contempt ? `Contempt, ${shortName(j.state)}` : `Judgment, ${shortName(j.state)}`,
      sub: j.contempt ? formatDollars(due) : `${formatDollars(due)} · ${j.months} mo.`,
      tip: bullets(`${short(j.railroad)} shareholders, for ${j.cause}`, j.contempt ? `A bench warrant is out, with about ${pct(arrestChance(game))} a month you are arrested` : `${j.months} month${j.months === 1 ? '' : 's'} left to pay`,
        `${tipIcon(shortOf ? 'sell' : 'pay')} ${formatDollars(due)}${j.contempt ? '' : ` ${tipIcon('refuse')}`}`,
        ...projectLines(game, j.state, ['buyJudges']), 'Click to act'),
      flag: j.contempt || shortOf ? (j.contempt ? 'Bench warrant out' : 'Not enough cash') : null,
      body: (
        <div className="law-case">
          <p className="small">{short(j.railroad)} shareholders, {formatDollars(due)}{j.contempt ? ` with a ${Math.round(CONTEMPT_FINE * 100)}% fine` : ''} for {j.cause}.</p>
          <div className="pool-actions">
            {!shortOf && <IconButton icon="pay" text={`Pay ${formatDollars(due)}`} label={`Pay ${formatDollars(due)}`} tip="Pay the judgment in full and close the case" onClick={() => act({ type: 'payJudgment', index: i })} />}
            {shortOf && (
              <button className="secondary" disabled={!!payProblem(game, i, true)} data-tip={payProblem(game, i, true) ?? 'Sell shares or possessions to raise the rest'} onClick={() => act({ type: 'payJudgment', index: i, sell: true })}>
                Sell assets and pay {formatDollars(due)}
              </button>
            )}
            {!j.contempt && <IconButton icon="refuse" className="danger" text="Refuse" label="Refuse to pay" tip="The court holds you in contempt and a warrant goes out" onClick={() => act({ type: 'refuseJudgment', index: i })} />}
          </div>
          {shortOf && saleableAssets(game) + game.cash < due && <p className="small down">Everything you own would not cover it.</p>}
          <Projects network={network} game={game} act={act} body={j.state} kinds={['buyJudges']} />
        </div>
      ),
    });
  });
  for (const w of l?.warrants ?? []) {
    const why = quashProblem(game, w.state);
    out.push({
      id: `warrant:${w.state}:${w.cause}`, kind: 'warrant', icon: 'lock', title: `Warrant, ${shortName(w.state)}`,
      sub: w.contempt ? 'Until you pay' : `${w.months} mo.`,
      tip: bullets(`For ${w.cause}`, w.contempt ? 'Stands until the judgment is paid' : `Lapses in ${w.months} months`, `No lobbying, buying the house or calling on officials in ${w.state}`, `Your charters in ${w.state} suffer`,
        !w.contempt && !why && `${tipIcon('law')} ${formatDollars(quashCost(game, w.state))}`,
        ...projectLines(game, w.state, ['dropWarrant']), 'Click to act'),
      flag: 'Wanted',
      body: (
        <div className="law-case">
          <p className="small">For {w.cause}.</p>
          {!w.contempt && <button className="secondary small" disabled={!!why} data-tip={why ?? 'Notoriety +5'} onClick={() => act({ type: 'quashWarrant', state: w.state })}>Have a judge quash it ({formatDollars(quashCost(game, w.state))})</button>}
          <Projects network={network} game={game} act={act} body={w.state} kinds={['dropWarrant']} />
        </div>
      ),
    });
  }
  (l?.suits ?? []).forEach((s, i) => {
    const venue = s.state ?? inNation(game.scenarioId, 'New York', 'England', 'Prussia', 'Tokyo');
    const win = suitWinChance(game, { ...s, state: venue });
    out.push({
      id: `suit:${i}:${s.railroad}:${s.cause}`, kind: 'suit', icon: 'law', title: `${short(s.railroad)} suit`,
      sub: `${formatDollars(s.damages)} · ${s.months} mo.`,
      tip: bullets(`${short(s.railroad)} shareholders sue in the ${venue} courts`, `Over ${s.cause}`, `Trial in ${s.months} month${s.months === 1 ? '' : 's'}`, `About ${pct(win)} you win`,
        !game.agents?.attorney && 'Hire an attorney to raise the odds', ...projectLines(game, venue, ['buyJudges']), 'Click to act'),
      flag: win < 0.5 ? 'Likely to lose' : null,
      body: (
        <div className="law-case">
          <p className="small">{formatDollars(s.damages)} over {s.cause}, in the {venue} courts. Trial in {s.months} month{s.months === 1 ? '' : 's'}; about {pct(win)} you win.</p>
          <Projects network={network} game={game} act={act} body={venue} kinds={['buyJudges']} />
        </div>
      ),
    });
  });
  return out;
}

/** Under the agents in Politics: each bill as a scroll, the favours as one tile, each suit and warrant on its own. */
export function PoliticsTiles({ network, game, act }: { network: Network; game: RailGameState; act: (a: RailAction) => void }) {
  const tiles = [
    ...debates(game).map((d) => billTile(network, game, act, d)),
    ...routeBillTiles(network, game, act),
    ...southTiles(network, game, act),
    favoursTile(game, act),
    ...backlashTiles(game, act),
    ...lawTiles(network, game, act),
  ];
  return (
    <section className="panel politics-tiles">
      <h2>{inNation(game.scenarioId, 'The Houses and the Courts', 'Parliament and the Courts', 'The Governments and the Courts', 'The Prefectures and the Courts')}<Help topic="debates" /><Help topic="law" />{hasBlocs(game) && <Help topic="backlash" />}{hasEndorsements(game) && <Help topic="stateAid" />}</h2>
      <ActionTiles tiles={tiles} label="Bills, favors and the law" className="politics-row" menu />
    </section>
  );
}
