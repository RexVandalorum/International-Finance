import { useState, type ReactNode } from 'react';
import { BID_KEEP, bidCost, bidOdds, bidProblem, BOSS_TRAITS, BOSSES, bossPrice, isMine, retainProblem } from '../../sim/rail/bosses';
import { BLOCS, blocTip } from '../../sim/rail/blocs';
import { ROLE_TITLE } from '../../sim/rail/members';
import { officialById, officialPrice } from '../../sim/rail/charters';
import { PLAYER } from '../../sim/rail/control';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { PARTIES } from '../../sim/rail/parties';
import { bossMen, ownerOf, politicianFaces, politiciansIn, recordOf, standingOf, type Politician, type PolMoney, type Standing } from '../../sim/rail/politicians';
import type { PaintedPortrait } from '../../sim/rail/portraitDesign';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact } from '../format';
import { DEEDS, keepProblem, manPrice, ONE_VOTE, openBill, payManOdds, payManProblem, PAY_NOTORIETY, PROMISE_MONTHS, promiseProblem, reachable, wouldLike } from '../../sim/rail/politicalMemory';
import { FAVOURS, favourCost } from '../../sim/rail/favours';
import { Likeness } from '../paint/Likeness';
import { politicianPainting } from '../paint/politicianPaintings';

const TEMPER_TIP = {
  venal: 'Takes money and stays bought',
  ambitious: 'Goes where the public goes, and where his career goes',
  principled: 'Not for sale. Votes his mind and his district',
} as const;

