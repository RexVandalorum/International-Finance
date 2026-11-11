import { useState } from 'react';
import { Help } from './Icons';
import { SHELL_MARKUPS } from '../../sim/rail/building';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { GAUGE_NAME, REGAUGE_MONTHS, regaugeProblem, regaugeQuote } from '../../sim/rail/gauge';
import { MERGER_PREMIUM, mergerProblem, mergerTerms, type MergerPayment, mergerNames, nameProblem, shortName } from '../../sim/rail/merger';
import { routeMiles, type Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { shellActive } from '../../sim/rail/shell';
import type { Gauge } from '../../sim/rail/types';
import { formatDollars } from '../format';
import { MARKUP_RISK } from './FinanceDesk';
import { GAUGE_LABEL } from './selection';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Who takes the contract for upgrades, works and gauge changes: honest builders or your own company. */
export function ShellChoice({ game, markup, setMarkup }: { game: RailGameState; markup: string; setMarkup: (m: string) => void }) {
  if (!shellActive(game)) return null;
  return (
    <>
      <label className="road-pick">Contracts go to
        <select value={markup ? 'shell' : ''} onChange={(e) => setMarkup(e.target.value === 'shell' ? '5' : '')}>
          <option value="">Ordinary builders, at cost</option>
          <option value="shell">{game.shell!.name}</option>
        </select>
      </label>
      {markup && (
        <label className="road-pick">Markup
          <select value={markup} onChange={(e) => setMarkup(e.target.value)}>
            {Object.entries(SHELL_MARKUPS).map(([m, x]) => (
              <option key={m} value={m}>{m}% over cost: keep {pct(1 - 1 / x)}, {MARKUP_RISK[m] ?? ''}</option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}

/** Change the whole road to another gauge. */
export function GaugeDesk({ network, game, railroad, act, markup }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; markup: string }) {
  const rr = network.railroads.get(railroad)!;
  const going = game.regauges?.find((r) => r.railroad === railroad);
  const factor = markup ? SHELL_MARKUPS[markup]! : 1;
  const quote = Math.round(regaugeQuote(game, railroad) * factor);
  const neighbours = (g: Gauge) => [...network.railroads.values()].filter((o) => o.id !== railroad && o.gauge === g && o.segments.some((s) => rr.segments.some((t) => t.from === s.from || t.from === s.to || t.to === s.from || t.to === s.to))).map((o) => o.short);
  return (
    <div className="works">
      <p className="quiet small">The {rr.short} runs on <strong>{GAUGE_LABEL[rr.gauge]}</strong>. Freight changing to a road of another gauge has to be unloaded and reloaded, so through shippers avoid it. Changing over takes {REGAUGE_MONTHS} months of preparation, paid from the treasury, and then a single day when every mile of rail is moved.</p>
      {going ? (
        <>
          <p>Changing to {GAUGE_NAME[going.gauge]}{going.markup ? `, by ${game.shell?.name ?? 'your company'}` : ''}.</p>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((going.spent / going.cost) * 100)}>
            <span style={{ width: `${(going.spent / going.cost) * 100}%` }} />
          </div>
          <p className={`small ${going.stalled ? 'down' : 'quiet'}`}>{going.stalled ? 'Stopped: the contractors want paying. ' : ''}{formatDollars(going.spent)} of {formatDollars(going.cost)}.</p>
        </>
      ) : (
        <ul className="plain work-list">
          {(Object.keys(GAUGE_LABEL) as Gauge[]).filter((g) => g !== rr.gauge).map((g) => {
            const problem = regaugeProblem(game, railroad, g, markup || undefined);
            const joins = neighbours(g);
            return (
              <li key={g}>
                <div><strong>{GAUGE_LABEL[g]}</strong></div>
                <p className="quiet small">{joins.length ? `Cars would run straight through to the ${joins.join(', ')}.` : 'No road it meets runs on this gauge.'}</p>
                <div className="pool-actions">
                  <button className="link small" disabled={!!problem} title={problem ?? undefined} onClick={() => act({ type: 'regauge', railroad, gauge: g, ...(markup ? { markup } : {}) })}>
                    Change over ({formatDollars(quote)}, {routeMiles(rr).toLocaleString('en-US')} miles)
                  </button>
                  {problem && <span className="quiet small">{problem}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** One of your roads buys another of yours. */
export function MergerDesk({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const others = controlledBy(game, PLAYER).filter((id) => id !== railroad && game.companies[id]!.receivership === 0);
  const [target, setTarget] = useState(() => others.find((id) => !mergerProblem(game, railroad, id, 'shares')) ?? others[0] ?? '');
  const [payment, setPayment] = useState<MergerPayment>('shares');
  const [name, setName] = useState('');
  const rr = network.railroads.get(railroad)!;
  const pick = others.includes(target) ? target : others[0] ?? '';
  if (!pick) return <p className="quiet small">You run no other road for the {rr.short} to buy. Win control of another and you can fold it into this one.</p>;
  const z = network.railroads.get(pick)!;
  const terms = mergerTerms(game, railroad, pick)!;
  const problem = mergerProblem(game, railroad, pick, payment);
  const b = game.companies[railroad]!;
  const t = game.companies[pick]!;
  const mineBefore = (game.holdings[railroad] ?? 0) / b.shares;
  const nameWhy = name.trim() ? nameProblem(game, railroad, name) : null;
  return (
    <div className="works">
      <h3>Buy a Road<Help topic="merger" /></h3>
      <p className="quiet small">The {rr.short} buys out every shareholder of another road you run, at {pct(MERGER_PREMIUM)} over the market. It takes the track, the treasury and the bonds, and the other company ceases to exist. Paying in cash comes out of the {rr.short}'s treasury and pays you for your own shares too, which the papers will notice. Paying in shares prints new {rr.short} stock and dilutes your hold on it. Where both roads run between the same two cities, the map keeps one line and the second road's rails become its second track.</p>
      <div className="contract">
        <label>Road to buy
          <select value={pick} onChange={(e) => setTarget(e.target.value)}>
            {others.map((id) => <option key={id} value={id}>{network.railroads.get(id)!.name} · {routeMiles(network.railroads.get(id)!)} miles</option>)}
          </select>
        </label>
        <label>Pay in
          <select value={payment} onChange={(e) => setPayment(e.target.value as MergerPayment)}>
            <option value="shares">{rr.short} shares</option>
            <option value="cash">Cash from the treasury</option>
          </select>
        </label>
      </div>
      <table className="kv">
        <tbody>
          <tr><th>{z.short} shares</th><td>{t.shares.toLocaleString('en-US')} at ${t.price.toFixed(2)}, offered ${terms.perShare.toFixed(2)}</td></tr>
          <tr><th>Price</th><td>{formatDollars(terms.price)}</td></tr>
          {payment === 'cash' ? (
            <>
              <tr><th>{rr.short} treasury</th><td>{formatDollars(b.treasury)}</td></tr>
              <tr><th>Paid to you</th><td>{formatDollars(terms.toYou)}</td></tr>
            </>
          ) : (
            <>
              <tr><th>Exchange</th><td>{terms.ratio.toFixed(2)} {rr.short} shares for each {z.short} share</td></tr>
              <tr><th>New shares</th><td>{terms.newShares.toLocaleString('en-US')}</td></tr>
              <tr><th>Your hold on the {rr.short}</th><td>{pct(mineBefore)} now, {pct(terms.yourStakeAfter)} after</td></tr>
            </>
          )}
          <tr><th>Debts taken on</th><td>{formatDollars(t.bonds)} in bonds</td></tr>
          <tr><th>Track gained</th><td>{routeMiles(z).toLocaleString('en-US')} miles</td></tr>
        </tbody>
      </table>
      {payment === 'shares' && terms.yourStakeAfter < 0.5 && mineBefore >= 0.5 && <p className="down small">You would no longer hold a majority of the {rr.short}.</p>}
      <NamePicker game={game} buyer={railroad} target={pick} keep={rr.name} name={name} setName={setName} />
      <div className="pool-actions">
        <button className="primary" disabled={!!problem || !!nameWhy} title={problem ?? nameWhy ?? undefined} onClick={() => { act({ type: 'absorb', buyer: railroad, target: pick, payment, ...(name.trim() ? { name } : {}) }); setName(''); }}>Buy the {z.short}</button>
      </div>
      {problem && <p className="quiet small">{problem}</p>}
    </div>
  );
}

/** The joined road keeps its name, takes one of up to three made from the two, or one of your own. */
export function NamePicker({ game, buyer, target, keep, name, setName }: { game: RailGameState; buyer: string; target: string; keep: string; name: string; setName: (n: string) => void }) {
  const ideas = mergerNames(game, buyer, target);
  const own = !!name.trim() && !ideas.includes(name);
  const why = name.trim() ? nameProblem(game, buyer, name) : null;
  return (
    <fieldset className="name-picker">
      <legend>The joined road's name</legend>
      <label className="check small"><input type="radio" name={`name-${buyer}`} checked={!name.trim()} onChange={() => setName('')} /> Keep {keep}</label>
      {ideas.map((n) => (
        <label key={n} className="check small"><input type="radio" name={`name-${buyer}`} checked={name === n} onChange={() => setName(n)} /> {n}</label>
      ))}
      <label className="check small own-name">
        <input type="radio" name={`name-${buyer}`} checked={own} onChange={() => setName(own ? name : ' ')} />
        <span>A name of your own</span>
        <input type="text" maxLength={60} value={own ? name : ''} placeholder="Atlantic and Great Western Railroad" onFocus={() => { if (!own) setName(' '); }} onChange={(e) => setName(e.target.value || ' ')} />
      </label>
      {name.trim() && <p className={`small ${why ? 'down' : 'quiet'}`}>{why ?? `On the map and the tape it will read "${shortName(name)}".`}</p>}
    </fieldset>
  );
}
