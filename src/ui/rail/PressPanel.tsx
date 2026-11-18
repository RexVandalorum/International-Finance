import { useState } from 'react';
import { baronActive } from '../../sim/rail/rivals';
import type { Network } from '../../sim/rail/network';
import { agentName, PRESS_MEN, pressTerms } from '../../sim/rail/agents';
import { BOOM_MONTHS, STORIES, STORY_IDS, storyCost, storyProblem, type Story } from '../../sim/rail/press';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Help } from './Icons';
import type { Selection } from './selection';

/** Your newspaper man: what he will write for money, and what he has running. */
export function PressPanel({ network, game, act, onSelect }: { network: Network; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void }) {
  const barons = network.scenario.barons.filter((b) => b.id !== game.playingAs && baronActive(game, b));
  const roads = [...network.railroads.values()].filter((r) => game.companies[r.id] && game.companies[r.id]!.receivership === 0).sort((a, b) => a.short.localeCompare(b.short));
  const [baron, setBaron] = useState('');
  const [road, setRoad] = useState<Partial<Record<Story, string>>>({});
  const theBaron = barons.some((b) => b.id === baron) ? baron : barons[0]?.id ?? '';
  const theRoad = (s: Story) => (roads.some((r) => r.id === road[s]) ? road[s]! : roads[0]?.id ?? '');
  const booms = game.press?.booms ?? [];
  const smears = Object.entries(game.press?.smears ?? {});
  const ran = game.press?.last?.year === game.year && game.press?.last?.month === game.month;
  const name = (id: string) => network.railroads.get(id)?.short ?? id;
  const man = game.agents?.press ? PRESS_MEN[game.agents.press] : undefined;
  const traced = (p: number) => Math.round(Math.min(0.95, p * (pressTerms(game)?.exposure ?? 1)) * 100);
  return (
    <section className="panel press">
      <h2>The Press<Help topic="press" /></h2>
      <p className="quiet small">A newspaper man in your pay writes what you ask, one story a month. Any story may be traced to you, and then the other papers print that instead.{ran ? ' He has run his story for this month.' : ''}</p>
      <p className={`small${man ? '' : ' down'}`}>{man ? <>Your man: <strong>{agentName(game, man)}</strong>.</> : 'You have no newspaper man. Hire one under Agents (A).'}</p>
      {(booms.length > 0 || smears.length > 0) && (
        <ul className="plain small running">
          {booms.map((b) => (
            <li key={b.railroad}>Booming the country along the <button className="link road-link" onClick={() => onSelect({ kind: 'railroad', id: b.railroad })}>{name(b.railroad)}</button>: {b.months} of {BOOM_MONTHS} months left.</li>
          ))}
          {smears.map(([id, months]) => (
            <li key={id}>The campaign against <button className="link" onClick={() => onSelect({ kind: 'baron', id })}>{network.scenario.barons.find((b) => b.id === id)?.name ?? id}</button>: {months} month{months === 1 ? '' : 's'} left.</li>
          ))}
        </ul>
      )}
      <ul className="plain stories">
        {STORY_IDS.map((s) => {
          const def = STORIES[s];
          const target = def.target === 'baron' ? theBaron : def.target === 'road' ? theRoad(s) : undefined;
          const why = storyProblem(game, s, target);
          return (
            <li key={s}>
              <div className="project-head">
                <strong>{def.label}</strong>
                <button className="secondary" disabled={!!why} data-tip={why ?? `Pay him ${formatDollars(storyCost(game, s))}. About ${traced(def.exposure)} chances in 100 it is traced to you.`} onClick={() => act({ type: 'story', story: s, ...(target ? { target } : {}) })}>
                  Pay {formatDollars(storyCost(game, s))}
                </button>
              </div>
              <p className="quiet small">{def.blurb}</p>
              {def.target === 'baron' && (barons.length ? (
                <label className="desk-row"><span>Against</span>
                  <select value={theBaron} onChange={(e) => setBaron(e.target.value)}>{barons.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
                </label>
              ) : <p className="quiet small">No rival is in the field.</p>)}
              {def.target === 'road' && (
                <label className="desk-row"><span>The road</span>
                  <select value={theRoad(s)} onChange={(e) => setRoad({ ...road, [s]: e.target.value })}>{roads.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
                </label>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
