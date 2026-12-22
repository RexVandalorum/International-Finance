import { useState } from 'react';
import {
  CONVICT_STATES, convictDead, FREE_WAGE, GANG_SIZES, hasConvictWork, KEEP, leaseProblem, leasesConvicts, signingCost, type Keep,
} from '../../sim/rail/convicts';
import {
  AHEAD_NOTORIETY, aheadCost, aheadProblem, askMoveProblem, askProblem, askSupport, BACK_NOTORIETY, backCost, backProblem, commissionCase, commissionMoveProblem, CUTS, cutProblem,
  ENDORSE_VOTE_MONTHS, ENDORSED_RATE, endorsedIssue, endorsedOut, ENDORSERS, endorsing, hasEndorsements, HONOR_AT, isRedeemed, milesAhead, REPUDIATE_AT, SCALED_TO, SECTION_MILES, statePrice, statesToAsk, verdictOn, voteOdds,
  type Endorsement,
} from '../../sim/rail/endorsements';
import type { Network } from '../../sim/rail/network';
import { LEGISLATURES } from '../../sim/rail/politics';
import { priced } from '../../sim/rail/prices';
import { canManage, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { bullets, type ActionTile } from './ActionTiles';
import { IconButton } from './Icons';
import { shortName } from './LegislatureMap';
import { BillCard } from './LegislaturesPanel';
import { OddsMarks, tipOdds } from './OddsMarks';

// The Reconstruction South's own politics: state endorsement of railroad
// bonds, the contest for each state house, the debt commissions after it, and
// the leasing of convicts. Shown as tiles under Politics for the states that
// concern you, and in full on each state's own page.

interface Props { network: Network; game: RailGameState; act: (a: RailAction) => void; st: string }

const VERDICT = { honored: 'Honored', scaled: 'Scaled down', repudiated: 'Repudiated' } as const;
const STATUS: Record<Endorsement['status'], string> = { open: 'Paying', closed: 'Awaiting the commission', ...VERDICT };

const mine = (game: RailGameState) => Object.keys(game.companies).filter((id) => canManage(game, id));
const actsIn = (game: RailGameState, st: string) => Object.values(game.endorsements ?? {}).filter((a) => a.state === st);
const asksIn = (game: RailGameState, st: string) => Object.values(game.endorseAsks ?? {}).filter((a) => a.state === st);

/** Ask for an endorsement for one of your roads. */
function Ask({ network, game, act, st }: Props) {
  const roads = mine(game).filter((id) => statesToAsk(game, id).includes(st) && !actsIn(game, st).some((a) => a.railroad === id) && !asksIn(game, st).some((a) => a.railroad === id));
  const [pick, setPick] = useState('');
  const road = roads.includes(pick) ? pick : roads[0];
  if (!road) return null;
  const why = askProblem(game, road, st);
  const short = network.railroads.get(road)?.short ?? road;
  return (
    <div className="pool-actions">
      {roads.length > 1 && (
        <select value={road} onChange={(e) => setPick(e.target.value)} aria-label="Road">
          {roads.map((id) => <option key={id} value={id}>{network.railroads.get(id)?.short ?? id}</option>)}
        </select>
      )}
      <IconButton icon="law" text={roads.length > 1 ? 'Ask' : `Ask for the ${short}`} label={`Ask ${st} to endorse the ${short}'s bonds`}
        tip={why ?? bullets('Ask the house to endorse its bonds', `Votes in ${ENDORSE_VOTE_MONTHS} months ${tipOdds(voteOdds(askSupport(game, road, st)))}`, 'New lines in the state count, by the mile')}
        disabled={!!why} onClick={() => act({ type: 'askEndorsement', railroad: road, state: st })} />
    </div>
  );
}

/** One road's endorsement, with your levers on it when the road is yours. */
function Act({ network, game, act, a }: { network: Network; game: RailGameState; act: (a: RailAction) => void; a: Endorsement }) {
  const { railroad, state: st } = a;
  const short = network.railroads.get(railroad)?.short ?? railroad;
  const out = endorsedIssue(game.companies[railroad], st)?.amount ?? 0;
  const ahead = aheadProblem(game, railroad, st);
  return (
    <div>
      <p className="small" data-tip={bullets(`${formatDollars(a.sold)} sold in all`, a.ahead > 0 && `${Math.round(a.ahead)} miles certified before they were laid`, a.taken > 0 && `${formatDollars(a.taken)} went to its president`)}>
        <strong>{short}</strong> {formatDollars(out)} out · {STATUS[a.status]}
      </p>
      {a.status === 'open' && canManage(game, railroad) && (
        <div className="pool-actions">
          <div className="segmented" role="radiogroup" aria-label="Your cut" data-tip={bullets('Your own cut of each sale of bonds', 'The road owes the whole', 'Counts as looting, and the debt commission will find it')}>
            {CUTS.map((c) => <button key={c} role="radio" aria-checked={a.cut === c} className={a.cut === c ? 'active' : ''} onClick={() => { if (!cutProblem(game, railroad, st, c)) act({ type: 'endorseCut', railroad, state: st, cut: c }); }}>{c ? `${Math.round(c * 100)}%` : 'No cut'}</button>)}
          </div>
          <IconButton icon="bribe" text="Certify early" label={`Have ${short} miles certified before they are laid`} disabled={!!ahead}
            tip={ahead ?? bullets(`${formatDollars(aheadCost(game))} to the state's engineer`, `Bonds for ${Math.round(milesAhead(a))} miles not yet laid, now`, `Notoriety +${AHEAD_NOTORIETY}`, 'The debt commission will hold it against the bonds')}
            onClick={() => act({ type: 'certifyAhead', railroad, state: st })} />
        </div>
      )}
    </div>
  );
}

/** The debt commission's case for each road, worked like a bill. */
function Commission({ network, game, act, st }: Props) {
  const k = game.debtCommissions?.[st];
  if (!k || !Object.keys(k.roads).length) return null;
  return (
    <ul className="plain bills debate-bill">
      {Object.entries(k.roads).map(([id, t]) => {
        const short = network.railroads.get(id)?.short ?? id;
        const held = (game.bondsHeld?.[id]?.face ?? 0) > 0;
        return (
          <BillCard key={id} game={game} body={st} title={`Honor the ${short} bonds`} by={undefined}
            blurb={`${formatDollars(endorsedIssue(game.companies[id], st)?.amount ?? 0)} endorsed. ${commissionCase(game, id, st).why.join('. ')}. As it stands, ${VERDICT[verdictOn(t.support)].toLowerCase()}. A strong case is honored, a middling one scaled to ${Math.round(SCALED_TO * 100)} cents, and a poor one repudiated.`}
            ifPassed="The state stands behind the bonds."
            lobby={[]} track={t} want={canManage(game, id) || held ? 1 : -1}
            problem={(m) => commissionMoveProblem(game, id, st, m)} onMove={(m, side) => act({ type: 'commissionMove', railroad: id, state: st, move: m, side })} />
        );
      })}
    </ul>
  );
}

/** Put money behind one side before the house changes hands. */
function Sides({ game, act, st }: Omit<Props, 'network'>) {
  const side = game.redemptionSides?.[st];
  if (isRedeemed(game, st)) return null;
  if (side) return <p className="small quiet">You back the {side === 'republicans' ? 'Republicans' : 'opposition'}.</p>;
  const why = backProblem(game, st);
  if (why && why !== 'You do not have the cash.') return null;
  const cost = formatDollars(backCost(game, st));
  return (
    <div className="pool-actions">
      <button className="secondary small" disabled={!!why} data-tip={why ?? bullets(`${cost} for speakers, tickets and guards`, 'The house stays Republican about a year longer', 'The endorsements last as long as it does', `Notoriety +${BACK_NOTORIETY.republicans}`)} onClick={() => act({ type: 'backSide', state: st, side: 'republicans' })}>Back the Republicans</button>
      <button className="secondary small" disabled={!!why} data-tip={why ?? bullets(`${cost} to the men who mean to take the state, some of it for rifles`, 'The house changes hands about six months sooner', 'Its debt commission will go easier on your roads', `Notoriety +${BACK_NOTORIETY.redeemers}`)} onClick={() => act({ type: 'backSide', state: st, side: 'redeemers' })}>Back the opposition</button>
    </div>
  );
}

/** A state's endorsements, all of it. */
export function StateAid({ network, game, act, st }: Props) {
  const e = ENDORSERS[st];
  if (!e || !hasEndorsements(game)) return null;
  const open = endorsing(game, st);
  const acts = actsIn(game, st);
  const asks = asksIn(game, st);
  const k = game.debtCommissions?.[st];
  const left = k ? Math.max(0, k.opens - (game.year * 12 + game.month - 1)) : 0;
  return (
    <div className="law-case">
      <p className="small" data-tip={open ? bullets(`Bonds bear ${Math.round(ENDORSED_RATE * 100)}%, which the road pays`, `Paid as each ${SECTION_MILES} miles is certified`, `${formatDollars(endorsedOut(game, st))} out of ${formatDollars(e.limit)} the law allows`, 'Lasts until the house changes hands') : undefined}>
        {open ? <>{formatDollars(e.perMile)} a mile, selling at {Math.round(statePrice(game, st) * 100)}</>
          : isRedeemed(game, st) ? (k && left > 0 ? `No more endorsements. A debt commission sits in ${left} mo.` : 'No more endorsements.') : `No aid act until ${e.from[0]}.`}
      </p>
      {asks.length > 0 && (
        <ul className="plain bills debate-bill">
          {asks.map((a) => {
            const short = network.railroads.get(a.railroad)?.short ?? a.railroad;
            const by = a.by ? worldOf(game).scenario.barons.find((b) => b.id === a.by)?.name : undefined;
            return <BillCard key={a.railroad} game={game} body={st} title={`Endorse the ${short} bonds`} blurb={`The ${short} asks the state to put its name on its bonds.`} ifPassed={`Its bonds are endorsed at ${formatDollars(e.perMile)} a mile.`}
              lobby={[]} track={a} want={canManage(game, a.railroad) ? 1 : -1} by={by} problem={(m) => askMoveProblem(game, a.railroad, st, m)} onMove={(m, side) => act({ type: 'endorseMove', railroad: a.railroad, state: st, move: m, side })} />;
          })}
        </ul>
      )}
      {open && <Ask network={network} game={game} act={act} st={st} />}
      {acts.map((a) => <Act key={a.railroad} network={network} game={game} act={act} a={a} />)}
      <Commission network={network} game={game} act={act} st={st} />
      <Sides game={game} act={act} st={st} />
    </div>
  );
}

/** A lease of a state's convicts: its terms, what it makes and whom it kills. */
export function ConvictLeaseDesk({ game, act, st }: Omit<Props, 'network'>) {
  const l = game.convicts?.[st];
  const [men, setMen] = useState<number>(l?.men ?? 100);
  const [keep, setKeep] = useState<Keep>(l?.keep ?? 'bare');
  if (!leasesConvicts(game, st)) return null;
  const why = leaseProblem(game, st, men, keep);
  return (
    <div className="law-case">
      {l && <p className="small">{l.working.toLocaleString('en-US')} of {l.men.toLocaleString('en-US')} at work · {formatDollars(l.made)} a month · <span className="down">{l.dead.toLocaleString('en-US')} dead</span></p>}
      <div className="pool-actions">
        <select value={men} onChange={(e) => setMen(Number(e.target.value))} aria-label="Men">
          {GANG_SIZES.map((n) => <option key={n} value={n}>{n.toLocaleString('en-US')} men</option>)}
        </select>
        <div className="segmented" role="radiogroup" aria-label="Keep">
          {(Object.keys(KEEP) as Keep[]).map((k) => <button key={k} role="radio" aria-checked={keep === k} className={keep === k ? 'active' : ''} onClick={() => setKeep(k)}
            data-tip={bullets(`${formatDollars(priced(game, KEEP[k].cost))} a man a month, against ${formatDollars(priced(game, FREE_WAGE))} for a free one`, `About ${Math.round(KEEP[k].deaths * 100)} men in 100 die in a year`)}>{KEEP[k].label}</button>)}
        </div>
        <button className="secondary small" disabled={!!why} data-tip={why ?? (l ? 'Change the lease' : bullets(`${formatDollars(signingCost(game, men))} for bond and stockade`, 'Works on your new lines and in your mines, furnaces, quarries and sawmills in the state', 'Your roads pay you for each man, and save the rest of a free wage', 'Notoriety every month, and a scandal when the papers come'))}
          onClick={() => act({ type: 'leaseConvicts', state: st, men, keep })}>{l ? 'Change' : 'Lease'}</button>
        {l && <button className="secondary small" onClick={() => act({ type: 'endConvicts', state: st })}>Give it up</button>}
      </div>
    </div>
  );
}

/** The tiles under Politics, for the states where you have a road, a bond or a gang at stake. */
export function southTiles(network: Network, game: RailGameState, act: (a: RailAction) => void): ActionTile[] {
  if (!hasEndorsements(game)) return [];
  const roads = mine(game);
  const out: ActionTile[] = [];
  for (const st of Object.keys(ENDORSERS)) {
    if (!LEGISLATURES[st]) continue;
    const acts = actsIn(game, st).filter((a) => roads.includes(a.railroad));
    const ask = asksIn(game, st).find((a) => roads.includes(a.railroad));
    const open = endorsing(game, st);
    const k = game.debtCommissions?.[st];
    const atStake = Object.entries(k?.roads ?? {}).filter(([id]) => roads.includes(id) || (game.bondsHeld?.[id]?.face ?? 0) > 0);
    if (!acts.length && !ask && !atStake.length && !(open && roads.some((id) => statesToAsk(game, id).includes(st)))) continue;
    const poor = atStake.some(([, t]) => t.support <= REPUDIATE_AT);
    const weak = atStake.some(([, t]) => t.support <= HONOR_AT);
    out.push({
      id: `aid:${st}`, kind: 'bill', icon: atStake.length ? 'ledger' : 'charter', title: atStake.length ? `Debt commission, ${shortName(st)}` : `Endorsed bonds, ${shortName(st)}`,
      sub: atStake.length ? `Reports in ${atStake[0]![1].monthsLeft} mo.` : ask ? <>Vote {ask.monthsLeft} mo. <OddsMarks odds={voteOdds(ask.support)} /></> : acts.length ? `${formatDollars(acts.reduce((s, a) => s + (endorsedIssue(game.companies[a.railroad], st)?.amount ?? 0), 0))} · ${STATUS[acts[0]!.status]}` : `${formatDollars(ENDORSERS[st]!.perMile)} a mile`,
      tip: atStake.length
        ? bullets(`${st} goes through the railroad bonds it endorsed`, 'It honors them, scales them down or repudiates them', 'Work it like any bill')
        : bullets(`${st} endorses railroad bonds by the mile`, 'They sell near par with the state\'s name on them', 'The road pays the interest, and if it fails the state takes the road', open ? 'Lasts until the house changes hands' : 'The new house endorses no more', 'Click to act'),
      done: acts.some((a) => a.status === 'open' || a.status === 'honored'),
      flag: poor ? 'Likely to be repudiated' : weak ? 'Likely to be scaled down' : ask && voteOdds(ask.support) < 0.45 ? 'Short of votes' : null,
      body: <StateAid network={network} game={game} act={act} st={st} />,
    });
  }
  for (const st of Object.keys(CONVICT_STATES)) {
    const l = game.convicts?.[st];
    if (!l && !(leasesConvicts(game, st) && hasConvictWork(game, st))) continue;
    out.push({
      id: `convicts:${st}`, kind: 'warrant', icon: 'lock', title: `Convict lease, ${shortName(st)}`,
      sub: l ? `${l.men.toLocaleString('en-US')} men · ${l.dead.toLocaleString('en-US')} dead` : 'None',
      tip: bullets(`${st} leases its prisoners to railroads and mines`, 'Most are freedmen, many held for vagrancy or debt', 'A fraction of the cost of free labor, because they are worked to death', convictDead(game) > 0 && `${convictDead(game).toLocaleString('en-US')} have died under your leases`, 'See The age, in History'),
      done: !!l,
      body: <ConvictLeaseDesk game={game} act={act} st={st} />,
    });
  }
  return out;
}