const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const when = (at: number) => `${MONTHS[at % 12]} ${Math.floor(at / 12)}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** His painting where history left one, your own likeness where the office is yours, or a face that suits his name. */
function Face({ game, face, p, size }: { game: RailGameState; face: PaintedPortrait | undefined; p: Politician; size: number }) {
  if (p.kind === 'you') return game.player ? <Likeness p={game.player.portrait} size={size} mount={false} label="" /> : null;
  const painting = p.kind === 'boss' ? politicianPainting(p.id) : undefined;
  return <Likeness {...(painting ? { illustration: painting } : {})} p={{ ...DEFAULT_PORTRAIT, ...(face ? { painted: face } : {}) }} size={size} mount={false} label="" />;
}

/** The buttons for a boss: take him on, let him go, or bid to have him back. */
function BossActions({ game, act, id }: { game: RailGameState; act: (a: RailAction) => void; id: string }) {
  const sold = game.bosses?.sold[id];
  if (isMine(game, id)) return <button className="bill-move" data-tip="Stop paying him" onClick={() => act({ type: 'boss', id, retain: false })}>Let Go</button>;
  if (sold) {
    if (!sold.defected || sold.tried) return null;
    const why = bidProblem(game, id, 'better');
    return (
      <button className="bill-move" disabled={!!why} data-tip={`Bid ${formatDollars(bidCost(game, id, 'better'))} for a ${Math.round(bidOdds(game, id, 'better') * 100)}% chance he comes back. If not he keeps ${formatDollars(Math.round(bidCost(game, id, 'better') * BID_KEEP))}. One bid only.${why ? ` (${why})` : ''}`}
        onClick={() => act({ type: 'bossBid', id, tier: 'better' })}>Buy Back</button>
    );
  }
  const why = retainProblem(game, id);
  return <button className="bill-move" disabled={!!why} data-tip={why ?? 'Warms his house, pushes its bills your way, helps your men in close races'} onClick={() => act({ type: 'boss', id, retain: true })}>Retain</button>;
}

/** The moves on one man: pay him, give him your word, or keep it. */
function ManActions({ game, act, body, p }: { game: RailGameState; act: (a: RailAction) => void; body: string; p: Politician }) {
  if (!reachable(game, body, p.id)) return null;
  const promise = recordOf(game, p).promise;
  const see = (move: 'pay' | 'promise' | 'keep') => act({ type: 'seeMan', body, id: p.id, move });
  const no = (why: string | null) => (why ? ` (${why})` : '');
  const pay = payManProblem(game, body, p.id);
  const price = manPrice(game, body, p);
  const bill = openBill(game, body);
  const now = p.kind === 'member' && bill ? ` He comes over on the bill now before the house, about +${Math.round(ONE_VOTE * 100 * (p.title === ROLE_TITLE.member ? 1 : 2))} to your side.` : '';
  const odds = Math.round(payManOdds(game, body, p) * 100);
  const like = promise?.what ?? wouldLike(game, p);
  const cost = favourCost(game, body, like);
  const from = FAVOURS[like].road ? ', from your road' : '';
  const keep = keepProblem(game, body, p.id);
  const word = promiseProblem(game, body, p.id);
  return (
    <div className="pol-actions" role="group" aria-label={`What you can do with ${p.name}`}>
      <button className="bill-move danger" disabled={!!pay} onClick={() => see('pay')}
        data-tip={p.temper === 'principled' ? 'He is not for sale.' : `Pay him ${formatDollars(price)} to be your man for ${p.temper === 'venal' ? 'two years' : 'a year'}. Notoriety +${PAY_NOTORIETY}, and it may come out later.${odds < 100 ? ` ${odds}% chance he takes it. If not he keeps nothing.` : ''}${now}${no(pay)}`}>Pay {formatDollarsCompact(price)}</button>
      {promise ? (
        <button className="bill-move" disabled={!!keep} onClick={() => see('keep')}
          data-tip={`${FAVOURS[like].label}, ${formatDollars(cost)}${from}. He waits until ${when(promise.due)}. Keep your word and he is grateful for years. Break it and he works against you.${no(keep)}`}>Keep Promise</button>
      ) : (
        <button className="bill-move" disabled={!!word} onClick={() => see('promise')}
          data-tip={`Promise him ${FAVOURS[like].label.replace(/^A/, 'a')}. Nothing to pay now, and ${formatDollars(cost)}${from} within ${PROMISE_MONTHS} months. He votes with you while he waits.${now}${no(word)}`}>Promise</button>
      )}
    </div>
  );
}

function payer(game: RailGameState, m: PolMoney): string {
  return m.by === PLAYER ? 'You' : worldOf(game).scenario.barons.find((b) => b.id === m.by)?.name ?? 'A rival';
}

/** Everything known of one man. */
function Dossier({ game, act, body, p, id, face, onState }: { face: PaintedPortrait | undefined; game: RailGameState; act: (a: RailAction) => void; body: string; p: Politician; id: string; onState?: (() => void) | undefined }) {
  const boss = p.kind === 'boss' ? BOSSES[p.id]! : undefined;
  const sold = boss && game.bosses?.sold[p.id];
  const standing = standingOf(game, body, p);
  const owner = ownerOf(game, body, p);
  const record = recordOf(game, p);
  const official = officialById(game, p.id);
  const men = boss ? bossMen(game, p.id) : [];
  const rows: { label: string; value: ReactNode; tip?: string }[] = p.kind === 'you' ? [] : [
    { label: 'With you', value: <span className={standing.tone}>{standing.word}</span>, tip: standing.tip },
    ...(p.kind !== 'owed' ? [{ label: 'Owned by', value: owner?.text ?? (p.temper === 'principled' ? 'Nobody, and not for sale' : 'Nobody'), tip: 'Whoever pays him now, or the boss he answers to' }] : []),
    ...(sold ? [{ label: 'Bound for', value: `${sold.months} more month${sold.months === 1 ? '' : 's'}`, tip: 'How long he stays with your rival' }] : []),
    ...(boss ? [{ label: 'His price', value: `${formatDollars(bossPrice(game, p.id))} a month` }]
      : official && p.temper !== 'principled' ? [{ label: 'His price', value: `about ${formatDollarsCompact(officialPrice(game, official))}`, tip: 'What he takes to see a charter through. You can offer it while one of yours is before the legislature' }] : []),
    ...(p.party && PARTIES[p.party] ? [{ label: 'Party', value: PARTIES[p.party]!.name }] : []),
    ...(p.bloc ? [{ label: 'Votes with', value: BLOCS[p.bloc].plural, tip: blocTip(game, p.bloc) }] : []),
    ...(p.temper ? [{ label: 'Nature', value: cap(p.temper), tip: TEMPER_TIP[p.temper] }] : []),
    ...(p.home ? [{ label: 'Sits for', value: p.home }] : []),
    ...(p.since ? [{ label: boss ? 'In charge since' : 'Seated', value: p.since }] : []),
    ...(boss ? [{ label: 'His men here', value: men.length ? men.join(', ') : 'None you know by name', tip: 'Members who look to him' }] : []),
  ];
  const votes = [...(record.votes ?? [])].reverse();
  const money = [...(record.money ?? [])].reverse();
  const deeds = [...(record.deeds ?? [])].reverse();
  return (
    <div className="pol-sheet" id={id} role="region" aria-label={p.name}>
      <div className="pol-sheet-head">
        <Face game={game} face={face} p={p} size={92} />
        <div className="pol-sheet-facts">
          <strong className="pol-sheet-name">{p.name}</strong>
          <span className="quiet small">{p.title}{onState && <>, <button type="button" className="link" data-tip="Open its page" onClick={onState}>{body}</button></>}</span>
          {boss && <p className="small">{boss.blurb}</p>}
          {boss && <p className="pol-tags">{boss.traits.map((t) => <span key={t} className={`tag trait ${t}`} data-tip={BOSS_TRAITS[t].tip}>{BOSS_TRAITS[t].label}</span>)}</p>}
          {rows.length > 0 && (
            <table className="kv report-sheet pol-facts"><tbody>
              {rows.map((r) => <tr key={r.label} data-tip={r.tip}><th scope="row">{r.label}</th><td>{r.value}</td></tr>)}
            </tbody></table>
          )}
          <ManActions game={game} act={act} body={body} p={p} />
          {boss && <BossActions game={game} act={act} id={p.id} />}
        </div>
      </div>
      {deeds.length > 0 && (
        <>
          <h4 data-tip="Kindness fades in a few years. An injury takes twice as long">What He Remembers</h4>
          <ul className="plain pol-record">
            {deeds.map((d, i) => (
              <li key={i}>
                <span className="quiet small">{when(d.at)}</span>
                <span>{DEEDS[d.kind].text}</span>
                <span className={DEEDS[d.kind].weight > 0 ? 'up' : 'down'}>{DEEDS[d.kind].weight > 0 ? 'For you' : 'Against you'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {p.kind !== 'you' && p.kind !== 'owed' && !boss && (
        <>
          <h4>{p.kind === 'governor' ? 'Bills Signed and Vetoed' : 'Voting Record'}</h4>
          {votes.length === 0 ? <p className="quiet small">Nothing on record yet.</p> : (
            <ul className="plain pol-record">
              {votes.map((v, i) => (
                <li key={i}>
                  <span className="quiet small">{when(v.at)}</span>
                  <span>{v.what}</span>
                  <span className={v.want ? (v.aye === (v.want === 1) ? 'up' : 'down') : ''}
                    data-tip={v.want ? (v.aye === (v.want === 1) ? 'Your way' : 'Against you') : 'A rival\'s charter'}>{v.gov ? (v.aye ? 'Signed' : 'Vetoed') : v.aye ? 'Aye' : 'Nay'}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {p.kind !== 'you' && (
        <>
          <h4 data-tip="What you know of. You always know what you paid">Money Taken</h4>
          {money.length === 0 ? <p className="quiet small">None that anyone can prove.</p> : (
            <ul className="plain pol-record">
              {money.map((m, i) => (
                <li key={i}>
                  <span className="quiet small">{m.from !== undefined && m.from !== m.at ? `${when(m.from)} to\n${when(m.at)}` : when(m.at)}</span>
                  <span>{payer(game, m)}<span className="quiet small"> {m.what}</span></span>
                  <span>{m.out && <span className="tag sold" data-tip="It came out in the papers">Exposed</span>}{m.refused && <span className="tag sold" data-tip="He turned it down and told the papers">Refused</span>} {m.amount > 0 ? formatDollarsCompact(m.amount) : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/** One man as a portrait tile, which opens on what is known of him. Where men of many states are shown together, the tile names his. */
export function PolTile({ game, act, body, p, standing: s, face, on, toggle, sheet, onState }: {
  game: RailGameState; act: (a: RailAction) => void; body: string; p: Politician; standing: Standing; face: PaintedPortrait | undefined;
  on: boolean; toggle: () => void; sheet: string; onState?: () => void;
}) {
  const party = p.party ? PARTIES[p.party] : undefined;
  return (
    <>
      <button className={`pol-tile${on ? ' open' : ''}`} aria-expanded={on} aria-controls={on ? sheet : undefined} onClick={toggle}>
        <Face game={game} face={face} p={p} size={46} />
        <span className="pol-tile-text">
          <strong>{p.name}</strong>
          <span className="quiet small">{party && <i className="member-party" style={{ background: party.color }} data-tip={party.name} />}{p.bloc && p.title === ROLE_TITLE.member ? BLOCS[p.bloc].one : p.title}{onState && `, ${body}`}</span>
          <span className={`small pol-standing ${s.tone}`} data-tip={s.tip}>{s.word}</span>
        </span>
      </button>
      {on && <Dossier game={game} act={act} body={body} p={p} id={sheet} face={face} onState={onState} />}
    </>
  );
}

/** The men who run a state as portrait tiles. A tile opens on what is known of the man. */
export function Politicians({ game, act, body }: { game: RailGameState; act: (a: RailAction) => void; body: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const list = politiciansIn(game, body);
  if (!list.length) return null;
  const faces = politicianFaces(game, body, list);
  return (
    <>
      <h3 data-tip="The men whose names matter here. Everyone else is counted by party and bloc">Politicians</h3>
      <div className="pol-tiles" role="group" aria-label={`Politicians of ${body}`}>
        {list.map((p) => (
          <PolTile key={p.key} game={game} act={act} body={body} p={p} standing={standingOf(game, body, p)} face={faces[p.key]?.portrait}
            on={open === p.key} toggle={() => setOpen(open === p.key ? null : p.key)} sheet="pol-sheet" />
        ))}
      </div>
    </>
  );
}
