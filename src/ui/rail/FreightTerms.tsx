import { useMemo, useState } from 'react';
import { PLAYER } from '../../sim/rail/control';
import { evenerFor, dealFor, type Evener, type FreightAsk, type FreightDeal } from '../../sim/rail/freightTerms';
import {
  asksOf, askTerms, evenOutOdds, evenPlan, evenProblem, evenGain, evenWith, EVEN_CUT, EVEN_DRAWBACK, freightHere, ownerOf, roadsFor, TERM, tradeOfKind, TRADES, worksBy, worksSaid, outOdds, yoursIn,
} from '../../sim/rail/freightSchemes';
import type { Works } from '../../sim/rail/industry';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { rebatesUnlawful } from '../../sim/rail/rebates';
import { formatDollars, formatDollarsCompact } from '../format';
import { bullets } from './ActionTiles';
import { Help, IconButton } from './Icons';

// The works owners' private terms with the roads, from both sides: an owner
// who asks a road of yours for part of his charges back, your own works going
// round the roads, and the agreements of a whole trade.

interface Props { network: Network; game: RailGameState; act: (a: RailAction) => void }

const pct = (x: number) => `${Math.round(x * 100)}%`;
const yearly = (p: number) => pct(1 - Math.pow(1 - p, 12));
const when = (at: number) => `${MONTH_NAMES[at % 12]} ${Math.floor(at / 12)}`;
const signed = (x: number) => <span className={x >= 0 ? 'up' : 'down'}>{x >= 0 ? '+' : '−'}{formatDollarsCompact(Math.abs(x))}</span>;
const roadShort = (network: Network, id: string) => network.railroads.get(id)?.short ?? id;
const start = (s: string) => s.replace(/^./, (m) => m.toUpperCase());

/** The man an owner is, where he has a name. */
const manOf = (network: Network, game: RailGameState, id: number): string | undefined => {
  const w = worksBy(game, id);
  const who = w && ownerOf(game, w);
  return who ? network.scenario.barons.find((b) => b.id === who)?.name : undefined;
};

/** What an owner asks of your road, with a button for each answer. */
function Answers({ network, game, act, ask }: Props & { ask: FreightAsk }) {
  const t = useMemo(() => askTerms(game, ask), [game, ask]);
  if (!t) return null;
  const road = roadShort(network, ask.railroad);
  const rival = ask.rival ? roadShort(network, ask.rival) : undefined;
  return (
    <>
      <dl className="works-ask-terms small">
        <div><dt>Pays the railroads</dt><dd>{formatDollars(t.bill)} a month</dd></div>
        <div><dt>Of it to your {road}</dt><dd>{pct(t.now)}</dd></div>
        <div><dt>Asks for</dt><dd>{pct(ask.cut)} back</dd></div>
        <div><dt>{rival ? `The ${rival} offers` : 'Another road'}</dt><dd>{rival ? (ask.bid ? `${pct(ask.bid)} back` : 'nothing back') : 'None has written'}</dd></div>
      </dl>
      <div className="freight-cuts" role="group" aria-label="Your answer">
        {t.cuts.map(({ cut, gain }) => cut < (ask.bid ?? 0) - 1e-9 ? (
          <button key={cut} type="button" className="secondary" disabled data-tip={`The ${rival} offers more already`}><strong>{pct(cut)}</strong><span className="small">Too little</span></button>
        ) : (
          <button key={cut} type="button" className="secondary" onClick={() => act({ type: 'freightAnswer', id: ask.id, cut })}
            data-tip={bullets(`Your ${road} would keep about ${formatDollars(Math.abs(gain))} a year ${gain >= 0 ? 'more' : 'less'} than if you refused, after the cost of hauling it`, rival && `The ${rival} may better it`, !rival && cut < ask.cut - 0.06 && 'He may call it an insult')}>
            <strong>{pct(cut)}</strong><span className="small">{signed(gain)} a year</span>
          </button>
        ))}
      </div>
    </>
  );
}

