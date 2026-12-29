import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { LobbyPanel } from './LobbyPanel';
import { PoliticsTiles } from './PoliticsTiles';
import { PoliticianFinder } from './PoliticianFinder';
import { PoolsPanel } from './PoolsPanel';
import { TreatiesPanel } from './TreatyPanel';
import { MorganPanel } from './MorganPanel';
import { HousePanel } from './CrisisPanel';
import { ControlPanel } from './WarPanel';
import { HoldingsPanel } from './HoldingPanel';
import { AgentsPanel } from './AgentsPanel';
import { triggerOn, TRIGGERS, type AlertPrefs, type Drawer } from './alerts';
import { type Selection } from './selection';
import { MonopoliesPanel } from './Monopolies';

// Small parts of the drawers: the alerts menu and the Politics drawer.

/** Which news puts a red bubble on this tab. */
export function AlertMenu({ drawer, prefs, setAlert }: { drawer: Drawer; prefs: AlertPrefs; setAlert: (id: string, on: boolean) => void }) {
  const triggers = TRIGGERS.filter((t) => t.drawer === drawer);
  return (
    <details className="alert-menu">
      <summary>Alerts</summary>
      <div className="alert-pop">
        <p className="quiet small">Choose the news that puts a red bubble on this tab.</p>
        {triggers.map((t) => (
          <label key={t.id} className="check">
            <input type="checkbox" checked={triggerOn(prefs, t)} onChange={(e) => setAlert(t.id, e.target.checked)} />
            {t.label}
          </label>
        ))}
      </div>
    </details>
  );
}

export function PoliticsDrawer({ network, game, act, onSelect, onClaims }: {
  network: ReturnType<typeof worldOf>['network']; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void; onClaims?: () => void;
}) {
  return (
    <>
      <AgentsPanel game={game} act={act} posts={['lobby', 'attorney', 'press', 'guards']} onClaims={onClaims} />
      <PoliticsTiles network={network} game={game} act={act} />
      <PoliticianFinder game={game} act={act} onSelect={onSelect} />
      <LobbyPanel network={network} game={game} act={act} onSelect={onSelect} />
      <MonopoliesPanel game={game} act={act} />
      <TreatiesPanel network={network} game={game} act={act} onSelect={onSelect} />
      <PoolsPanel network={network} game={game} act={act} onSelect={onSelect} />
      <MorganPanel network={network} game={game} act={act} onSelect={onSelect} />
      <ControlPanel game={game} act={act} />
      <HousePanel game={game} act={act} />
      <HoldingsPanel network={network} game={game} act={act} onSelect={onSelect} />
    </>
  );
}
