import { FoldHead, useFold } from './Controls';
import { useState } from 'react';
import { isMania } from '../../sim/rail/era';
import { CONTRACTOR_BOND_RATE } from '../../sim/rail/building';
import { hired } from '../../sim/rail/lobbyist';
import { CONGRESS } from '../../sim/rail/politics';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import {
  ALLOTS, clawbackShare, exposeChance, exposureWord, ownShare, placedIn, placedShare, REPEAT_SEVERITY, ROLE_DUTY, ROLE_LABEL, SHELL_ROLES, shellCandidates, shellCost, shellProblem,
  shellSalaries, strikesOf, type Shell, type ShellRole,
} from '../../sim/rail/shell';
import { formatDollars, formatPct } from '../format';
import { Help } from './Icons';

const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');

/** Your own construction company, after Crédit Mobilier: its owners, its officers and the paper it holds. */
export function ShellPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [name, setName] = useState('');
  const s = game.shell;
  const problem = shellProblem(game, name);
  const [shut, setShut] = useFold('shell', !(s && !s.exposed));
  if (game.finished && !s) return null;
  return (
    <section className="panel shell" aria-labelledby="shell-title">
      <FoldHead id="shell-title" shut={shut} setShut={setShut} title={s && !s.exposed ? s.name : 'A Construction Company'} help={<Help topic="shell" />} sum={s && !s.exposed ? `Has paid you ${formatDollars(s.paid ?? s.profits)}` : 'Not organized'} />
      {shut ? null : s && !s.exposed ? (
        <>
          <p className="small">
            Organized {s.founded}. It has paid you <strong>{formatDollars(s.paid ?? s.profits)}</strong>
            {(s.paidOut ?? 0) > 0 ? <>, and the members who hold its shares {formatDollars(s.paidOut!)}</> : null}. It pays out everything it earns.
          </p>
          <p className={`small ${s.exposure >= 4 ? 'down' : 'quiet'}`}>{exposureWord(s.exposure)} <span className="quiet">About a {formatPct(exposeChance(game), 1)} chance a month the story breaks.</span></p>
          <p className="quiet small">Award it any contract in this drawer: new track, second tracks and steel, stations and other works, and changes of gauge. Choose it as the contractor.</p>
          <Ownership game={game} s={s} act={act} />
          <Officers game={game} s={s} act={act} />
          <Holdings game={game} s={s} act={act} />
        </>
      ) : (
        <>
          {s?.exposed ? (
            <p className="small">
              {s.name} is finished. {s.inquiry ? `The committee reports in ${s.inquiry} month${s.inquiry === 1 ? '' : 's'}, and will want about ${formatDollars(s.profits * clawbackShare(s))} back.` : `It paid you ${formatDollars(s.paid ?? s.profits)} before the papers got it.`}
            </p>
          ) : (
            <p className="quiet small">
              Organize a construction company that you own outright. The railroads you run award it their contracts at a markup, and the margin comes to you instead of their shareholders. It needs officers like any company, and its shares can be placed with {isMania(game.scenarioId) ? 'members of both Houses' : 'members of Congress and the legislatures'}, who will keep the story quiet. If a newspaper gets the books, the shares fall, {isMania(game.scenarioId) ? 'a committee of the Commons' : 'Congress'} investigates and you pay back half or more, depending on how greedy you were.
            </p>
          )}
          {strikesOf(game) > 0 && (
            <p className="small down">
              You can organize another behind a straw man, but the papers know your methods now. A new company would draw talk {Math.round(REPEAT_SEVERITY * strikesOf(game) * 100)}% faster, and if it is found out the scandal, the suits and the committee's fines will all be heavier.
            </p>
          )}
          <label className="desk-row">
            <span>Name</span>
            <input value={name} maxLength={48} placeholder="Crédit Mobilier of America" onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="secondary" disabled={!!problem} onClick={() => { act({ type: 'organizeShell', name }); setName(''); }}>
            Organize it ({formatDollars(shellCost(game))})
          </button>
          {problem && name && <p className="small down">{problem}</p>}
        </>
      )}
    </section>
  );
}