/** An owner of works waits on you: for terms from your road, or for you to come into an agreement of his trade. */
export function FreightAskModal({ network, game, act, ask, onLater }: Props & { ask: FreightAsk; onLater: () => void }) {
  const w = worksBy(game, ask.works);
  const more = asksOf(game).length - 1;
  if (!w) return null;
  const who = worksSaid(game, w);
  const man = manOf(network, game, ask.works);
  const later = <button className="link small" onClick={onLater}>Decide later{more > 0 ? ` (${more} more waiting)` : ''}</button>;
  if (ask.even) {
    const { trade, drawback } = ask.even;
    const { men, goods } = TRADES[trade];
    const t = evenWith(game, ask, true);
    const without = evenWith(game, ask, false).enough;
    const mine = yoursIn(game, { roads: Object.keys(t.roads), works: t.works });
    const gains = [
      ...mine.roads.map((id) => ({ who: `Your ${roadShort(network, id)}`, sum: evenGain(game, ask, t, id) })),
      ...(mine.works.length ? [{ who: 'Your works', sum: evenGain(game, ask, t) }] : []),
    ];
    return (
      <div className="modal-back" role="presentation">
        <div className="modal works-ask" role="dialog" aria-modal="true" aria-labelledby="freight-ask-title">
          <p className="label">In private{man ? ` · ${man}` : ''}</p>
          <h2 id="freight-ask-title">An Agreement of the {start(men)} <Help topic="freightSchemes" /></h2>
          <p className="small">{start(who)} asks {mine.roads.length ? `your ${mine.roads.map((id) => roadShort(network, id)).join(' and ')}` : 'your works'} to come in. The {goods} would be shared out among the roads, and none of them would cut its rates.</p>
          <dl className="works-ask-terms small">
            {Object.entries(t.roads).sort((a, b) => b[1] - a[1]).map(([id, part]) => <div key={id}><dt>{roadShort(network, id)}{mine.roads.includes(id) ? ', yours' : ''}</dt><dd>{pct(part)} of the freight</dd></div>)}
            {gains.map((g) => <div key={`g${g.who}`}><dt data-tip={bullets('On the freight of the trade, after the cost of hauling it', 'What it saves in rate cutting on the rest of the traffic comes on top')}>{g.who} would {g.sum >= 0 ? 'gain' : 'lose'}</dt><dd className={g.sum >= 0 ? 'up' : 'down'}>{formatDollarsCompact(Math.abs(g.sum))} a year</dd></div>)}
            <div><dt>Works in it</dt><dd>{t.works.length}{mine.works.length ? `, ${mine.works.length} yours` : ''}</dd></div>
            <div><dt>The works get back</dt><dd>{pct(EVEN_CUT)}{drawback ? `, and ${pct(drawback)} of what other shippers pay` : ''}</dd></div>
            <div><dt>Comes out within a year</dt><dd>{yearly(evenOutOdds({ drawback }))}</dd></div>
          </dl>
          <div className="modal-actions">
            <button className="primary" onClick={() => act({ type: 'evenAnswer', id: ask.id, yes: true })}>Come in</button>
            <button className="secondary" data-tip={without ? 'They will sign without you' : 'It cannot be done without you'} onClick={() => act({ type: 'evenAnswer', id: ask.id, yes: false })}>Refuse</button>
            {later}
          </div>
        </div>
      </div>
    );
  }
  const rival = ask.rival ? roadShort(network, ask.rival) : undefined;
  return (
    <div className="modal-back" role="presentation">
      <div className="modal works-ask" role="dialog" aria-modal="true" aria-labelledby="freight-ask-title">
        <p className="label">The {roadShort(network, ask.railroad)} · In private{man ? ` · ${man}` : ''}</p>
        <h2 id="freight-ask-title">{start(who)} Wants a Rebate <Help topic="freightSchemes" /></h2>
        <p className="small">For {pct(ask.cut)} of its charges back, it would send all its freight by your road for {TERM / 12} years.{rival && ask.bid ? ` It lays a letter from the ${rival} on your desk.` : ''}</p>
        <Answers network={network} game={game} act={act} ask={ask} />
        <div className="modal-actions">
          <button className="secondary" data-tip={rival && ask.bid ? `It takes the ${rival}'s offer` : 'It has nobody else to go to'} onClick={() => act({ type: 'freightAnswer', id: ask.id, cut: 0 })}>Refuse</button>
          {later}
        </div>
      </div>
    </div>
  );
}

