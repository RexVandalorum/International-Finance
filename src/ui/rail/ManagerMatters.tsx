import { agentName, managerOf } from '../../sim/rail/agents';
import { matterLinks, mattersOf, type Matter, type MatterAct } from '../../sim/rail/manager';
import { monthLabel } from '../../sim/rail/officeBooks';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import type { DeskTarget } from './deskModel';

// What your manager has left for you, on the Desk and under his post in the
// Agents drawer: a worry or a chance, the page of the Statistician's Office it
// comes from, and the place to do something about it.

/** Where a matter is acted on, and what the button there says. */
function placeOf(act: MatterAct): { label: string; target: DeskTarget } {
  if ('road' in act) return { label: act.tab === 'management' ? 'Set its rates' : act.tab ? 'Open its finances' : 'Open the railroad', target: { road: act.road, ...(act.tab ? { tab: act.tab } : {}) } };
  if ('firm' in act) return { label: act.firm === 'works' ? 'Open the works' : 'Open the line', target: { drawer: 'industry', company: `${act.firm}:${act.id}` } };
  if ('found' in act) return { label: 'See the site', target: { drawer: 'industry', company: 'new', found: { kind: act.found, city: act.city } } };
  return act.desk === 'banker' ? { label: 'Your banker', target: { drawer: 'personal', section: 'banker' } }
    : act.desk === 'broker' ? { label: 'Pay your broker', target: { drawer: 'railroads' } } : { label: 'Open the markets', target: { drawer: 'markets' } };
}

function MatterRow({ game, m, act, onTarget }: { game: RailGameState; m: Matter; act: (a: RailAction) => void; onTarget: (t: DeskTarget) => void }) {
  const links = matterLinks(game, m);
  const place = links.act && placeOf(links.act);
  return (
    <div className="desk-notice matter">
      <button type="button" className="link matter-drop" aria-label={`Dismiss, ${m.title}`} data-tip="Take it off your Desk. He will not raise it again for a year unless it grows"
        onClick={() => act({ type: 'dropMatter', key: m.key })}>×</button>
      <strong className={m.chance ? '' : 'down'}>{m.title}</strong>
      <small>{m.chance ? 'Chance' : 'Worry'} · {monthLabel(m.since)}</small>
      <p>{m.detail}</p>
      <div className="matter-links">
        {links.view && <button type="button" className="link" data-tip="Open the page he took it from, in the Statistician’s Office" onClick={() => onTarget({ office: links.view! })}>See the figures</button>}
        {place && <button type="button" className="link" onClick={() => onTarget(place.target)}>{place.label}</button>}
      </div>
    </div>
  );
}

/** His matters, the first few open and the rest folded under them. Nothing when you keep no manager. */
export function ManagerMatters({ game, act, onTarget, open = Infinity }: { game: RailGameState; act: (a: RailAction) => void; onTarget: (t: DeskTarget) => void; open?: number }) {
  const man = managerOf(game);
  if (!man) return null;
  const matters = mattersOf(game);
  const row = (m: Matter) => <MatterRow key={m.key} game={game} m={m} act={act} onTarget={onTarget} />;
  const rest = matters.slice(open);
  return (
    <>
      {!matters.length && <p>{game.managerBook ? 'Nothing that wants your attention.' : `${agentName(game, man)} is reading your books. You will hear when the month closes.`}</p>}
      {matters.slice(0, open).map(row)}
      {rest.length > 0 && <details><summary>{rest.length} more {rest.length === 1 ? 'matter' : 'matters'}</summary>{rest.map(row)}</details>}
    </>
  );
}
