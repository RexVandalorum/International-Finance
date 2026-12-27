import { useState } from 'react';
import type { ContractTerms } from '../../sim/rail/building';
import {
  BRIDGE_KINDS, BRIDGE_TYPES, bridgeAskFor, bridgeTypeOpen, crossingProblem, crossingQuote, crossingsOf, yearlyRisk,
  type BridgeAsk, type BridgeType, type DisasterCause, type RoadCrossing,
} from '../../sim/rail/bridges';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { bridgeOpens } from '../../sim/rail/rivers';
import { formatDollars, formatDollarsCompact } from '../format';
import { ContractOptions, mixProblem, termsAction, type ContractorQuote } from './ContractTerms';
import { IconButton } from './Icons';
import { WarnLine } from './WarnLine';

// Crossing the great rivers: choosing a bridge or a ferry for a new line,
// rebuilding one a flood or a steamboat has taken, and the road's crossings
// as they stand.

const CAUSE: Record<DisasterCause, string> = { flood: 'washed out by a flood', ice: 'carried off by the ice', steamboat: 'struck by a steamboat', fire: 'burned', gale: 'blown down in a gale' };

/** How often the kind is lost over this river, in words. */
function riskWords(river: string, type: BridgeType): string {
  const r = yearlyRisk(river, type);
  if (r <= 0) return 'cannot wash out';
  const years = Math.round(1 / r);
  return years >= 60 ? 'lost perhaps once a century' : `lost about once in ${years} years`;
}

/** What a crossing is now, in a few words. */
export function crossingState(x: Pick<RoadCrossing, 'type' | 'out'>): string {
  if (x.out) return `${BRIDGE_TYPES[x.type].label}, ${CAUSE[x.out.cause]}${x.out.damage < 1 ? ` (${Math.round(x.out.damage * 100)}% to rebuild)` : ''}`;
  return BRIDGE_TYPES[x.type].label;
}