/** The bargain a works ships under, on whichever side of it you are. */
function Bargain({ network, game, act, deal }: Props & { deal: FreightDeal }) {
  const mine = deal.works > 0;
  const w = worksBy(game, deal.works);
  const road = roadShort(network, deal.railroad);
  return (
    <div className="art">
      <p className="small"><strong>{mine ? `The ${road} pays ${pct(deal.cut)} back` : `${w ? start(worksSaid(game, w)) : 'A works'}, ${pct(deal.cut)} back`}</strong> until {when(deal.until)}</p>
      <p className="quiet small">
        {deal.last ? (mine ? `${formatDollars(deal.last.paid)} last month. ` : `Last month the road kept ${formatDollars(deal.last.kept)} and paid back ${formatDollars(deal.last.paid)}. `) : ''}
        {formatDollars(deal.paid)} in all. About a {yearly(outOdds(game, deal))} chance a year it comes out.
      </p>
      <button type="button" className="secondary small" data-tip={mine ? 'The road will not deal with it again for three years' : 'It will look for another road'} onClick={() => act({ type: 'freightEnd', id: deal.id })}>End the bargain</button>
    </div>
  );
}

/** An agreement of a trade you are in or know of. */
export function EvenerCard({ network, game, act, evener: e }: Props & { evener: Evener }) {
  const mine = yoursIn(game, { roads: Object.keys(e.roads), works: e.works });
  const you = mine.roads.length + mine.works.length > 0;
  return (
    <div className="pool-card">
      <p className="small" data-tip={bullets('No road in it cuts its rates', `Its ${e.works.length} works get ${pct(e.cut)} of their charges back`, !!e.drawback && `They get ${pct(e.drawback)} of what other shippers pay as well`, you && `About a ${yearly(evenOutOdds(e))} chance a year it comes out`)}>
        <strong>The {TRADES[e.trade].men}&rsquo; agreement</strong>, {Object.entries(e.roads).sort((a, b) => b[1] - a[1]).map(([id, x]) => `${roadShort(network, id)} ${pct(x)}`).join(', ')}, until {when(e.until)}.
      </p>
      {you && <div className="pool-actions"><button type="button" className="secondary" disabled={game.finished} onClick={() => act({ type: 'evenLeave', id: e.id })}>Leave it</button></div>}
    </div>
  );
}

