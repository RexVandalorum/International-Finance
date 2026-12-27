import { officerPortrait } from '../../sim/rail/npcPortraits';
import { NpcPortrait } from '../paint/NpcPortrait';
import { PlayerPortrait } from '../paint/PlayerPortrait';
import type { PlayerProfile } from '../../sim/rail/player';
import { useState, type ReactNode } from 'react';
import type { Executive } from '../../sim/rail/executives';
import { BRIEF_TIP, BRIEFS, briefLabel, planCost, planIdle, type BoardMove, type Brief } from '../../sim/rail/boardHire';
import { officerBullets, type OfficeKind } from '../../sim/rail/officerBullets';
import { OFFICER_TRAITS, type OfficerTraitId } from '../../sim/rail/officerTraits';
import { formatDollars, formatDollarsCompact } from '../format';
import { Icon, type IconName } from './Icons';

// Officers as a row of tiles, like the agents: one per office and one for the
// board. Click a tile and what belongs to it opens under the row.

export const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');
export const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export interface OfficeTile {
  id: string;
  icon: IconName;
  title: string;
  /** Tooltip on the title: what the office does. */
  tip?: string;
  holder?: Executive;
  /** Tooltip on an empty office: what it costs to leave it so. */
  vacantTip?: string;
  flag?: string | null;
}

/** An officer's traits as small tags; what each does is in its tooltip. */
export function TraitTags({ traits }: { traits?: OfficerTraitId[] }) {
  if (!traits?.length) return null;
  return (
    <span className="officer-traits">
      {traits.map((t) => OFFICER_TRAITS[t] && <span key={t} className={`officer-trait${OFFICER_TRAITS[t].corrupt ? ' corrupt' : OFFICER_TRAITS[t].upright ? ' upright' : ''}`} data-tip={OFFICER_TRAITS[t].tip}>{OFFICER_TRAITS[t].label}</span>)}
    </span>
  );
}

/** Two to four lines on a man: his background and what he is likely to do. */
export function Bullets({ e, kind, year }: { e: Executive; kind: OfficeKind; year?: number }) {
  return <ul className="officer-bullets small">{officerBullets(e, kind, year).map((b, i) => <li key={i}>{b}</li>)}</ul>;
}

/** One man, as a card: name, skill and pay, traits, and the bullets. */
export function ManCard({ e, kind, year, children }: { e: Executive; kind: OfficeKind; year?: number; children?: ReactNode }) {
  return (
    <div className="man-card npc-man-card">
      <NpcPortrait portrait={officerPortrait(e)} size={50} />
      <div className="man-card-text">
      <div className="man-card-head">
        <strong>{e.name}</strong>
        <span className="quiet small">{cap(skillWord(e.skill))}, {formatDollars(e.salary)} a year</span>
        <TraitTags traits={e.traits} />
        {children && <span className="man-card-act">{children}</span>}
      </div>
      <Bullets e={e} kind={kind} year={year} />
      </div>
    </div>
  );
}

