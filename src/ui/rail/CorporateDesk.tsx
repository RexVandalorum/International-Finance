import { SHELL_MARKUPS } from '../../sim/rail/building';
import { GAUGE_NAME, REGAUGE_MONTHS, regaugeProblem, regaugeQuote } from '../../sim/rail/gauge';
import { mergerNames, nameProblem, shortName } from '../../sim/rail/merger';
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