/** The kinds of crossing as boxes to choose from, each with its price, its time and how long it stands. */
export function CrossingBoxes({ river, year, value, onPick, quote, current }: { river: string; year: number; value: BridgeType; onPick: (t: BridgeType) => void; quote: (t: BridgeType) => { cost: number; months: number }; current?: BridgeType }) {
  return (
    <ul className="crossing-boxes" role="radiogroup" aria-label={`How to cross the ${river}`}>
      {BRIDGE_KINDS.map((k) => {
        const t = BRIDGE_TYPES[k];
        const open = bridgeTypeOpen(k, year);
        const q = open ? quote(k) : null;
        return (
          <li key={k}>
            <button type="button" role="radio" aria-checked={value === k} disabled={!open} className={`contractor-box${value === k ? ' active' : ''}`}
              data-tip={open ? t.blurb : `Not until about ${t.from}. ${t.blurb}`} onClick={() => onPick(k)}>
              <strong>{t.label}</strong>
              <span className="contractor-bid">{q ? formatDollarsCompact(q.cost) : `from ${t.from}`}</span>
              {q && <span className="quiet small">{q.months} months</span>}
              <span className="quiet small">{open ? riskWords(river, k) : t.durability}</span>
              {current === k && <span className="quiet small">what is there now</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** For a new line: how each great river on the way is to be crossed. */
export function CrossingPicker({ rivers, year, chosen, setChosen, quote }: { rivers: { river: string; early?: number }[]; year: number; chosen: Record<string, BridgeType>; setChosen: (c: Record<string, BridgeType>) => void; quote: (river: string, t: BridgeType) => { cost: number; months: number } }) {
  if (!rivers.length) return null;
  return (
    <>
      {rivers.map(({ river, early }) => {
        const pick = chosen[river];
        const value = pick && bridgeTypeOpen(pick, year) ? pick : BRIDGE_KINDS.filter((k) => bridgeTypeOpen(k, year)).includes('iron') ? 'iron' : 'wood';
        return (
          <fieldset key={river} className="crossing-pick">
            <legend>Crossing the {river}</legend>
            <p className="quiet small">
              {early ? `No railroad has bridged the ${river} yet, and the first bridge came about ${early}. A bridge now is more costly and slower the further it runs ahead of the art, ` : `Choose how the line gets over the ${river}. `}
              A cheap low bridge goes out with the first great flood, while stone stands, at a price{year < BRIDGE_TYPES.iron.from ? ', until iron trusses come in' : ''}. A ferry cannot wash out, but every train waits on the boat.
            </p>
            <CrossingBoxes river={river} year={year} value={value} onPick={(t) => setChosen({ ...chosen, [river]: t })} quote={(t) => quote(river, t)} />
          </fieldset>
        );
      })}
    </>
  );
}

/** Rebuild, repair, replace or bridge one crossing: from an engineer's request or from the road's list of crossings. */
export function CrossingModal({ network, game, crossing, ask, act, onClose, onDone = onClose, more = 0 }: { network: Network; game: RailGameState; crossing: RoadCrossing; ask?: BridgeAsk; act: (a: RailAction) => void; onClose: () => void; onDone?: () => void; more?: number }) {
  const { railroad, from, to, river } = crossing;
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  const where = `${network.cities.get(from)?.name ?? from} and ${network.cities.get(to)?.name ?? to}`;
  const out = crossing.out;
  const canRepair = !!out && out.damage < 1;
  const firstPick: BridgeType = out ? crossing.type : crossing.type === 'ferry' ? (bridgeTypeOpen('iron', game.year) ? 'iron' : 'wood') : bridgeTypeOpen('steel', game.year) ? 'steel' : 'stone';
  const [type, setType] = useState<BridgeType>(firstPick);
  const [repair, setRepair] = useState(canRepair);
  const [terms, setTerms] = useState<ContractTerms>({ contractor: 'local' });
  const pickType = repair ? crossing.type : type;
  const damage = repair && out ? out.damage : 1;
  const q = crossingQuote(game, river, pickType, damage, terms);
  const problem = crossingProblem(game, railroad, from, to, river, pickType, repair) ?? mixProblem(terms);
  const quote: ContractorQuote = (id) => crossingQuote(game, river, pickType, damage, { ...terms, contractor: id, ...(id === 'shell' ? { markup: terms.markup ?? '5' } : {}) });
  const early = bridgeOpens(river, game.year);
  const asked = ask ?? bridgeAskFor(game, railroad, from, to, river);
  const short = c.treasury < q.cost / q.months;
  return (
    <div className="modal-back" role="presentation">
      <div className="modal works-ask crossing-ask" role="dialog" aria-modal="true" aria-labelledby="crossing-title">
        <p className="label">The {rr.short} · {out ? 'A bridge lost' : 'Crossing the river'}</p>
        <h2 id="crossing-title">The {river} between {where}</h2>
        {asked ? (
          <p className="small">
            {asked.by} {asked.many ? 'ask' : 'asks'} for the money to {asked.reason === 'washout' ? (canRepair ? 'repair the bridge or build it anew' : 'build the crossing again') : 'replace the ferry with a bridge'}.
            {out ? ' Until it is done the road ferries what it can across in hired boats, and much of its through traffic goes to other roads.' : ' Every through train waits on the boat.'}
          </p>
        ) : (
          <p className="small">The road crosses here by {crossingState(crossing).toLowerCase()}.</p>
        )}
        {canRepair && (
          <div className="checks">
            <label><input type="radio" name="crossing-mode" checked={repair} onChange={() => setRepair(true)} /> Repair the {BRIDGE_TYPES[crossing.type].label.toLowerCase()} as it was</label>
            <label><input type="radio" name="crossing-mode" checked={!repair} onChange={() => setRepair(false)} /> Build anew</label>
          </div>
        )}
        {!repair && (
          <CrossingBoxes river={river} year={game.year} value={type} onPick={setType} current={out ? undefined : crossing.type}
            quote={(t) => crossingQuote(game, river, t, 1, terms)} />
        )}
        <p className="quiet small">{BRIDGE_TYPES[pickType].blurb}{early && pickType !== 'ferry' && !repair ? ` No railroad has bridged the ${river} yet, so the work is more costly and slower than it will be after about ${early}.` : ''}</p>
        <dl className="works-ask-terms small">
          <div><dt>{repair ? 'Repair' : 'Contract'}</dt><dd>{formatDollars(q.cost)}</dd></div>
          <div><dt>Building</dt><dd>{q.months} months, {formatDollars(Math.ceil(q.cost / q.months))} a month</dd></div>
          <div><dt>Stands</dt><dd>{riskWords(river, pickType)}</dd></div>
          <div><dt>Treasury</dt><dd className={short ? 'down' : undefined}>{formatDollars(c.treasury)}</dd></div>
        </dl>
        <ContractOptions game={game} railroad={railroad} terms={terms} setTerms={setTerms} total={q.cost} quote={quote} />
        <WarnLine>{problem}</WarnLine>
        <div className="modal-actions">
          <button className="primary" disabled={!!problem} onClick={() => { act({ type: 'buildCrossing', railroad, from, to, river, bridge: pickType, ...(repair ? { repair: true } : {}), ...termsAction(terms) }); onDone(); }}>
            {repair ? 'Repair it' : out ? 'Rebuild' : pickType === 'ferry' ? 'Put on a ferry' : 'Build the bridge'}
          </button>
          {asked && (
            <button className="secondary" data-tip={out ? 'Asked again in six months' : 'Not asked again for two years'} onClick={() => { act({ type: 'deferCrossing', railroad, from, to, river }); onDone(); }}>Put it off</button>
          )}
          <button className="link small" onClick={onClose}>{asked ? `Decide later${more > 0 ? ` (${more} more waiting)` : ''}` : 'Close'}</button>
        </div>
      </div>
    </div>
  );
}

/** The engineers' request for a crossing, as the clock stops for it. */
export function BridgeAskModal({ network, game, ask, act, onLater }: { network: Network; game: RailGameState; ask: BridgeAsk; act: (a: RailAction) => void; onLater: () => void }) {
  const x = crossingsOf(game, ask.railroad, network).find((k) => k.river === ask.river && ((k.from === ask.from && k.to === ask.to) || (k.from === ask.to && k.to === ask.from)));
  if (!x) return null;
  return <CrossingModal network={network} game={game} crossing={x} ask={ask} act={act} onClose={onLater} onDone={() => undefined} more={(game.bridgeAsks ?? []).length - 1 + (game.worksAsks ?? []).length} />;
}

/** The road's crossings of the great rivers, with the work under way on them. For the Infrastructure tab. */
export function CrossingsDesk({ network, game, railroad, act }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const [open, setOpen] = useState<RoadCrossing | null>(null);
  const xs = crossingsOf(game, railroad, network);
  const under = (game.bridgeWorks ?? []).filter((w) => w.railroad === railroad);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  if (!xs.length && !under.length) return null;
  return (
    <div className="crossings">
      <h3 data-tip="Where the road crosses a great river. Cheap bridges go out in floods and to steamboats, and the engineers write when one does.">Bridges and Ferries</h3>
      <ul className="plain crossing-list">
        {xs.map((x) => {
          const going = under.find((w) => w.river === x.river && ((w.from === x.from && w.to === x.to) || (w.from === x.to && w.to === x.from)));
          const asked = bridgeAskFor(game, railroad, x.from, x.to, x.river);
          return (
            <li key={`${x.from}-${x.to}-${x.river}`}>
              <div><strong>The {x.river}</strong> <span className="quiet small">between {name(x.from)} and {name(x.to)}</span></div>
              <div className="pool-actions">
                <span className={`small${x.out ? ' out' : ''}`}>{crossingState(x)}{asked ? ' · the engineers ask for money' : ''}</span>
                {going ? <span className="quiet small">{going.repair ? 'Repair' : BRIDGE_TYPES[going.type].label} under way</span> : (
                  <IconButton icon="shovel" label={`Rebuild or replace the ${x.river} crossing`} text={x.out ? 'Rebuild' : x.type === 'ferry' ? 'Bridge it' : 'Replace'} onClick={() => setOpen(x)} />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {under.length > 0 && (
        <ul className="plain projects">
          {under.map((w) => (
            <li key={w.id}>
              <div className="project-head">
                <span>{w.repair ? 'Repairing the' : `${BRIDGE_TYPES[w.type].label} over the`} {w.repair ? `${w.river} crossing` : w.river}, {name(w.from)} to {name(w.to)}</span>
                <IconButton icon="halt" className="halt-btn" text="Halt work" label="Halt work" tip="Halt work, and what is spent is lost" onClick={() => act({ type: 'cancelCrossing', id: w.id })} />
              </div>
              <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((w.spent / w.cost) * 100)}>
                <span style={{ width: `${(w.spent / w.cost) * 100}%` }} />
              </div>
              <p className={`small ${w.stalled ? 'down' : 'quiet'}`}>{w.stalled ? 'Stopped, as the contractors want paying. ' : ''}{formatDollars(w.spent)} of {formatDollars(w.cost)}.</p>
            </li>
          ))}
        </ul>
      )}
      {open && <CrossingModal network={network} game={game} crossing={open} act={act} onClose={() => setOpen(null)} />}
    </div>
  );
}
