import { hasBlocs, minds } from '../../sim/rail/blocs';
import { nationOf } from '../../sim/rail/era';
import { companiesOf } from '../../sim/rail/worksCompany';
import { WORKS_SPECS, type WorksKind } from '../../sim/rail/industry';
import {
  chargeOf, combinationIn, combinerName, hasTrustLaw, holdersIn, MONOPOLY, outcryWord, proposePoolProblem, prosecutor, PARTED_MONTHS, roadAtStake, shareWord, shieldCost, shielded, shieldProblem, shieldState,
  suitMoveCost, suitMoveProblem, suitOdds, suitTitle, tradeOf, tradesFor, trustCost, trustIn, trustProblem, trustWord, yours, type Holder, type SuitMove, type TrustMove, type TrustSuit,
} from '../../sim/rail/monopolies';
import { NAMED, outcryAtYou, outcryIn } from '../../sim/rail/outcry';
import { BOARD, controlledBy, PLAYER } from '../../sim/rail/control';
import { CONGRESS } from '../../sim/rail/politics';
import { competitors, poolOf } from '../../sim/rail/rivals';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact } from '../format';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { Help } from './Icons';
import { shortName } from './LegislatureMap';

type Act = (a: RailAction) => void;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
const short = (game: RailGameState, id: string) => worldOf(game).network.railroads.get(id)?.short ?? id;
const names = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

/** Who holds a part of a state's freight, for a table. */
function holderName(game: RailGameState, h: Holder): string {
  if (!h.pool) return cap(combinerName(game, h.who));
  const others = h.pool.members.length - 1;
  return `Pool, ${short(game, h.pool.members[0]!)}${others > 0 ? ` and ${others} more` : ''}`;
}

/** How much of the state's freight one hand carries, on its page. */
export function combineFigures(game: RailGameState, body: string) {
  if (!minds(game, body) || body === CONGRESS) return [];
  const h = combinationIn(game, body);
  const o = outcryIn(game, body);
  const heat = o?.heat ?? 0;
  return [{
    label: 'Freight in One Hand', value: h ? pct(h.share) : 'none', sub: h ? holderName(game, h) : undefined, tone: h && h.share >= MONOPOLY ? 'down' as const : undefined,
    tip: bullets(h ? `${holderName(game, h)} ${h.who === PLAYER ? 'carry' : 'carries'} this much of the railroad freight there, on ${names(h.roads.map((r) => `the ${short(game, r)}`))}` : 'Nobody here runs two roads, and there is no pool',
      `At ${pct(MONOPOLY)} people call it a monopoly, sooner where the rates are high`, `The outcry is ${outcryWord(heat)}`, heat >= NAMED && (hasTrustLaw(game) ? 'A law against it may be brought in, and suits follow the law' : nationOf(game.scenarioId) === 'gb' ? 'Parliament will not join lines that compete here until it dies down' : 'It sours the merchants and the farmers against the railroads')),
  }];
}