/** Your works' private terms with the roads: whom it can go to, their letters, and the agreement of its trade. */
export function WorksFreight({ network, game, act, works: w }: Props & { works: Works }) {
  const [drawback, setDrawback] = useState(false);
  const got = useMemo(() => roadsFor(game, w.id), [game, w.id]);
  const trade = tradeOfKind(w.kind);
  const plan = useMemo(() => (trade ? evenPlan(game, trade) : null), [game, trade]);
  if (!freightHere(game) || !got) return null;
  const deal = dealFor(game, w.id);
  const evener = evenerFor(game, w.id);
  const { rows, look } = got;
  const problem = evenProblem(game, w.id, plan);
  if (!deal && !evener && !rows.length) return null;
  const best = Math.max(0, ...rows.map((r) => r.letter ?? 0));
  return (
    <section className="works-freight">
      <h4 className="label">Private terms with the roads <Help topic="freightSchemes" /></h4>
      {deal && <Bargain network={network} game={game} act={act} deal={deal} />}
      {evener && <EvenerCard network={network} game={game} act={act} evener={evener} />}
      {!deal && !evener && (
        <table className="accounts report-table freight-roads">
          <thead><tr><th>Road</th><th className="num" data-tip="Its part of what the works pays now, and the part it could have if the works sent it everything">Carries</th><th className="num" data-tip="What its letter would save the works a year">Offers</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => {
              const shown = rows.some((x) => x.road !== r.road && (x.letter ?? 0) > 0);
              const gain = r.letter ? 12 * (look.on(r.road, r.letter).net - look.plan.net) : 0;
              const name = roadShort(network, r.road);
              return (
                <tr key={r.road}>
                  <td>{name}{game.companies[r.road]?.controller === PLAYER ? ' (yours)' : ''}</td>
                  <td className="num">{Math.round(100 * r.could) > Math.round(100 * r.now) ? `${Math.round(100 * r.now)} to ${pct(r.could)}` : pct(r.now)}</td>
                  <td className="num">{r.letter ? <>{pct(r.letter)}, {signed(gain)}</> : '—'}</td>
                  <td className="freight-act">
                    {r.letter ? <button type="button" className={r.letter >= best ? 'primary small' : 'secondary small'} data-tip={bullets(`All the freight it can carry for ${TERM / 12} years`, `${pct(r.letter)} of the charges back, in secret`, rebatesUnlawful(game) && 'It is a crime under the Interstate Commerce Act')} onClick={() => act({ type: 'freightSign', works: w.id, railroad: r.road })}>Sign</button> : null}
                    {(!r.letter || (shown && !r.problem)) && <button type="button" className="secondary small" disabled={!!r.problem} data-tip={r.problem ?? (shown ? 'Show it the best letter you have from another road' : 'Ask what it would pay back for all your freight')} onClick={() => act({ type: 'freightAsk', works: w.id, railroad: r.road })}>{shown ? 'Show letter' : 'Ask'}</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {trade && !evener && (
        <div className="freight-even">
          <IconButton icon="join" text={`Get up an agreement of the ${TRADES[trade].men}`} disabled={!!problem} label={`Get up an agreement of the ${TRADES[trade].men} with the railroads`}
            tip={problem ?? bullets(`Share the ${TRADES[trade].goods} out among the ${plan!.roads.map((r) => `${roadShort(network, r.road)} ${pct(r.part)}`).join(', ')}`, 'No road in it cuts its rates', `Every works in it gets ${pct(EVEN_CUT)} of its charges back`, 'Some of them may say no, and you can ask once a year', `About a ${yearly(evenOutOdds({ drawback: drawback ? EVEN_DRAWBACK : undefined }))} chance a year it comes out`)}
            onClick={() => act({ type: 'evenAsk', works: w.id, ...(drawback ? { drawback: true } : {}) })} />
          {!problem && <label className="small" data-tip={bullets('Fewer roads will stand for it', 'It is far likelier to come out, and does your name twice the harm')}><input type="checkbox" checked={drawback} onChange={(e) => setDrawback(e.target.checked)} /> With a drawback, {pct(EVEN_DRAWBACK)} of what every other shipper pays</label>}
        </div>
      )}
    </section>
  );
}

/** Works owners' bargains with a road of yours, and those who wait for an answer. */
export function RoadFreight({ network, game, act, railroad }: Props & { railroad: string }) {
  const deals = (game.freight?.deals ?? []).filter((d) => d.railroad === railroad);
  const asks = asksOf(game, railroad).filter((a) => !a.even);
  return (
    <>
      {asks.map((a) => {
        const w = worksBy(game, a.works);
        return w && (
          <div className="art" key={`a${a.id}`}>
            <p className="small"><strong>{start(worksSaid(game, w))}</strong> asks for {pct(a.cut)} back.</p>
            <Answers network={network} game={game} act={act} ask={a} />
            <button type="button" className="secondary small" onClick={() => act({ type: 'freightAnswer', id: a.id, cut: 0 })}>Refuse</button>
          </div>
        );
      })}
      {deals.map((d) => <Bargain key={d.id} network={network} game={game} act={act} deal={d} />)}
    </>
  );
}
