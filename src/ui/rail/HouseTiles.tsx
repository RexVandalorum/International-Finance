import { useState } from 'react';
import { assetsOf, booksOf, paperOf, paperWorth, partSaid, standing, ventureOf, yoursWith, type HouseBook, type HouseWord, type Yours } from '../../sim/rail/bankBooks';
import { houseMarket, type BankHouse } from '../../sim/rail/bankHouses';
import { PLAYER } from '../../sim/rail/control';
import { whoName } from '../../sim/rail/grudges';
import type { Network } from '../../sim/rail/network';
import type { RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact } from '../format';
import { estimate } from './Gazette';
import { Help } from './Icons';
import { baronColor, playerColor, type Selection } from './selection';

// The banking houses as tiles: how each stands, and whether anything of yours
// is with it. A tile opens on its books, as the Street reckons them.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const said = (at: number) => `${MONTHS[at % 12]} ${Math.floor(at / 12)}`;
const TONE: Record<HouseWord, string> = { Sound: 'up', Fair: '', Stretched: '', Weak: 'down', Shut: 'down', Failed: 'down' };
const WORDS: Record<HouseWord, string> = {
  Sound: 'It could meet a long run on its counter',
  Fair: 'It could meet an ordinary run',
  Stretched: 'A bad autumn could shut its doors',
  Weak: 'It could not meet much of a run. If the Street takes fright, it goes early',
  Shut: 'Its creditors have given it time to open again',
  Failed: 'Its assignees are gathering in what they can for its creditors',
};
const about = (n: number) => formatDollarsCompact(n < 0 ? -estimate(-n) : estimate(n));

/** What of yours is with a house, line by line. */
function yourLines(y: Yours): { label: string; sum: number; tip: string }[] {
  return [
    { label: 'Lent to You', sum: y.loan, tip: 'On margin, on your shares. If the house shuts, the loan is called and the next lender wants the full margin' },
    { label: 'Your Account', sum: y.account, tip: 'What its broker manages for you. If the house shuts, its assignees have it until they pay you' },
    { label: 'Bonds You Hold', sum: y.bonds, tip: 'Bonds of the roads it sells for, at face. If the house shuts, their price falls' },
    { label: 'Your Roads\' Bonds', sum: y.roads, tip: 'Bonds of your roads on its shelves, at face. If it shuts, they are sold for what they fetch' },
  ].filter((l) => l.sum > 1);
}