/** The row of tiles, with the open one's body under the row. */
export function OfficeTiles({ tiles, open, setOpen, body, board, me, scenarioId }: { scenarioId?: string; tiles: OfficeTile[]; open: string | null; setOpen: (id: string | null) => void; body: (id: string) => ReactNode; board?: ReactNode; me?: PlayerProfile }) {
  return (
    <div className="officer-tile-set">
      <div className="agent-tiles officer-tiles">
        {tiles.map((t) => {
          const isOpen = open === t.id;
          const e = t.holder;
          return (
            <section key={t.id} className={`agent-tile${isOpen ? ' selected' : ''}${e ? ' filled' : ''}`}>
              <button type="button" className="agent-tile-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : t.id)} data-tip={e ? undefined : t.vacantTip}>
                {e && !e.self ? <NpcPortrait portrait={officerPortrait(e)} size={30} /> : e && me ? <PlayerPortrait scenarioId={scenarioId} me={me} size={30} /> : <Icon name={t.icon} size={22} />}
                <span className="agent-tile-title" data-tip={t.tip}>{t.title}</span>
                <span className="agent-tile-who small">{e ? (e.self && me ? me.name : e.name) : <span className="quiet down">Vacant</span>}</span>
                <span className="agent-tile-foot small">
                  {e && <span className="num">{e.self ? 'You' : cap(skillWord(e.skill))}</span>}
                  {e && <span className="num quiet">{formatDollarsCompact(e.salary)}/yr</span>}
                  {t.flag && <span className="agent-flag" data-tip={t.flag}>!</span>}
                </span>
              </button>
            </section>
          );
        })}
        {board && (
          <section className={`agent-tile board-tile${open === 'board' ? ' selected' : ''}`}>
            <button type="button" className="agent-tile-head" aria-expanded={open === 'board'} onClick={() => setOpen(open === 'board' ? null : 'board')} data-tip="Ask the board to hire a management team to an instruction of yours">
              <Icon name="meeting" size={22} />
              <span className="agent-tile-title">Board</span>
              <span className="agent-tile-who small">Hire a team</span>
              <span className="agent-tile-foot small" />
            </button>
          </section>
        )}
      </div>
      {open && open !== 'board' && <div className="officer-tile-body">{body(open)}</div>}
      {open === 'board' && board && <div className="officer-tile-body">{board}</div>}
    </div>
  );
}

/** The board's team: pick an instruction, see who stays, who goes and who comes, and appoint them. */
export function BoardTeam({ kind, plan, label, onAppoint, me, scenarioId }: { scenarioId?: string; kind: OfficeKind; plan: (b: Brief) => BoardMove[]; label: (post: string) => string; onAppoint: (b: Brief) => void; me?: PlayerProfile }) {
  const [brief, setBrief] = useState<Brief>('improve');
  const moves = plan(brief);
  const cost = planCost(moves);
  const idle = planIdle(moves);
  const actions = (
    <div className="pool-actions">
      <button type="button" className="primary" disabled={idle}
        data-tip={idle ? 'The board would change nothing.' : `Salaries ${cost.salaries >= 0 ? 'up' : 'down'} ${formatDollars(Math.abs(cost.salaries))} a year${cost.severance ? `, with ${formatDollars(cost.severance)} severance` : ''}.`}
        onClick={() => onAppoint(brief)}>Appoint</button>
      {!idle && <span className="quiet small">{cost.salaries >= 0 ? '+' : '−'}{formatDollars(Math.abs(cost.salaries))}/yr{cost.severance ? `, ${formatDollars(cost.severance)} severance` : ''}</span>}
    </div>
  );
  return (
    <div className="board-team">
      <div className="board-briefs" role="radiogroup" aria-label="Instruction to the board">
        {BRIEFS.map((b) => (
          <button key={b} type="button" role="radio" aria-checked={brief === b} className={`secondary small${brief === b ? ' active' : ''}`} data-tip={BRIEF_TIP[b]} onClick={() => setBrief(b)}>{briefLabel(b, kind)}</button>
        ))}
      </div>
      {actions}
      <ul className="plain board-moves">
        {moves.map((m) => (
          <li key={m.post} className={`board-move${m.hire ? ' change' : ''}`}>
            <span className="board-post">{label(m.post)}</span>
            {m.self ? <span className="small npc-agent-name">{me && <PlayerPortrait scenarioId={scenarioId} me={me} size={28} />}You</span>
              : m.keep ? <span className="small npc-agent-name"><NpcPortrait portrait={officerPortrait(m.keep)} size={28} />{m.keep.name} <span className="quiet">stays</span></span>
              : <div>
                  {m.out && <p className="small down board-out">{m.out.name} dismissed</p>}
                  <ManCard e={m.hire!} kind={kind} />
                </div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