/** Who carries a state's freight, opened from its page. */
export function StateCombines({ game, name }: { game: RailGameState; name: string }) {
  if (!minds(game, name) || name === CONGRESS) return null;
  const all = holdersIn(game, name);
  if (!all.length) return null;
  const top = combinationIn(game, name);
  const o = outcryIn(game, name);
  const heat = o?.heat ?? 0;
  const suits = (game.trustSuits ?? []).filter((s) => s.body === name);
  return (
    <details className="city-pop">
      <summary>
        <span className="label">Who Carries the Freight</span> <strong className={top && top.share >= MONOPOLY ? 'down' : ''}>{top ? shareWord(top.share) : 'open'}</strong> <span className="quiet small">{top ? `${holderName(game, top)}, ${pct(top.share)}` : 'nobody runs two roads'}</span>
      </summary>
      <div className="city-pop-body">
        <table className="kv report-sheet">
          <tbody>
            {all.slice(0, 7).map((h) => (
              <tr key={h.who} className={h.who === PLAYER ? 'you' : ''}>
                <th scope="row" data-tip={bullets(names(h.roads.map((r) => short(game, r))), `Charges ${pct(chargeOf(game, h))} of the ordinary tariff`, !!h.pool && 'Its members are counted under their own heads as well', shielded(game, h.who) && 'Held by a holding company')}>{holderName(game, h)}</th>
                <td className="num">{h.share < 0.005 ? '<1%' : pct(h.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small quiet">{suits.length ? `The ${prosecutor(game)} has a suit in the courts.` : `The outcry is ${outcryWord(heat)}.`} <Help topic="monopolies" /></p>
      </div>
    </details>
  );
}

const MOVES: Record<SuitMove, { label: string; tip: string }> = {
  counsel: { label: 'Hire Counsel', tip: 'The best in the country. He makes the court define what a monopoly is' },
  settle: { label: 'Settle', tip: 'Give up a road now and be left in peace' },
  evidence: { label: 'Send Him Evidence', tip: 'Contracts and letters, with no name on the box' },
};

function suitTile(game: RailGameState, act: Act, s: TrustSuit): ActionTile {
  const mine = yours(game, s);
  const odds = suitOdds(game, s);
  const road = s.what === 'roads' ? roadAtStake(game, s) : undefined;
  const moves = (mine ? ['counsel', 'settle'] : ['evidence']) as SuitMove[];
  const title = suitTitle(game, s);
  const lose = road ? `${s.who === PLAYER ? 'You lose' : 'He loses'} the chair of the ${short(game, road)} for ${PARTED_MONTHS / 12} years` : s.what === 'pool' ? 'The pool is dissolved' : `The ${trustWord(game).toLowerCase()} is dissolved`;
  return {
    id: `trust-suit:${s.id}`, kind: 'suit', icon: 'law', title: `${s.body === CONGRESS ? 'U.S.' : shortName(s.body)} v. ${s.who === PLAYER ? 'You' : s.what === 'roads' ? combinerName(game, s.who).split(' ').at(-1) : s.what === 'pool' ? 'the Pool' : `the ${trustWord(game)}`}`,
    sub: `${pct(odds)} to be broken up · ${s.left} mo.`,
    tip: bullets(`The ${prosecutor(game)} of ${s.body === CONGRESS ? 'the United States' : s.body} sues to break up ${title}`, `If he wins, ${lose.replace(/^./, (c) => c.toLowerCase())}`, mine ? 'A friendly judge, good counsel and an attorney of your own all help you in court' : 'Papers from you would strengthen his case', 'Click to act'),
    flag: mine ? 'Against you' : null,
    body: (
      <div className="law-case">
        <p className="small">The {prosecutor(game)} of {s.body === CONGRESS ? 'the United States' : s.body} sues to break up {title}. The court rules in {months(s.left)}. If he wins, {lose.replace(/^./, (c) => c.toLowerCase())}.</p>
        <div className="state-actions">
          {moves.filter((m) => !(m === 'settle' && s.what !== 'roads')).map((m) => {
            const why = suitMoveProblem(game, s.id, m);
            const cost = suitMoveCost(game, m);
            const give = m === 'settle' ? roadAtStake(game, s, true) : undefined;
            return (
              <button key={m} className="state-action" disabled={!!why} data-tip={`${give ? `Give up the ${short(game, give)} now, your smallest road there, and keep the rest` : MOVES[m].tip}${why ? ` (${why})` : ''}`} onClick={() => act({ type: 'trustSuit', suit: s.id, move: m })}>
                {MOVES[m].label}{cost ? ` ${formatDollarsCompact(cost)}` : ''}
              </button>
            );
          })}
        </div>
      </div>
    ),
  };
}

const trustMove = (game: RailGameState, m: TrustMove) => (m === 'form' ? `Form a ${trustWord(game)}` : m === 'join' ? 'Join' : 'Leave');

function tradeTile(game: RailGameState, act: Act, kind: WorksKind): ActionTile {
  const t = trustIn(game, kind);
  const trade = tradeOf(game, kind);
  const inIt = !!t && t.cos.some((id) => companiesOf(game).some((c) => c.id === id));
  const mine = trade.cos.filter((x) => x.who === PLAYER).reduce((a, x) => a + x.share, 0);
  const moves: TrustMove[] = !t ? ['form'] : inIt ? ['leave'] : ['join'];
  return {
    id: `trade:${kind}`, icon: 'works', title: t ? t.name : WORKS_SPECS[kind].label, done: inIt,
    sub: t ? `${pct(t.share)} of the trade · prices +${pct(t.lift)}` : `You ${pct(mine)} of the trade`,
    tip: bullets(`${trade.works} works in the trade, ${pct(mine)} of it yours`, t ? `Led by ${combinerName(game, t.by)}` : `No ${trustWord(game).toLowerCase()} in the trade`, t ? `The outcry is ${outcryWord(t.heat)}` : `A ${trustWord(game).toLowerCase()} holds up the price for everyone in the trade, and the more of the trade is in it the higher`, 'Click to act'),
    flag: t && t.heat >= NAMED ? 'The papers are after it' : null,
    body: (
      <div className="law-case">
        <table className="kv report-sheet small">
          <tbody>{trade.cos.slice(0, 8).map((x) => <tr key={x.co.id} className={x.who === PLAYER ? 'you' : ''}><th scope="row">{x.co.name}{t?.cos.includes(x.co.id) ? <span className="quiet"> in the {trustWord(game).toLowerCase()}</span> : null}</th><td className="num">{pct(x.share)}</td></tr>)}</tbody>
        </table>
        {mine > 0 && (
          <div className="state-actions">
            {moves.map((m) => {
              const why = trustProblem(game, kind, m);
              return <button key={m} className="state-action" disabled={!!why} data-tip={`${m === 'form' ? (trustWord(game) === 'Cartel' ? 'Ask the other companies to sign to one price. Some will not' : 'Ask the other companies to put their shares with your trustees. Some will not') : m === 'join' ? 'Your companies go in, and the price goes up with them' : 'Your companies come out, and the price comes down with them'}${why ? ` (${why})` : ''}`} onClick={() => act({ type: 'worksTrust', kind, move: m })}>{trustMove(game, m)}{m === 'form' ? ` ${formatDollarsCompact(trustCost(game))}` : ''}</button>;
            })}
          </div>
        )}
      </div>
    ),
  };
}

/** The states where one man or one pool carries enough for the papers to have named him, or where it is you they mutter about. */
function outcryTiles(game: RailGameState): ActionTile[] {
  return Object.entries(game.outcries ?? {}).filter(([body, o]) => o.share > 0 && (o.named || outcryAtYou(game, body) >= 0.1)).sort((a, b) => b[1].heat - a[1].heat).map(([body, o]) => {
    const h = combinationIn(game, body);
    const mine = outcryAtYou(game, body) > 0;
    return {
      id: `outcry:${body}`, kind: mine ? 'suit' : undefined, icon: 'newspaper' as const, title: `Monopoly, ${shortName(body)}`,
      sub: `${o.who === PLAYER ? 'You' : o.who.startsWith('pool') ? 'The pool' : combinerName(game, o.who).split(' ').at(-1)} ${pct(o.share)} · ${outcryWord(o.heat)}`,
      tip: bullets(`${cap(combinerName(game, o.who))} ${o.who === PLAYER ? 'carry' : 'carries'} ${pct(o.share)} of the freight in ${body}`, `The outcry is ${outcryWord(o.heat)}`, mine ? 'Lower rates, or giving up a road there, quiets it' : hasTrustLaw(game) && 'You may bring in a law against it from the state\'s page', 'Click for the roads'),
      flag: mine && o.named ? 'The papers have named you' : null,
      body: <p className="small">{h ? names(h.roads.map((r) => `the ${short(game, r)}`)).replace(/^t/, 'T') : 'Nobody now'}{h ? `, at ${pct(chargeOf(game, h))} of the ordinary tariff.` : '.'}</p>,
    };
  }).map(({ kind, ...t }) => (kind ? { ...t, kind } : t));
}

function shieldTile(game: RailGameState, act: Act): ActionTile | null {
  const has = shielded(game, PLAYER);
  const st = shieldState(game);
  if (!has && !st) return null;
  const why = shieldProblem(game);
  return {
    id: 'holding-charter', icon: 'charter', title: 'Holding Company', done: has, off: !has && !!why, sub: has ? 'Holds your roads' : formatDollarsCompact(shieldCost(game)),
    tip: bullets(`A company chartered ${st ? `in ${st} ` : ''}to hold the shares of your roads`, 'State attorneys general sue it with much less success', 'From about 1902 the federal courts look for one', has ? null : 'Click to act'),
    body: has ? <p className="small">Your roads sit in it.</p> : (
      <div className="law-case"><div className="state-actions">
        <button className="state-action" disabled={!!why} data-tip={why ?? 'It runs no trains and answers no letters'} onClick={() => act({ type: 'holdingCharter' })}>Charter One in {st} {formatDollars(shieldCost(game))}</button>
      </div></div>
    ),
  };
}

/** One tile to ask rivals into a pool, for the roads of yours that have any. */
function poolTile(game: RailGameState, act: Act): ActionTile | null {
  const roads = controlledBy(game, PLAYER).filter((id) => !poolOf(game, id) && competitors(game, id).some((k) => { const c = game.companies[k.id]?.controller; return c !== PLAYER; }));
  if (!roads.length || game.federal?.passed.includes('interstate')) return null;
  return {
    id: 'propose-pool', icon: 'join', title: 'Propose a Pool', sub: `${roads.length} of your roads`,
    tip: bullets('Ask the roads that compete with yours to charge the ordinary tariff', 'A road hurt by a rate war is readier to come in', 'Together you may be called a monopoly', 'Click to act'),
    body: (
      <div className="law-case">
        {roads.map((id) => {
          const why = proposePoolProblem(game, id);
          const asked = competitors(game, id).filter((k) => game.companies[k.id]!.controller !== PLAYER && !poolOf(game, k.id)).slice(0, 4);
          return (
            <div key={id} className="state-actions">
              <button className="state-action" disabled={!!why} data-tip={bullets(`Ask ${names(asked.map((k) => `the ${short(game, k.id)}${game.companies[k.id]!.controller === BOARD ? '' : ` (${combinerName(game, game.companies[k.id]!.controller)})`}`)) || 'nobody'}`, 'Once a year', why)} onClick={() => act({ type: 'proposePool', railroad: id })}>{short(game, id)}</button>
            </div>
          );
        })}
      </div>
    ),
  };
}

/** Everything about combinations in the Politics drawer: suits, outcries, trusts, pools and the holding company. */
export function MonopoliesPanel({ game, act }: { game: RailGameState; act: Act }) {
  if (!hasBlocs(game)) return null;
  const pool = poolTile(game, act);
  const shield = shieldTile(game, act);
  const words = `Monopolies and ${trustWord(game)}s`;
  const tiles: ActionTile[] = [
    ...(game.trustSuits ?? []).map((s) => suitTile(game, act, s)).sort((a, b) => Number(!!b.flag) - Number(!!a.flag)),
    ...outcryTiles(game),
    ...tradesFor(game).map((k) => tradeTile(game, act, k)),
    ...(pool ? [pool] : []),
    ...(shield ? [shield] : []),
  ];
  if (!tiles.length) return null;
  return (
    <section className="panel politics-tiles">
      <h2>{words}<Help topic="monopolies" /></h2>
      <ActionTiles tiles={tiles} label={words} className="politics-row" menu />
    </section>
  );
}
