import { useEffect, useMemo, useRef, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import { sameStep, type OfficePage, type OfficeView } from '../../sim/rail/officeBooks';
import { MOST_PLATES, NAME_LONG, plateName, plateOf, toKeep, type OfficePlate } from '../../sim/rail/officePlates';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { officePage } from '../../sim/rail/statistician';
import { formatPct } from '../format';
import { LEAST, SAY } from './officeFigures';
import { ownOrder, PagePicture, pictureOf } from './officePicture';
import { columnsOf, tone } from './officeTable';

// Your atlas: the pages you have kept, each a small plate with the figures of
// the day, and the button that keeps one.

/** Keep the page in hand under a name, or take it out again. */
export function KeepPlate({ game, page, act }: { game: RailGameState; page: OfficePage; act: (a: RailAction) => void }) {
  const [name, setName] = useState<string>();
  // The keyboard goes back to the button once a name is given or left.
  const button = useRef<HTMLButtonElement>(null);
  const named = useRef(false);
  useEffect(() => {
    if (name !== undefined) named.current = true;
    else if (named.current) { named.current = false; button.current?.focus(); }
  }, [name]);
  const view = toKeep(page);
  const kept = plateOf(game, view);
  const full = (game.plates?.length ?? 0) >= MOST_PLATES;
  if (kept) return <button ref={button} type="button" className="office-keep kept" aria-label="Kept in your atlas" aria-pressed="true" data-tip={`Kept in your atlas as ${kept.name}. Click to take it out`} onClick={() => act({ type: 'plate', do: 'drop', id: kept.id })}>★<span> Kept</span></button>;
  if (name === undefined) return <button ref={button} type="button" className="office-keep" aria-label="Keep this page in your atlas" aria-pressed="false" disabled={full} data-tip={full ? `Your atlas is full at ${MOST_PLATES} plates. Take one out first` : page.later ? `Keep this page in your atlas, as it stood for ${page.period}` : 'Keep this page in your atlas, and find it there with fresh figures'} onClick={() => setName(plateName(page))}>☆<span> Keep</span></button>;
  return <NameForm name={name} label="Name of the plate" done="Keep" save={(n) => { act({ type: 'plate', do: 'keep', name: n, view }); setName(undefined); }} close={() => setName(undefined)} />;
}

/** One line to write a name in. Enter saves it and Escape leaves it. */
function NameForm({ name: was, label, done, save, close }: { name: string; label: string; done: string; save: (name: string) => void; close: () => void }) {
  const [name, setName] = useState(was);
  return (
    <form className="office-name" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save(name); }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }}>
      <input autoFocus aria-label={label} value={name} maxLength={NAME_LONG} onFocus={(e) => e.target.select()} onChange={(e) => setName(e.target.value)} />
      <button type="submit" disabled={!name.trim()}>{done}</button>
      <button type="button" aria-label="Never mind" onClick={close}>✕</button>
    </form>
  );
}

export function Atlas({ game, network, open, act }: { game: RailGameState; network: Network; open: (view: OfficeView) => void; act: (a: RailAction) => void }) {
  const plates = game.plates ?? [];
  if (!plates.length) return <p className="office-none">Your atlas is empty. Open any page and press ☆ Keep to have it here with fresh figures each month.</p>;
  return (
    <div className="office-atlas" role="list" aria-label="Your atlas">
      {plates.map((p, i) => <Plate key={p.id} game={game} network={network} plate={p} first={i === 0} last={i === plates.length - 1} open={open} act={act} />)}
    </div>
  );
}

function Plate({ game, network, plate, first, last, open, act }: { game: RailGameState; network: Network; plate: OfficePlate; first: boolean; last: boolean; open: (view: OfficeView) => void; act: (a: RailAction) => void }) {
  const [naming, setNaming] = useState(false);
  const page = useMemo(() => officePage(game, network, plate.view), [game, network, plate.view]);
  // A road that was merged or a holding that was sold has no page, and the Office opens the nearest one.
  const gone = !!plate.view.path.length && !sameStep(plate.view.path.at(-1), page.view.path.at(-1));
  const cols = columnsOf(page);
  const picture = pictureOf(page, cols, ownOrder(page), open, 6);
  const unit = page.unit ?? 'money';
  const change = page.beside === undefined || page.bare ? undefined : page.main - page.beside;
  const move = (by: -1 | 1) => act({ type: 'plate', do: 'move', id: plate.id, by });
  return (
    <figure className="office-plate office-kept" role="listitem">
      <figcaption>
        {naming ? <NameForm name={plate.name} label="New name" done="Rename" save={(name) => { act({ type: 'plate', do: 'rename', id: plate.id, name }); setNaming(false); }} close={() => setNaming(false)} />
          : <strong><button type="button" className="link" data-tip={page.crumbs.map((c) => c.label).join(' › ')} onClick={() => open(plate.view)}>{plate.name}</button></strong>}
        <span>{page.bare ? page.title : page.measure}{page.asOf ? ` ${page.asOf}` : `, ${page.period}`}</span>
      </figcaption>
      {gone ? <p className="quiet">The books of this are closed.</p> : <>
        {!page.bare && <p className="office-kept-sum"><strong className={page.main < 0 && !page.spending ? 'down' : ''}>{SAY[unit](page.main)}{unit === 'tons' ? ' tons' : ''}</strong>
          {change !== undefined && page.beside !== undefined && Math.abs(change) >= LEAST[unit] && <span className={tone(change, page.spending, LEAST[unit])} data-tip={page.besideLabel}>{change > 0 ? '▲' : '▼'} {page.beside > 0 && unit !== 'usual' ? formatPct(Math.abs(change) / page.beside) : SAY[unit](Math.abs(change))}</span>}</p>}
        <PagePicture game={game} network={network} page={page} picture={picture} go={open} height={170} />
      </>}
      <div className="office-kept-tools">
        <button type="button" aria-label={`Move ${plate.name} earlier`} data-tip="Earlier in the atlas" disabled={first} onClick={() => move(-1)}>◂</button>
        <button type="button" aria-label={`Move ${plate.name} later`} data-tip="Later in the atlas" disabled={last} onClick={() => move(1)}>▸</button>
        <button type="button" className="link" onClick={() => setNaming(true)}>Rename</button>
        <button type="button" className="link" onClick={() => act({ type: 'plate', do: 'drop', id: plate.id })}>Remove</button>
      </div>
    </figure>
  );
}