/** Who owns it: you, and the members its shares have been placed with. */
function Ownership({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  const { congress, states } = placedIn(s);
  const lobbyist = hired(game);
  const where = Object.entries(s.placed ?? {}).filter(([, f]) => f > 0.0005).sort((a, b) => b[1] - a[1]);
  const placing = (s.allot ?? 0) > placedShare(s) + 1e-6;
  return (
    <div className="shell-block">
      <h3>The Shares</h3>
      <p className="small">
        You own <strong>{formatPct(ownShare(s), 1)}</strong>.
        {where.length > 0 ? <> Placed with members: {where.map(([b, f]) => `${b === CONGRESS ? 'Congress' : b} ${formatPct(f, 1)}`).join(', ')}.</> : ' None is placed yet.'}
        {s.congress && !s.placed?.[CONGRESS] ? ' Some were placed in Congress before you kept count.' : ''}
      </p>
      <label className="desk-row">
        <span>Place up to</span>
        <select value={s.allot ?? 0} onChange={(e) => act({ type: 'shellAllot', share: Number(e.target.value) })}>
          {ALLOTS.map((a) => <option key={a} value={a}>{a === 0 ? 'None: keep it all' : `${formatPct(a, 0)} of the company`}</option>)}
        </select>
      </label>
      <p className="quiet small">
        Its president places shares in Congress, a little each month, and your lobbyist in the state houses he works. Members who hold them are your friends where they sit, and keep the story down: Congress most of all.
        They also take their share of everything it pays out. If the story breaks, their names make it far worse.
      </p>
      {placing && (
        <p className="small">
          {s.officers?.president ? `${s.officers.president.name} is placing shares in Congress.` : <span className="down">With no president, none go to Congress.</span>}{' '}
          {lobbyist ? `${lobbyist.name} is placing them in the states he works.` : <span className="down">With no lobbyist, none go to the state houses.</span>}
        </p>
      )}
      {(congress > 0 || states > 0) && <p className="quiet small">Placed shares cut the chance of the story breaking by about {formatPct(Math.min(0.5, congress * 4) + Math.min(0.2, states * 2), 0)}.</p>}
    </div>
  );
}

/** President, treasurer and counsel: who holds each post, or who would take it. */
function Officers({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  return (
    <div className="shell-block">
      <h3>Officers</h3>
      <p className="quiet small">They draw {formatDollars(shellSalaries(s))} a month between them, from your own pocket. An officer who goes unpaid resigns.</p>
      <ul className="plain shell-officers">
        {SHELL_ROLES.map((role) => <OfficerRow key={role} game={game} s={s} role={role} act={act} />)}
      </ul>
    </div>
  );
}

function OfficerRow({ game, s, role, act }: { game: RailGameState; s: Shell; role: ShellRole; act: (a: RailAction) => void }) {
  const [open, setOpen] = useState(false);
  const o = s.officers?.[role];
  const pool = shellCandidates(game, role);
  return (
    <li>
      <div className="officer-head">
        <strong>{ROLE_LABEL[role]}</strong>
        {o ? <span className="small">{o.name}, {skillWord(o.skill)}, {formatDollars(o.salary)} a month</span> : <span className="small down">Vacant</span>}
        <span className="officer-acts">
          <button className="link small" onClick={() => setOpen(!open)}>{open ? 'Close' : o ? 'Replace' : 'Hire'}</button>
          {o && <button className="link small" onClick={() => act({ type: 'shellFire', role })}>Dismiss</button>}
        </span>
      </div>
      <p className="quiet small">{ROLE_DUTY[role]}</p>
      {open && (
        <ul className="plain shell-pool">
          {pool.map((c, k) => (
            <li key={c.name + k}>
              <div><strong>{c.name}</strong> <span className="small">{skillWord(c.skill)} ({Math.round(c.skill * 100)}), {formatDollars(c.salary)} a month</span></div>
              <div className="quiet small">{c.blurb}</div>
              <button className="secondary small" disabled={o?.name === c.name} onClick={() => { act({ type: 'shellHire', role, pick: k }); setOpen(false); }}>{o?.name === c.name ? 'In the post' : 'Hire him'}</button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Railroad shares and bonds it took in payment: hold them for the dividends and coupons, or sell. */
function Holdings({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  const { network } = worldOf(game);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const stock = Object.entries(s.stock ?? {}).filter(([, n]) => n > 0);
  const bonds = Object.entries(s.bonds ?? {}).filter(([, n]) => n > 0);
  return (
    <div className="shell-block">
      <h3>What It Holds</h3>
      {stock.length + bonds.length === 0 ? (
        <p className="quiet small">Nothing yet. Let it a contract paid partly in a road's bonds or new stock, and it keeps its margin in that paper.</p>
      ) : (
        <table className="accounts shell-holdings">
          <thead><tr><th>Road</th><th className="num">Held</th><th className="num">Worth</th><th className="num">Pays a year</th><th /></tr></thead>
          <tbody>
            {stock.map(([id, n]) => {
              const c = game.companies[id];
              const half = Math.floor(n / 2);
              return (
                <tr key={`s-${id}`}>
                  <td>{short(id)} shares</td>
                  <td className="num">{n.toLocaleString('en-US')}</td>
                  <td className="num">{formatDollars(n * (c?.price ?? 0))}</td>
                  <td className="num">{c?.dividend ? formatDollars(n * c.dividend) : '—'}</td>
                  <td className="trade">
                    {half > 0 && <button className="link small" onClick={() => act({ type: 'shellSell', railroad: id, shares: half })}>Sell half</button>}{' '}
                    <button className="link small" onClick={() => act({ type: 'shellSell', railroad: id, shares: n })}>Sell all</button>
                  </td>
                </tr>
              );
            })}
            {bonds.map(([id, face]) => (
              <tr key={`b-${id}`}>
                <td>{short(id)} bonds</td>
                <td className="num">{formatDollars(face)} face</td>
                <td className="num">{formatDollars(face * 0.9)}</td>
                <td className="num">{formatDollars(face * CONTRACTOR_BOND_RATE)}</td>
                <td className="quiet small">held to maturity</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="quiet small">Dividends, coupons and the money from any sale are paid straight out: your {formatPct(ownShare(s), 0)} to you, the rest to the members who hold its shares. Selling a big block weighs on the road's price.</p>
    </div>
  );
}