function HouseSheet({ game, network, h, b, onSelect }: { game: RailGameState; network: Network; h: BankHouse; b: HouseBook; onSelect?: (s: Selection) => void }) {
  const { word } = standing(game, h, b);
  const venture = ventureOf(game, h);
  const own = assetsOf(game, h, b) - b.deposits;
  const owed = Object.entries(b.lent).filter(([, x]) => x > 1).sort((a, z) => z[1] - a[1]);
  const lent = owed.reduce((s, [, x]) => s + x, 0);
  const paper = paperOf(game, b);
  const yours = yourLines(yoursWith(game, h.id));
  return (
    <div className="pol-sheet house-sheet" role="region" aria-label={h.name}>
      <strong className="pol-sheet-name">{h.name}</strong>
      <p className="small">{h.blurb}</p>
      {b.shut
        ? <p className="small down">{b.shut.back ? `Shut since ${said(b.shut.at)}. It means to pay everyone and open again in ${said(b.shut.back)}.` : h.unlimited ? `Failed in ${said(b.shut.at)}. Its shareholders have to pay everyone else in full.` : `Failed in ${said(b.shut.at)}. Its assignees pay about ${partSaid(game, b.shut.pays)}.`}</p>
        : <>
          <p className="small"><strong className={TONE[word]}>{word}.</strong> {WORDS[word]}.</p>
          <h4 data-tip="As the Street reckons them, at today's prices">Its Books</h4>
          <dl className="rival-books">
            <div data-tip="What others keep with it, and may come for on any day"><dt>Deposits</dt><dd>{about(b.deposits)}</dd></div>
            <div data-tip="In the till"><dt>Ready Money</dt><dd>{about(b.cash)}</dd></div>
            <div data-tip="Lent to brokers from day to day. In a panic it can get back less than half of it in a week"><dt>On Call</dt><dd>{about(b.calls)}</dd></div>
            {lent > 0 && <div data-tip="Lent to rich men on their railroad shares. If one is ruined, it loses what his shares do not bring"><dt>Lent on Shares</dt><dd>{about(lent)}</dd></div>}
            {paper.length > 0 && <div data-tip="At what they would fetch today. They fall when a road stops paying"><dt>Railroad Bonds</dt><dd>{about(paperWorth(game, b))}</dd></div>}
            {(b.sunk ?? 0) > 1 && venture && <div data-tip={`What it has put into ${venture.name}. It cannot be got out in a hurry`}><dt>Sunk</dt><dd>{about(b.sunk!)}</dd></div>}
            <div data-tip="What its partners or shareholders would have left if everyone were paid"><dt>Its Own Money</dt><dd className={own < 0 ? 'down' : ''}>{own < 0 ? '−' : ''}{about(Math.abs(own))}</dd></div>
          </dl>
          {(b.sunk ?? 0) > b.deposits * 0.1 && venture && <p className="small">It has {Math.round(((b.sunk ?? 0) / b.deposits) * 100)}% of its depositors' money in {venture.name}.</p>}
        </>}
      {yours.length > 0 && (
        <>
          <h4>Your Business With It</h4>
          <dl className="rival-books">{yours.map((l) => <div key={l.label} data-tip={l.tip}><dt>{l.label}</dt><dd>{formatDollars(Math.round(l.sum))}</dd></div>)}</dl>
        </>
      )}
      {owed.length > 0 && (
        <>
          <h4>Owed to It</h4>
          <ul className="plain house-list">
            {owed.map(([who, x]) => (
              <li key={who}><span className="house-dot" style={{ background: who === PLAYER ? playerColor() : baronColor(network, who) }} aria-hidden="true" />
                {onSelect && who !== PLAYER ? <button className="link" onClick={() => onSelect({ kind: 'baron', id: who })}>{whoName(game, who)}</button> : <span>{who === PLAYER ? 'You' : whoName(game, who)}</span>}
                <span className="num">{about(x)}</span></li>
            ))}
          </ul>
        </>
      )}
      {paper.length > 0 && (
        <>
          <h4 data-tip="At face">Bonds It Holds</h4>
          <ul className="plain house-list">
            {paper.slice(0, 8).map((p) => (
              <li key={p.road} className={p.bad ? 'down' : ''} data-tip={p.bad ? 'In a receiver\'s hands, and paying nothing' : undefined}><span className="house-dot" style={{ background: 'var(--ink-soft)' }} aria-hidden="true" />
                {onSelect ? <button className="link" onClick={() => onSelect({ kind: 'railroad', id: p.road })}>{network.railroads.get(p.road)?.name ?? p.road}</button> : <span>{network.railroads.get(p.road)?.name ?? p.road}</span>}
                <span className="num">{about(p.face)}</span></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The houses in business, or shut within the last few years. */
export function HouseTiles({ game, network, onSelect }: { game: RailGameState; network: Network; onSelect?: (s: Selection) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const books = booksOf(game);
  const now = game.year * 12 + game.month - 1;
  const list = houseMarket(game.scenarioId).houses.flatMap((h) => {
    const b = books.houses[h.id];
    return b && !(b.shut && !b.shut.back && now - b.shut.at > 24) ? [{ h, b, s: standing(game, h, b), y: yourLines(yoursWith(game, h.id, books)) }] : [];
  });
  const run = books.run && now - books.run.at < 24 ? books.run : undefined;
  return (
    <section className="houses">
      <h3 data-tip="The houses that hold the country's ready money. Open a tile for its books and what of yours is with it">Banking Houses <Help topic="banks" /></h3>
      {run && run.shut.length > 0 && <p className="small down">{run.shut.length} {run.shut.length > 1 ? 'houses' : 'house'} shut in {said(run.at)}, with {Math.max(1, Math.round(run.part * 100))}% of the country's deposits.</p>}
      <div className="pol-tiles house-tiles" role="group" aria-label="Banking houses">
        {list.flatMap(({ h, b, s, y }) => {
          const on = open === h.id;
          const tile = (
            <button key={h.id} className={`pol-tile house-tile${on ? ' open' : ''}`} aria-expanded={on} onClick={() => setOpen(on ? null : h.id)}>
              <span className="pol-tile-text">
                <strong>{h.name}</strong>
                <span className="quiet">{h.city}</span>
                <span className="objective" data-tip={WORDS[s.word]}>
                  <span className={`objective-label ${TONE[s.word]}`}>{s.word}</span>
                  <span className="objective-track" role="meter" aria-label={`How ${h.said} stands`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.bar * 100)}>
                    <span className="objective-fill" style={{ width: `${Math.round(s.bar * 100)}%`, background: TONE[s.word] === 'down' ? 'var(--down, #9b2c2c)' : TONE[s.word] === 'up' ? 'var(--up, #2e6b3a)' : 'var(--ink-soft)' }} />
                  </span>
                </span>
                {y.length > 0 && <span className="house-yours small">{y[0]!.label} {formatDollarsCompact(y[0]!.sum)}{y.length > 1 ? ' and more' : ''}</span>}
              </span>
            </button>
          );
          return on ? [tile, <HouseSheet key="sheet" game={game} network={network} h={h} b={b} onSelect={onSelect} />] : [tile];
        })}
      </div>
    </section>
  );
}
