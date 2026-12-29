import { inNation } from '../../sim/rail/era';
import { type IconName } from './Icons';
import { assignKey, DIGITS, useHotkeys, type KeyTarget } from './hotkeys';
import { type Drawer } from './alerts';
import { type Jump } from './Controls';

// The drawer rail's groups and names, the jump bars, and the list of keys.

/** The drawers, grouped by the task each serves: your own affairs, the markets, the companies, the network, politics and the news. */
export const DRAWER_GROUPS: { label: string; drawers: { id: Drawer; label: string; key: string; icon: IconName }[] }[] = [
  { label: 'Your affairs', drawers: [
    { id: 'desk', label: 'Baron’s Desk', key: 'd', icon: 'stock' },
    { id: 'office', label: 'Statistician’s Office', key: 's', icon: 'office' },
    { id: 'personal', label: 'Private life', key: 'l', icon: 'yours' },
    { id: 'agents', label: 'Agents', key: 'a', icon: 'agents' },
  ] },
  { label: 'Markets and banking', drawers: [{ id: 'markets', label: 'Markets', key: 'm', icon: 'chart' }] },
  { label: 'Companies', drawers: [{ id: 'railroads', label: 'Railroads', key: 'r', icon: 'engine' }] },
  { label: 'Network and industry', drawers: [
    { id: 'construction', label: 'Construction', key: 'c', icon: 'shovel' },
    { id: 'industry', label: 'Industry', key: 'i', icon: 'industry' },
  ] },
  { label: 'Politics', drawers: [{ id: 'politics', label: 'Politics', key: 'p', icon: 'lobby' }] },
  { label: 'News and history', drawers: [{ id: 'gazette', label: 'Gazette', key: 'g', icon: 'newspaper' }] },
];
export const DRAWERS = DRAWER_GROUPS.flatMap((g) => g.drawers);
/** What a drawer is called, in the rail, its heading and the back button alike. */
export const drawerLabel = (d: Drawer, mania: boolean) => d === 'report' ? 'Baron’s Desk' : d === 'railroads' && mania ? 'Railways' : DRAWERS.find((x) => x.id === d)!.label;

/** The sections a long drawer's jump bar lists, top to bottom. */
export function jumpsFor(drawer: Drawer, scenarioId: string): Jump[] | undefined {
  if (drawer === 'politics') return [
    { icon: 'meeting', label: 'Debates', sel: '.debates' },
    { icon: 'law', label: 'The law', sel: '.legal' },
    { icon: 'tophat', label: 'Politicians', sel: '.politician-finder' },
    { icon: 'lobby', label: 'Lobbying', sel: '.lobbyist' },
    { icon: 'charter', label: inNation(scenarioId, 'Legislatures', 'Parliament', 'Governments', 'Prefectures'), sel: '.legislatures' },
    { icon: 'join', label: 'Pools', sel: '.pools' },
  ];
  return undefined;
}

/** The keys, as the list of them shows. */
export const SHORTCUTS: [string, string][] = [
  ['Space', 'Stop or start the clock'],
  ['↑  ↓', 'Faster or slower, and slower than slow stops the clock'],
  ['D', 'The Baron’s Desk'],
  ['S', 'The Statistician’s Office'],
  ['L', 'Private life'],
  ['A', 'Agents'],
  ['M', 'Markets'],
  ['R', 'Railroads'],
  ['C', 'Construction'],
  ['I', 'Industry'],
  ['P', 'Politics'],
  ['G', 'Gazette'],
  ['Backspace', 'Back to the drawer a link brought you from, or to the last page in the Office'],
  ['Q', 'Periodic reports (Baron’s Desk)'],
  ['W', 'Roll the open window up or down'],
  ['T', 'Terrain on or off'],
  ['N', 'Town names on or off'],
  ['Esc', 'Close this list or the open window'],
  ['?', 'This list'],
  ['1 to 0', 'Yours to set, as a railroad\'s window or a view of the share list'],
  ['Shift 1 to 0', 'Give that number to the railroad whose window is open'],
];

export function Shortcuts({ onClose, name }: { onClose: () => void; name: (t: KeyTarget) => string | undefined }) {
  const mine = useHotkeys();
  const set = DIGITS.filter((d) => mine[d] && name(mine[d]!));
  return (
    <div className="modal-back" role="presentation" onClick={onClose}>
      <div className="modal shortcuts" role="dialog" aria-modal="true" aria-labelledby="keys-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="keys-title">Keyboard Shortcuts</h2>
        <dl>
          {SHORTCUTS.map(([k, what]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{what}</dd></div>)}
        </dl>
        {set.length > 0 && (
          <>
            <h3>Your Number Keys</h3>
            <dl>
              {set.map((d) => (
                <div key={d}><dt><kbd>{d}</kbd></dt><dd>{mine[d]!.kind === 'view' ? 'Share list, ' : ''}{name(mine[d]!)} <button className="link small" onClick={() => assignKey(d, null)}>Clear</button></dd></div>
              ))}
            </dl>
          </>
        )}
        <p className="quiet small">Set a number key from a railroad's window or from a view's editor in the share list. The keys do nothing while you are typing in a box.</p>
        <div className="modal-actions"><button className="primary" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
